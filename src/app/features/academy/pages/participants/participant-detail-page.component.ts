import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ParticipantDataService } from '../../services/participant-data.service';
import { EnrollmentDataService } from '../../services/enrollment-data.service';
import { ExamResultDataService } from '../../services/exam-result-data.service';
import { ExamDataService } from '../../services/exam-data.service';
import { CourseDataService } from '../../services/course-data.service';
import { CertificateEligibilityFacade } from '../../services/certificate-eligibility.facade';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../../core/services/confirm-dialog.service';
import { Participant, Enrollment, ExamResult } from '../../models';
import { EnrollmentStatus, CertificateStatus } from '../../../../core/models/enums';

const ENROLLMENT_STATUS_LABELS: Record<EnrollmentStatus, string> = {
  [EnrollmentStatus.Beklemede]: 'Beklemede',
  [EnrollmentStatus.Aktif]: 'Aktif',
  [EnrollmentStatus.Tamamlandi]: 'Tamamlandı',
  [EnrollmentStatus.IptalEdildi]: 'İptal Edildi',
};

const ENROLLMENT_STATUS_MODIFIERS: Record<EnrollmentStatus, string> = {
  [EnrollmentStatus.Beklemede]: 'beklemede',
  [EnrollmentStatus.Aktif]: 'aktif',
  [EnrollmentStatus.Tamamlandi]: 'tamamlandi',
  [EnrollmentStatus.IptalEdildi]: 'iptal',
};

const CERTIFICATE_STATUS_LABELS: Record<CertificateStatus, string> = {
  [CertificateStatus.Uygun]: 'Uygun',
  [CertificateStatus.UygunDegil]: 'Uygun Değil',
  [CertificateStatus.Uretildi]: 'Üretildi',
};

const CERTIFICATE_STATUS_MODIFIERS: Record<CertificateStatus, string> = {
  [CertificateStatus.Uygun]: 'uygun',
  [CertificateStatus.UygunDegil]: 'uygun-degil',
  [CertificateStatus.Uretildi]: 'uretildi',
};

