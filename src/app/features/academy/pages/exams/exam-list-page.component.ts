import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { HasRoleDirective } from '../../../../shared/directives/has-role.directive';
import { FilterSelectComponent, FilterSelectOption } from '../../../../shared/components/filter-select/filter-select.component';
import { ExamDataService } from '../../services/exam-data.service';
import { CourseDataService } from '../../services/course-data.service';
import { EnrollmentDataService } from '../../services/enrollment-data.service';
import { AuthService } from '../../../../core/services/auth.service';
import { compareForSort } from '../../../../shared/utils/sort-compare';
import { Course, Exam } from '../../models';
import { EnrollmentStatus, ExamStatus, UserRole } from '../../../../core/models/enums';
import { PagedResult } from '../../../../core/models';

const STATUS_LABELS: Record<ExamStatus, string> = {
  [ExamStatus.Taslak]: 'Taslak',
  [ExamStatus.Yayinda]: 'Yayında',
  [ExamStatus.Kapandi]: 'Kapandı',
};

const STATUS_MODIFIERS: Record<ExamStatus, string> = {
  [ExamStatus.Taslak]: 'taslak',
  [ExamStatus.Yayinda]: 'yayinda',
  [ExamStatus.Kapandi]: 'kapandi',
};

const SORT_OPTIONS: FilterSelectOption[] = [
  { value: 'title-asc', label: 'Sınav Adı (A-Z)' },
  { value: 'title-desc', label: 'Sınav Adı (Z-A)' },
  { value: 'examDate-asc', label: 'Sınav Tarihi (Yakın-Uzak)' },
  { value: 'examDate-desc', label: 'Sınav Tarihi (Uzak-Yakın)' },
  { value: 'createdAt-desc', label: 'En Yeni' },
  { value: 'createdAt-asc', label: 'En Eski' },
];

const PAGE_SIZE = 6;

