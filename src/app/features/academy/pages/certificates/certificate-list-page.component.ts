import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { CertificateEligibilityFacade } from '../../services/certificate-eligibility.facade';
import { CourseDataService } from '../../services/course-data.service';
import { ParticipantDataService } from '../../services/participant-data.service';
import { EnrollmentDataService } from '../../services/enrollment-data.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { AuthService } from '../../../../core/services/auth.service';
import { compareForSort } from '../../../../shared/utils/sort-compare';
import { FilterSelectComponent, FilterSelectOption } from '../../../../shared/components/filter-select/filter-select.component';
import { CertificateStatus, UserRole } from '../../../../core/models/enums';
import { Course, Participant } from '../../models';
import { PagedResult } from '../../../../core/models';

const STATUS_LABELS: Record<CertificateStatus, string> = {
  [CertificateStatus.Uygun]: 'Uygun',
  [CertificateStatus.UygunDegil]: 'Uygun Değil',
  [CertificateStatus.Uretildi]: 'Üretildi',
};

const SORT_OPTIONS: FilterSelectOption[] = [
  { value: 'name-asc', label: 'Katılımcı (A-Z)' },
  { value: 'name-desc', label: 'Katılımcı (Z-A)' },
  { value: 'issued-desc', label: 'Veriliş Tarihi (En Yeni)' },
  { value: 'issued-asc', label: 'Veriliş Tarihi (En Eski)' },
];

const PAGE_SIZE = 6;

type SortOption = 'name-asc' | 'name-desc' | 'issued-desc' | 'issued-asc';

interface CertificateRow {
  courseId: string;
  participantId: string;
  attendanceRate: number;
  examPassed: boolean;
  status: CertificateStatus;
  issuedAt?: string;
  courseTitle: string;
  participantName: string;
}

@Component({
  selector: 'app-certificate-list-page',
  standalone: true,
  imports: [DatePipe, FilterSelectComponent],
  templateUrl: './certificate-list-page.component.html',
  styleUrl: './certificate-list-page.component.scss',
})
export class CertificateListPageComponent implements OnInit {
  private readonly facade = inject(CertificateEligibilityFacade);
  private readonly courseData = inject(CourseDataService);
  private readonly participantData = inject(ParticipantDataService);
  private readonly enrollmentData = inject(EnrollmentDataService);
  private readonly notification = inject(NotificationService);
  private readonly auth = inject(AuthService);

  /** Eğitmen sadece kendi verdiği kurslara ait sertifikaları görebilir; yönetici hepsini görür. */
  private readonly myCourseIds = signal<Set<string> | null>(null);

  readonly STATUS_LABELS = STATUS_LABELS;
  readonly CertificateStatus = CertificateStatus;
  readonly statusOptions = Object.values(CertificateStatus);
  readonly statusSelectOptions: FilterSelectOption[] = this.statusOptions.map((status) => ({
    value: status,
    label: STATUS_LABELS[status],
  }));
  readonly sortSelectOptions = SORT_OPTIONS;

  private readonly courseTitleById = signal(new Map<string, string>());
  private readonly participantNameById = signal(new Map<string, string>());

  readonly courseOptions = signal<Course[]>([]);
  readonly participantOptions = signal<Participant[]>([]);

  readonly participantSelectOptions = computed<FilterSelectOption[]>(() =>
    this.participantOptions().map((p) => ({ value: p.id, label: p.fullName })),
  );
  readonly courseSelectOptions = computed<FilterSelectOption[]>(() =>
    this.courseOptions().map((c) => ({ value: c.id, label: c.title })),
  );

  readonly participantFilter = signal('');
  readonly courseFilter = signal('');
  readonly statusFilter = signal('');
  readonly sortOption = signal<SortOption | ''>('');
  readonly currentPage = signal(1);

  readonly rows = computed<CertificateRow[]>(() => {
    const courseNames = this.courseTitleById();
    const participantNames = this.participantNameById();
    const scopedCourseIds = this.myCourseIds();

    let list = this.facade.eligibilityList();
    if (scopedCourseIds) {
      list = list.filter((item) => scopedCourseIds.has(item.courseId));
    }

    return list.map((item) => ({
      ...item,
      courseTitle: courseNames.get(item.courseId) ?? item.courseId,
      participantName: participantNames.get(item.participantId) ?? item.participantId,
    }));
  });

