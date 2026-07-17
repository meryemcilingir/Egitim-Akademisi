import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ModuleChangeRequestDataService } from '../../services/module-change-request-data.service';
import { EnrollmentDataService } from '../../services/enrollment-data.service';
import { CourseDataService } from '../../services/course-data.service';
import { InstructorDataService } from '../../services/instructor-data.service';
import { ParticipantDataService } from '../../services/participant-data.service';
import { ModuleDataService } from '../../services/module-data.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../../core/services/confirm-dialog.service';
import { PendingApprovalsCountService } from '../../services/pending-approvals-count.service';
import { ModuleChangeRequest, Enrollment } from '../../models';
import { EnrollmentStatus, ModuleChangeRequestStatus, ModuleChangeType } from '../../../../core/models/enums';

const CHANGE_TYPE_LABELS: Record<ModuleChangeType, string> = {
  [ModuleChangeType.Olusturma]: 'Yeni Modül',
  [ModuleChangeType.Guncelleme]: 'Güncelleme',
  [ModuleChangeType.Silme]: 'Silme',
};

const MODULE_STATUS_LABELS: Record<ModuleChangeRequestStatus, string> = {
  [ModuleChangeRequestStatus.Beklemede]: 'Beklemede',
  [ModuleChangeRequestStatus.Onaylandi]: 'Onaylandı',
  [ModuleChangeRequestStatus.Reddedildi]: 'Reddedildi',
};

const MODULE_STATUS_MODIFIERS: Record<ModuleChangeRequestStatus, string> = {
  [ModuleChangeRequestStatus.Beklemede]: 'beklemede',
  [ModuleChangeRequestStatus.Onaylandi]: 'onaylandi',
  [ModuleChangeRequestStatus.Reddedildi]: 'reddedildi',
};

interface ModuleRequestRow {
  kind: 'modul';
  id: string;
  createdAt: string;
  request: ModuleChangeRequest;
  courseTitle: string;
  moduleTitle: string;
  instructorName: string;
}

interface EnrollmentRequestRow {
  kind: 'kayit';
  id: string;
  createdAt: string;
  enrollment: Enrollment;
  courseTitle: string;
  participantName: string;
}

type ApprovalRow = ModuleRequestRow | EnrollmentRequestRow;

/**
 * Yöneticinin karar vermesi gereken TÜM bekleyen talepler tek yerde: eğitmenin
 * modül değişiklik talepleri ve katılımcının kursa katılma talepleri. Daha
 * önce kayıt talepleri kurs detayına gidip orada onaylanıyordu — dağınıktı;
 * artık her ikisi de burada, bildirimler de bu sayfaya yönlendiriyor.
 */
@Component({
  selector: 'app-pending-approvals-page',
  standalone: true,
  templateUrl: './pending-approvals-page.component.html',
  styleUrl: './pending-approvals-page.component.scss',
})
export class PendingApprovalsPageComponent implements OnInit {
  private readonly moduleChangeRequestData = inject(ModuleChangeRequestDataService);
  private readonly enrollmentData = inject(EnrollmentDataService);
  private readonly courseData = inject(CourseDataService);
  private readonly instructorData = inject(InstructorDataService);
  private readonly participantData = inject(ParticipantDataService);
  private readonly moduleData = inject(ModuleDataService);
  private readonly notification = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly pendingApprovalsCount = inject(PendingApprovalsCountService);

  readonly ModuleChangeType = ModuleChangeType;
  readonly ModuleChangeRequestStatus = ModuleChangeRequestStatus;
  readonly CHANGE_TYPE_LABELS = CHANGE_TYPE_LABELS;
  readonly MODULE_STATUS_LABELS = MODULE_STATUS_LABELS;
  readonly MODULE_STATUS_MODIFIERS = MODULE_STATUS_MODIFIERS;

  private readonly moduleRequests = signal<ModuleChangeRequest[]>([]);
  private readonly enrollments = signal<Enrollment[]>([]);
  readonly loading = signal(true);
  readonly showDecided = signal(false);

  private courseTitleById = new Map<string, string>();
  private instructorNameById = new Map<string, string>();
  private participantNameById = new Map<string, string>();
  private moduleTitleById = new Map<string, string>();

  private readonly moduleRows = computed<ModuleRequestRow[]>(() =>
    this.moduleRequests().map((request) => ({
      kind: 'modul' as const,
      id: request.id,
      createdAt: request.createdAt,
      request,
      courseTitle: this.courseTitleById.get(request.courseId) ?? request.courseId,
      moduleTitle:
        request.proposedData?.title ??
        (request.moduleId ? this.moduleTitleById.get(request.moduleId) : null) ??
        '—',
      instructorName: this.instructorNameById.get(request.requestedByInstructorId) ?? '—',
    })),
  );

  private readonly pendingEnrollmentRows = computed<EnrollmentRequestRow[]>(() =>
    this.enrollments()
      .filter((e) => e.status === EnrollmentStatus.Beklemede)
      .map((enrollment) => ({
        kind: 'kayit' as const,
        id: enrollment.id,
        createdAt: enrollment.createdAt,
        enrollment,
        courseTitle: this.courseTitleById.get(enrollment.courseId) ?? enrollment.courseId,
        participantName: this.participantNameById.get(enrollment.participantId) ?? enrollment.participantId,
      })),
  );

