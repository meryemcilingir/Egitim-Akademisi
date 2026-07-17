import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { DataTableComponent, TableColumn } from '../../../../shared/components/data-table/data-table.component';
import { FilterSelectComponent, FilterSelectOption } from '../../../../shared/components/filter-select/filter-select.component';
import { ExamResultDataService } from '../../services/exam-result-data.service';
import { ExamDataService } from '../../services/exam-data.service';
import { ParticipantDataService } from '../../services/participant-data.service';
import { CourseDataService } from '../../services/course-data.service';
import { AuthService } from '../../../../core/services/auth.service';
import { compareForSort } from '../../../../shared/utils/sort-compare';
import { Course, Exam, ExamResult, Participant } from '../../models';
import { UserRole } from '../../../../core/models/enums';
import { PagedResult } from '../../../../core/models';

const PAGE_SIZE = 5;

type SortOption = 'score-desc' | 'score-asc' | 'date-desc' | 'date-asc' | 'name-asc' | 'name-desc';

const PASSED_OPTIONS: FilterSelectOption[] = [
  { value: 'true', label: 'Başarılı' },
  { value: 'false', label: 'Başarısız' },
];

const SORT_OPTIONS: FilterSelectOption[] = [
  { value: 'score-desc', label: 'En Yüksek Puan' },
  { value: 'score-asc', label: 'En Düşük Puan' },
  { value: 'date-desc', label: 'En Yeni' },
  { value: 'date-asc', label: 'En Eski' },
  { value: 'name-asc', label: 'Katılımcı (A-Z)' },
  { value: 'name-desc', label: 'Katılımcı (Z-A)' },
];