@Component({
  selector: 'app-exam-list-page',
  standalone: true,
  imports: [DatePipe, RouterLink, HasRoleDirective, ReactiveFormsModule, FilterSelectComponent],
  templateUrl: './exam-list-page.component.html',
  styleUrl: './exam-list-page.component.scss',
})
export class ExamListPageComponent implements OnInit {
  private readonly examData = inject(ExamDataService);
  private readonly courseData = inject(CourseDataService);
  private readonly enrollmentData = inject(EnrollmentDataService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  readonly STAFF_ROLES = [UserRole.EgitimYoneticisi, UserRole.Egitmen];
  readonly STATUS_LABELS = STATUS_LABELS;
  readonly STATUS_MODIFIERS = STATUS_MODIFIERS;
  readonly isParticipant = computed(() => this.auth.hasRole(UserRole.Katilimci));
  readonly statusOptions = Object.values(ExamStatus);
  readonly statusSelectOptions: FilterSelectOption[] = this.statusOptions.map((status) => ({
    value: status,
    label: STATUS_LABELS[status],
  }));
  readonly sortSelectOptions = SORT_OPTIONS;

  private courseTitleById = new Map<string, string>();
  private courseCategoryById = new Map<string, string>();
  /** Eğitmen için kendi kursları, katılımcı için aktif kayıtlı olduğu kurslarla sınırlar; yönetici için null (sınırsız). */
  private scopedCourseIds: Set<string> | null = null;
  private allExams: Exam[] = [];

  readonly courseOptions = signal<Course[]>([]);
  readonly categoryOptions = signal<string[]>([]);

  readonly courseSelectOptions = computed<FilterSelectOption[]>(() =>
    this.courseOptions().map((course) => ({ value: course.id, label: course.title })),
  );
  readonly categorySelectOptions = computed<FilterSelectOption[]>(() =>
    this.categoryOptions().map((category) => ({ value: category, label: category })),
  );

  readonly result = signal<PagedResult<Exam> | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly courseControl = new FormControl('', { nonNullable: true });
  readonly categoryControl = new FormControl('', { nonNullable: true });
  readonly statusControl = new FormControl('', { nonNullable: true });
  readonly sortControl = new FormControl('', { nonNullable: true });

  private currentPage = 1;
  private searchTerm = '';

  ngOnInit(): void {
    this.courseData.getAll().subscribe((courses) => {
      courses.forEach((course) => {
        this.courseTitleById.set(course.id, course.title);
        this.courseCategoryById.set(course.id, course.category);
      });

      let scopedCourses = courses;

      if (this.auth.hasRole(UserRole.Egitmen)) {
        const myId = this.auth.currentInstructorId();
        scopedCourses = courses.filter((c) => c.instructorId === myId);
        this.scopedCourseIds = new Set(scopedCourses.map((c) => c.id));
        this.courseOptions.set(scopedCourses);
        this.categoryOptions.set(Array.from(new Set(scopedCourses.map((c) => c.category))).sort());
        this.loadExams();
        return;
      }

      if (this.isParticipant()) {
        const myId = this.auth.currentParticipantId();
        this.enrollmentData.getAll().subscribe((enrollments) => {
          const activeCourseIds = new Set(
            enrollments
              .filter((e) => e.participantId === myId && e.status === EnrollmentStatus.Aktif)
              .map((e) => e.courseId),
          );
          this.scopedCourseIds = activeCourseIds;
          scopedCourses = courses.filter((c) => activeCourseIds.has(c.id));
          this.courseOptions.set(scopedCourses);
          this.categoryOptions.set(Array.from(new Set(scopedCourses.map((c) => c.category))).sort());
          this.loadExams();
        });
        return;
      }

      this.courseOptions.set(scopedCourses);
      this.categoryOptions.set(Array.from(new Set(scopedCourses.map((c) => c.category))).sort());
      this.loadExams();
    });

    this.searchControl.valueChanges.pipe(debounceTime(350), distinctUntilChanged()).subscribe((searchTerm) => {
      this.searchTerm = searchTerm;
      this.currentPage = 1;
      this.updatePage();
    });

    [this.courseControl, this.categoryControl, this.statusControl, this.sortControl].forEach((control) =>
      control.valueChanges.subscribe(() => {
        this.currentPage = 1;
        this.updatePage();
      }),
    );
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.updatePage();
  }

  courseTitle(exam: Exam): string {
    return this.courseTitleById.get(exam.courseId) ?? exam.courseId;
  }

  onCardClick(exam: Exam): void {
    if (!this.isParticipant()) {
      this.router.navigate(['/sinavlar', exam.id, 'sorular']);
    }
  }

  totalPages(): number {
    const result = this.result();
    return result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1;
  }

  private loadExams(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.examData.getAll().subscribe({
      next: (exams) => {
        this.allExams = exams;
        this.updatePage();
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Sınavlar yüklenirken bir sorun oluştu.');
        this.loading.set(false);
      },
    });
  }

  private updatePage(): void {
    let filtered = this.allExams;

    if (this.scopedCourseIds) {
      filtered = filtered.filter((e) => this.scopedCourseIds!.has(e.courseId));
    }

    /** İş kuralı: katılımcı sadece aktif kayıtlı olduğu kursların YAYINDAKİ sınavlarını görebilir. */
    if (this.isParticipant()) {
      filtered = filtered.filter((e) => e.status === ExamStatus.Yayinda);
    }

    const term = this.searchTerm.trim().toLowerCase();
    if (term) {
      filtered = filtered.filter((e) => e.title.toLowerCase().includes(term));
    }

    const courseId = this.courseControl.value;
    if (courseId) {
      filtered = filtered.filter((e) => e.courseId === courseId);
    }

    const category = this.categoryControl.value;
    if (category) {
      filtered = filtered.filter((e) => this.courseCategoryById.get(e.courseId) === category);
    }

    const status = this.statusControl.value;
    if (status) {
      filtered = filtered.filter((e) => e.status === status);
    }

    const sort = this.sortControl.value;
    if (sort) {
      const [field, direction] = sort.split('-') as [keyof Exam & string, 'asc' | 'desc'];
      filtered = [...filtered].sort((a, b) => compareForSort(a[field], b[field], direction));
    }

    const start = (this.currentPage - 1) * PAGE_SIZE;
    const items = filtered.slice(start, start + PAGE_SIZE);

    this.result.set({
      items,
      total: filtered.length,
      page: this.currentPage,
      pageSize: PAGE_SIZE,
    });
  }
}