  private readonly filteredRows = computed<CertificateRow[]>(() => {
    let items = this.rows();

    const participantId = this.participantFilter();
    if (participantId) {
      items = items.filter((r) => r.participantId === participantId);
    }

    const courseId = this.courseFilter();
    if (courseId) {
      items = items.filter((r) => r.courseId === courseId);
    }

    const status = this.statusFilter();
    if (status) {
      items = items.filter((r) => r.status === status);
    }

    const sort = this.sortOption();
    if (sort) {
      const [field, direction] = sort.split('-') as ['name' | 'issued', 'asc' | 'desc'];
      items = [...items].sort((a, b) => {
        const valueA = field === 'name' ? a.participantName : a.issuedAt;
        const valueB = field === 'name' ? b.participantName : b.issuedAt;
        return compareForSort(valueA, valueB, direction);
      });
    }

    return items;
  });

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filteredRows().length / PAGE_SIZE)));

  readonly pagedResult = computed<PagedResult<CertificateRow>>(() => {
    const items = this.filteredRows();
    const page = this.currentPage();
    const start = (page - 1) * PAGE_SIZE;
    return { items: items.slice(start, start + PAGE_SIZE), total: items.length, page, pageSize: PAGE_SIZE };
  });

  ngOnInit(): void {
    this.facade.load();

    this.courseData.getAll().subscribe((courses: Course[]) => {
      this.courseTitleById.set(new Map(courses.map((c) => [c.id, c.title])));

      if (this.auth.hasRole(UserRole.Egitmen)) {
        const myId = this.auth.currentInstructorId();
        const ownCourses = courses.filter((c) => c.instructorId === myId);
        const ownCourseIds = new Set(ownCourses.map((c) => c.id));
        this.myCourseIds.set(ownCourseIds);
        this.courseOptions.set(ownCourses);
        this.loadParticipants(ownCourseIds);
      } else {
        this.courseOptions.set(courses);
        this.loadParticipants(null);
      }
    });
  }

  /**
   * Katılımcı filtre dropdown'u — eğitmen için sadece kendi kurslarına kayıtlı
   * (aktif/beklemede/tamamlanmış) öğrencilerle sınırlanır, yönetici için tümü.
   */
  private loadParticipants(scopedCourseIds: Set<string> | null): void {
    if (!scopedCourseIds) {
      this.participantData.getAll().subscribe((participants: Participant[]) => {
        this.participantNameById.set(new Map(participants.map((p) => [p.id, p.fullName])));
        this.participantOptions.set(participants);
      });
      return;
    }

    this.enrollmentData.getAll().subscribe((enrollments) => {
      const myParticipantIds = new Set(
        enrollments.filter((e) => scopedCourseIds.has(e.courseId)).map((e) => e.participantId),
      );

      this.participantData.getAll().subscribe((participants: Participant[]) => {
        this.participantNameById.set(new Map(participants.map((p) => [p.id, p.fullName])));
        this.participantOptions.set(participants.filter((p) => myParticipantIds.has(p.id)));
      });
    });
  }

  setParticipantFilter(value: string): void {
    this.participantFilter.set(value);
    this.currentPage.set(1);
  }

  setCourseFilter(value: string): void {
    this.courseFilter.set(value);
    this.currentPage.set(1);
  }

  setStatusFilter(value: string): void {
    this.statusFilter.set(value);
    this.currentPage.set(1);
  }

  setSortOption(value: string): void {
    this.sortOption.set(value as SortOption | '');
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
  }

  issueCertificate(row: { courseId: string; participantId: string; attendanceRate: number; examPassed: boolean }): void {
    this.facade
      .issueCertificate(row.courseId, row.participantId, row.attendanceRate, row.examPassed)
      .subscribe({
        next: () => {
          this.notification.success('Sertifika üretildi.');
          this.facade.load();
        },
        error: () => this.notification.error('Sertifika üretilirken bir sorun oluştu.'),
      });
  }
}