@Component({
  selector: 'app-participant-detail-page',
  standalone: true,
  imports: [RouterLink, DatePipe],
  templateUrl: './participant-detail-page.component.html',
  styleUrl: './participant-detail-page.component.scss',
})
export class ParticipantDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly participantData = inject(ParticipantDataService);
  private readonly enrollmentData = inject(EnrollmentDataService);
  private readonly examResultData = inject(ExamResultDataService);
  private readonly examData = inject(ExamDataService);
  private readonly courseData = inject(CourseDataService);
  private readonly certificateFacade = inject(CertificateEligibilityFacade);
  private readonly notification = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  readonly EnrollmentStatus = EnrollmentStatus;
  readonly ENROLLMENT_STATUS_LABELS = ENROLLMENT_STATUS_LABELS;
  readonly ENROLLMENT_STATUS_MODIFIERS = ENROLLMENT_STATUS_MODIFIERS;
  readonly CERTIFICATE_STATUS_LABELS = CERTIFICATE_STATUS_LABELS;
  readonly CERTIFICATE_STATUS_MODIFIERS = CERTIFICATE_STATUS_MODIFIERS;

  readonly participant = signal<Participant | null>(null);
  readonly loading = signal(true);

  readonly initials = computed(() => (this.participant()?.fullName ?? '?').charAt(0).toUpperCase());

  private readonly enrollments = signal<Enrollment[]>([]);
  private readonly examResults = signal<ExamResult[]>([]);
  private readonly courseTitleById = signal<Map<string, string>>(new Map());
  private readonly examTitleById = signal<Map<string, string>>(new Map());

  participantId = '';

  readonly enrollmentRows = computed(() => {
    const titles = this.courseTitleById();
    return this.enrollments().map((e) => ({
      id: e.id,
      courseTitle: titles.get(e.courseId) ?? e.courseId,
      status: e.status,
      enrolledAt: e.enrolledAt,
    }));
  });

  readonly examResultRows = computed(() => {
    const courseTitles = this.courseTitleById();
    const examTitles = this.examTitleById();
    const results = this.examResults();

    const latestByExamId = new Map<string, (typeof results)[number]>();
    results.forEach((r) => {
      const existing = latestByExamId.get(r.examId);
      if (!existing || new Date(r.completedAt) > new Date(existing.completedAt)) {
        latestByExamId.set(r.examId, r);
      }
    });

    return Array.from(latestByExamId.values()).map((r) => ({
      examTitle: examTitles.get(r.examId) ?? r.examId,
      courseTitle: courseTitles.get(r.courseId) ?? r.courseId,
      netScore: r.netScore,
      passed: r.passed,
      completedAt: r.completedAt,
    }));
  });

  readonly certificateRows = computed(() => {
    const titles = this.courseTitleById();
    return this.certificateFacade
      .eligibilityList()
      .filter((c) => c.participantId === this.participantId)
      .map((c) => ({
        courseTitle: titles.get(c.courseId) ?? c.courseId,
        attendanceRate: c.attendanceRate,
        examPassed: c.examPassed,
        status: c.status,
      }));
  });

  get hasActiveEnrollment(): boolean {
    return this.enrollments().some((e) => e.status === EnrollmentStatus.Aktif);
  }

  ngOnInit(): void {
    this.participantId = this.route.snapshot.paramMap.get('id') ?? '';
    if (!this.participantId) {
      this.loading.set(false);
      return;
    }

    this.participantData.getById(this.participantId).subscribe((participant) => {
      if (!participant) {
        this.notification.error('Katılımcı bulunamadı.');
      }
      this.participant.set(participant);
      this.loading.set(false);
    });

    this.courseData.getAll().subscribe((courses) => {
      this.courseTitleById.set(new Map(courses.map((c) => [c.id, c.title])));
    });

    this.examData.getAll().subscribe((exams) => {
      this.examTitleById.set(new Map(exams.map((e) => [e.id, e.title])));
    });

    this.loadEnrollments();

    this.examResultData.getAll().subscribe((all) => {
      this.examResults.set(all.filter((r) => r.participantId === this.participantId));
    });

    this.certificateFacade.load();
  }

  async cancelEnrollment(row: { id: string; courseTitle: string }): Promise<void> {
    const result = await this.confirmDialog.open({
      title: 'Kaydı iptal et',
      message: `"${row.courseTitle}" kursundaki kaydı iptal etmek istediğinize emin misiniz?`,
      confirmText: 'İptal Et',
      danger: true,
      inputLabel: 'İptal sebebi (opsiyonel)',
      inputPlaceholder: 'Örn. katılımcı talebi',
    });
    if (!result.confirmed) {
      return;
    }

    this.enrollmentData.cancel(row.id, result.value).subscribe({
      next: () => {
        this.notification.success('Kayıt iptal edildi.');
        this.loadEnrollments();
      },
      error: () => this.notification.error('Kayıt iptal edilirken bir sorun oluştu.'),
    });
  }

  async completeEnrollment(row: { id: string }): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Kursu tamamla',
      message: 'Bu katılımcının kursu tamamladığını onaylıyor musunuz?',
      confirmText: 'Tamamlandı Olarak İşaretle',
    });
    if (!confirmed) {
      return;
    }

    this.enrollmentData.complete(row.id).subscribe({
      next: () => {
        this.notification.success('Kayıt tamamlandı olarak işaretlendi.');
        this.loadEnrollments();
      },
      error: () => this.notification.error('İşlem sırasında bir sorun oluştu.'),
    });
  }

  private loadEnrollments(): void {
    this.enrollmentData.getAll().subscribe((all) => {
      this.enrollments.set(all.filter((e) => e.participantId === this.participantId));
    });
  }

  async deleteParticipant(): Promise<void> {
    const current = this.participant();
    if (!current) {
      return;
    }

    if (this.hasActiveEnrollment) {
      await this.confirmDialog.alert({
        title: 'Katılımcı silinemez',
        message: 'Bu katılımcının aktif kurs kaydı var. Silmeden önce kayıtlarını iptal edin.',
      });
      return;
    }

    const confirmed = await this.confirmDialog.confirm({
      title: 'Katılımcıyı sil',
      message: `"${current.fullName}" adlı katılımcıyı silmek istediğinize emin misiniz?`,
      confirmText: 'Sil',
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.participantData.delete(current.id).subscribe({
      next: () => {
        this.notification.success('Katılımcı silindi.');
        this.router.navigate(['/katilimcilar']);
      },
      error: () => this.notification.error('Katılımcı silinirken bir sorun oluştu.'),
    });
  }
}