@Component({
  selector: 'app-result-list-page',
  standalone: true,
  imports: [DataTableComponent, RouterLink, ReactiveFormsModule, FilterSelectComponent],
  templateUrl: './result-list-page.component.html',
  styleUrl: './result-list-page.component.scss',
})
export class ResultListPageComponent implements OnInit {
  private readonly resultData = inject(ExamResultDataService);
  private readonly examData = inject(ExamDataService);
  private readonly participantData = inject(ParticipantDataService);
  private readonly courseData = inject(CourseDataService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  private examTitleById = new Map<string, string>();
  private participantNameById = new Map<string, string>();
  private ownCourseIds: Set<string> | null = null;

  private latestResults: ExamResult[] = [];

  readonly courseOptions = signal<Course[]>([]);
  readonly examOptions = signal<Exam[]>([]);
  readonly participantOptions = signal<Participant[]>([]);

  readonly participantSelectOptions = computed<FilterSelectOption[]>(() =>
    this.participantOptions().map((p) => ({ value: p.id, label: p.fullName })),
  );
  readonly courseSelectOptions = computed<FilterSelectOption[]>(() =>
    this.courseOptions().map((c) => ({ value: c.id, label: c.title })),
  );
  readonly examSelectOptions = computed<FilterSelectOption[]>(() =>
    this.examOptions().map((e) => ({ value: e.id, label: e.title })),
  );
  readonly passedSelectOptions = PASSED_OPTIONS;
  readonly sortSelectOptions = SORT_OPTIONS;

  readonly searchControl = new FormControl('', { nonNullable: true });
  readonly participantControl = new FormControl('', { nonNullable: true });
  readonly courseControl = new FormControl('', { nonNullable: true });
  readonly examControl = new FormControl('', { nonNullable: true });
  readonly passedControl = new FormControl('', { nonNullable: true });
  readonly sortControl = new FormControl<SortOption | ''>('', { nonNullable: true });

  readonly columns: TableColumn<ExamResult>[] = [
    {
      key: 'participantId',
      label: 'Katılımcı',
      formatter: (row) => this.participantNameById.get(row.participantId) ?? row.participantId,
    },
    {
      key: 'examId',
      label: 'Sınav',
      formatter: (row) => this.examTitleById.get(row.examId) ?? row.examId,
    },
    { key: 'correctCount', label: 'Doğru' },
    { key: 'wrongCount', label: 'Yanlış' },
    { key: 'netScore', label: 'Net Puan' },
    { key: 'passed', label: 'Sonuç', formatter: (row) => (row.passed ? 'Geçti' : 'Kaldı') },
    { key: 'completedAt', label: 'Tarih', formatter: (row) => this.formatDate(row.completedAt) },
  ];

  readonly result = signal<PagedResult<ExamResult> | null>(null);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  private currentPage = 1;
  private searchTerm = '';

  ngOnInit(): void {
    this.searchControl.valueChanges.pipe(debounceTime(350), distinctUntilChanged()).subscribe((searchTerm) => {
      this.searchTerm = searchTerm;
      this.currentPage = 1;
      this.updatePage();
    });

    this.examData.getAll().subscribe((exams) => {
      exams.forEach((exam) => this.examTitleById.set(exam.id, exam.title));
    });

    this.courseData.getAll().subscribe((courses) => {
      let scopedCourses = courses;
      if (this.auth.hasRole(UserRole.Egitmen)) {
        const myId = this.auth.currentInstructorId();
        scopedCourses = courses.filter((c) => c.instructorId === myId);
        this.ownCourseIds = new Set(scopedCourses.map((c) => c.id));
      }
      this.courseOptions.set(scopedCourses);

      this.examData.getAll().subscribe((exams) => {
        const scopedCourseIds = this.ownCourseIds;
        this.examOptions.set(
          scopedCourseIds ? exams.filter((e) => scopedCourseIds.has(e.courseId)) : exams,
        );
      });

      this.participantData.getAll().subscribe((participants) => {
        participants.forEach((p) => this.participantNameById.set(p.id, p.fullName));
        this.participantOptions.set(participants);
        this.loadResults();
      });
    });

    [this.participantControl, this.courseControl, this.examControl, this.passedControl, this.sortControl].forEach(
      (control) =>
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

  onRowClick(row: ExamResult): void {
    this.router.navigate(['/sonuclar', row.id, 'duzenle']);
  }

  private loadResults(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.resultData.getAll().subscribe({
      next: (all) => {
        const scoped = this.ownCourseIds
          ? all.filter((r) => this.ownCourseIds!.has(r.courseId))
          : all;
        this.latestResults = this.keepLatestPerParticipantExam(scoped);
        this.updatePage();
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Sonuçlar yüklenirken bir sorun oluştu.');
        this.loading.set(false);
      },
    });
  }

  private keepLatestPerParticipantExam(results: ExamResult[]): ExamResult[] {
    const latestByKey = new Map<string, ExamResult>();
    results.forEach((r) => {
      const key = `${r.participantId}::${r.examId}`;
      const existing = latestByKey.get(key);
      if (!existing || new Date(r.completedAt) > new Date(existing.completedAt)) {
        latestByKey.set(key, r);
      }
    });
    return Array.from(latestByKey.values()).sort(
      (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime(),
    );
  }

  private updatePage(): void {
    let filtered = this.latestResults;

    const term = this.searchTerm.trim().toLowerCase();
    if (term) {
      filtered = filtered.filter((r) => {
        const participantName = this.participantNameById.get(r.participantId) ?? '';
        const examTitle = this.examTitleById.get(r.examId) ?? '';
        return (
          participantName.toLowerCase().includes(term) || examTitle.toLowerCase().includes(term)
        );
      });
    }

    const participantId = this.participantControl.value;
    if (participantId) {
      filtered = filtered.filter((r) => r.participantId === participantId);
    }

    const courseId = this.courseControl.value;
    if (courseId) {
      filtered = filtered.filter((r) => r.courseId === courseId);
    }

    const examId = this.examControl.value;
    if (examId) {
      filtered = filtered.filter((r) => r.examId === examId);
    }

    const passed = this.passedControl.value;
    if (passed) {
      filtered = filtered.filter((r) => String(r.passed) === passed);
    }

    filtered = this.applySort(filtered, this.sortControl.value);

    const start = (this.currentPage - 1) * PAGE_SIZE;
    const items = filtered.slice(start, start + PAGE_SIZE);

    this.result.set({
      items,
      total: filtered.length,
      page: this.currentPage,
      pageSize: PAGE_SIZE,
    });
  }

  private applySort(results: ExamResult[], sort: SortOption | ''): ExamResult[] {
    if (!sort) {
      return results;
    }

    const participantName = (r: ExamResult) => this.participantNameById.get(r.participantId) ?? r.participantId;

    return [...results].sort((a, b) => {
      switch (sort) {
        case 'score-desc':
          return compareForSort(a.netScore, b.netScore, 'desc');
        case 'score-asc':
          return compareForSort(a.netScore, b.netScore, 'asc');
        case 'date-desc':
          return compareForSort(a.completedAt, b.completedAt, 'desc');
        case 'date-asc':
          return compareForSort(a.completedAt, b.completedAt, 'asc');
        case 'name-asc':
          return compareForSort(participantName(a), participantName(b), 'asc');
        case 'name-desc':
          return compareForSort(participantName(a), participantName(b), 'desc');
      }
    });
  }

  private formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('tr-TR');
  }
}