  readonly pendingCount = computed(
    () =>
      this.moduleRows().filter((r) => r.request.status === ModuleChangeRequestStatus.Beklemede).length +
      this.pendingEnrollmentRows().length,
  );

  readonly visibleRows = computed<ApprovalRow[]>(() => {
    const pendingModules = this.moduleRows().filter((r) => r.request.status === ModuleChangeRequestStatus.Beklemede);
    const rows: ApprovalRow[] = [...pendingModules, ...this.pendingEnrollmentRows()];

    if (this.showDecided()) {
      rows.push(...this.moduleRows().filter((r) => r.request.status !== ModuleChangeRequestStatus.Beklemede));
    }

    return rows.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  });

  ngOnInit(): void {
    this.courseData.getAll().subscribe((courses) => {
      this.courseTitleById = new Map(courses.map((c) => [c.id, c.title]));
      this.loadAll();
    });
    this.instructorData.getAll().subscribe((instructors) => {
      this.instructorNameById = new Map(instructors.map((i) => [i.id, i.fullName]));
    });
    this.participantData.getAll().subscribe((participants) => {
      this.participantNameById = new Map(participants.map((p) => [p.id, p.fullName]));
    });
    this.moduleData.getAll().subscribe((modules) => {
      this.moduleTitleById = new Map(modules.map((m) => [m.id, m.title]));
    });
  }

  toggleShowDecided(): void {
    this.showDecided.update((current) => !current);
  }

  async approveModule(row: ModuleRequestRow): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Değişikliği onayla',
      message: `"${row.moduleTitle}" için gelen ${CHANGE_TYPE_LABELS[row.request.changeType].toLowerCase()} talebini onaylıyor musunuz?`,
      confirmText: 'Onayla',
    });
    if (!confirmed) {
      return;
    }

    this.moduleChangeRequestData.approve(row.request.id).subscribe({
      next: () => {
        this.notification.success('Talep onaylandı ve modüle uygulandı.');
        this.loadAll();
      },
      error: (err: Error) => this.notification.error(err.message),
    });
  }

  async rejectModule(row: ModuleRequestRow): Promise<void> {
    const result = await this.confirmDialog.open({
      title: 'Değişikliği reddet',
      message: `"${row.moduleTitle}" için gelen talebi reddetmek istediğinize emin misiniz?`,
      confirmText: 'Reddet',
      danger: true,
      inputLabel: 'Red sebebi (opsiyonel)',
      inputPlaceholder: 'Örn. yetersiz gerekçe',
    });
    if (!result.confirmed) {
      return;
    }

    this.moduleChangeRequestData.reject(row.request.id, result.value).subscribe({
      next: () => {
        this.notification.success('Talep reddedildi.');
        this.loadAll();
      },
      error: (err: Error) => this.notification.error(err.message),
    });
  }

  /** İş kuralı: onaylanınca katılımcı otomatik Aktif olur; kurs kontenjanı doluysa uyarı verip onaylamaz. */
  async approveEnrollment(row: EnrollmentRequestRow): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Katılım talebini onayla',
      message: `"${row.participantName}" adlı katılımcının "${row.courseTitle}" kursuna katılım talebini onaylıyor musunuz?`,
      confirmText: 'Onayla',
    });
    if (!confirmed) {
      return;
    }

    this.enrollmentData.approve(row.enrollment.id).subscribe({
      next: () => {
        this.notification.success('Katılım talebi onaylandı, katılımcı artık aktif.');
        this.loadAll();
      },
      error: (err: Error) => this.notification.error(err.message),
    });
  }

  async rejectEnrollment(row: EnrollmentRequestRow): Promise<void> {
    const result = await this.confirmDialog.open({
      title: 'Katılım talebini reddet',
      message: `"${row.participantName}" adlı katılımcının "${row.courseTitle}" kursuna katılım talebini reddetmek istediğinize emin misiniz?`,
      confirmText: 'Reddet',
      danger: true,
      inputLabel: 'Red sebebi (opsiyonel)',
      inputPlaceholder: 'Örn. kontenjan yetersiz',
    });
    if (!result.confirmed) {
      return;
    }

    this.enrollmentData.reject(row.enrollment.id, result.value).subscribe({
      next: () => {
        this.notification.success('Katılım talebi reddedildi.');
        this.loadAll();
      },
      error: (err: Error) => this.notification.error(err.message),
    });
  }

  private loadAll(): void {
    this.loading.set(true);
    this.moduleChangeRequestData.getAll().subscribe((requests) => {
      this.moduleRequests.set(requests);
      this.loading.set(false);
      this.pendingApprovalsCount.refresh();
    });
    this.enrollmentData.getAll().subscribe((enrollments) => {
      this.enrollments.set(enrollments);
      this.pendingApprovalsCount.refresh();
    });
  }
}
