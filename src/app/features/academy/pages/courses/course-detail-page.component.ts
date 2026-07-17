import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CourseDataService } from '../../services/course-data.service';
import { EnrollmentDataService } from '../../services/enrollment-data.service';
import { ParticipantDataService } from '../../services/participant-data.service';
import { ModuleDataService } from '../../services/module-data.service';
import { ModuleChangeRequestDataService } from '../../services/module-change-request-data.service';
import { ExamDataService } from '../../services/exam-data.service';
import { ExamResultDataService } from '../../services/exam-result-data.service';
import { AttendanceRecordDataService } from '../../services/attendance-record-data.service';
import { InstructorDataService } from '../../services/instructor-data.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../../core/services/confirm-dialog.service';
import { AuthService } from '../../../../core/services/auth.service';
import { HasRoleDirective } from '../../../../shared/directives/has-role.directive';
import { FilterSelectComponent, FilterSelectOption } from '../../../../shared/components/filter-select/filter-select.component';
import {
  Course,
  Enrollment,
  Participant,
  CourseModule,
  Exam,
  ExamResult,
  AttendanceRecord,
  ModuleChangeRequest,
} from '../../models';
import {
  EnrollmentStatus,
  ModuleStatus,
  ExamStatus,
  AttendanceStatus,
  CourseStatus,
  ModuleChangeType,
  ModuleChangeRequestStatus,
  UserRole,
} from '../../../../core/models/enums';

const CHANGE_TYPE_LABELS: Record<ModuleChangeType, string> = {
  [ModuleChangeType.Olusturma]: 'Oluşturma',
  [ModuleChangeType.Guncelleme]: 'Güncelleme',
  [ModuleChangeType.Silme]: 'Silme',
};

const ENROLLMENT_STATUS_LABELS: Record<EnrollmentStatus, string> = {
  [EnrollmentStatus.Beklemede]: 'Beklemede',
  [EnrollmentStatus.Aktif]: 'Aktif',
  [EnrollmentStatus.Tamamlandi]: 'Tamamlandı',
  [EnrollmentStatus.IptalEdildi]: 'İptal Edildi',
};

const MODULE_STATUS_LABELS: Record<ModuleStatus, string> = {
  [ModuleStatus.Taslak]: 'Taslak',
  [ModuleStatus.Yayinda]: 'Yayında',
  [ModuleStatus.Pasif]: 'Pasif',
};

const MODULE_STATUS_MODIFIERS: Record<ModuleStatus, string> = {
  [ModuleStatus.Taslak]: 'taslak',
  [ModuleStatus.Yayinda]: 'yayinda',
  [ModuleStatus.Pasif]: 'pasif',
};

const COURSE_STATUS_LABELS: Record<CourseStatus, string> = {
  [CourseStatus.Taslak]: 'Taslak',
  [CourseStatus.Yayinda]: 'Yayında',
  [CourseStatus.Arsivlendi]: 'Arşivlendi',
};

const COURSE_STATUS_MODIFIERS: Record<CourseStatus, string> = {
  [CourseStatus.Taslak]: 'taslak',
  [CourseStatus.Yayinda]: 'yayinda',
  [CourseStatus.Arsivlendi]: 'arsivlendi',
};

const EXAM_STATUS_LABELS: Record<ExamStatus, string> = {
  [ExamStatus.Taslak]: 'Taslak',
  [ExamStatus.Yayinda]: 'Yayında',
  [ExamStatus.Kapandi]: 'Kapandı',
};

const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  [AttendanceStatus.Katildi]: 'Katıldı',
  [AttendanceStatus.Katilmadi]: 'Katılmadı',
  [AttendanceStatus.Mazeretli]: 'Mazeretli',
};

const ATTENDANCE_STATUS_MODIFIERS: Record<AttendanceStatus, string> = {
  [AttendanceStatus.Katildi]: 'katildi',
  [AttendanceStatus.Katilmadi]: 'katilmadi',
  [AttendanceStatus.Mazeretli]: 'mazeretli',
};

type CourseDetailTab = 'genel' | 'moduller' | 'katilimcilar' | 'katilim' | 'sinavlar' | 'sonuclar';

const ENROLLMENT_PAGE_SIZE = 6;

@Component({
  selector: 'app-course-detail-page',
  standalone: true,
  imports: [DatePipe, RouterLink, HasRoleDirective, FilterSelectComponent],
  templateUrl: './course-detail-page.component.html',
  styleUrl: './course-detail-page.component.scss',
})
export class CourseDetailPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly courseData = inject(CourseDataService);
  private readonly enrollmentData = inject(EnrollmentDataService);
  private readonly participantData = inject(ParticipantDataService);
  private readonly moduleData = inject(ModuleDataService);
  private readonly moduleChangeRequestData = inject(ModuleChangeRequestDataService);
  private readonly examData = inject(ExamDataService);
  private readonly examResultData = inject(ExamResultDataService);
  private readonly attendanceData = inject(AttendanceRecordDataService);
  private readonly instructorData = inject(InstructorDataService);
  private readonly notification = inject(NotificationService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly auth = inject(AuthService);

  readonly EnrollmentStatus = EnrollmentStatus;
  readonly AttendanceStatus = AttendanceStatus;
  readonly ENROLLMENT_STATUS_LABELS = ENROLLMENT_STATUS_LABELS;
  readonly MODULE_STATUS_LABELS = MODULE_STATUS_LABELS;
  readonly MODULE_STATUS_MODIFIERS = MODULE_STATUS_MODIFIERS;
  readonly COURSE_STATUS_LABELS = COURSE_STATUS_LABELS;
  readonly COURSE_STATUS_MODIFIERS = COURSE_STATUS_MODIFIERS;
  readonly CourseStatus = CourseStatus;
  readonly EXAM_STATUS_LABELS = EXAM_STATUS_LABELS;
  readonly ExamStatus = ExamStatus;
  readonly ATTENDANCE_STATUS_LABELS = ATTENDANCE_STATUS_LABELS;
  readonly ATTENDANCE_STATUS_MODIFIERS = ATTENDANCE_STATUS_MODIFIERS;
  readonly attendanceStatusOptions = Object.values(AttendanceStatus);

  readonly STAFF_ROLES = [UserRole.EgitimYoneticisi, UserRole.Egitmen];
  readonly MANAGER_ROLES = [UserRole.EgitimYoneticisi];

  readonly course = signal<Course | null>(null);
  readonly loading = signal(true);
  readonly activeTab = signal<CourseDetailTab>('genel');
  readonly openFaqIndex = signal<number | null>(null);

  private instructorNameById = new Map<string, string>();

  readonly enrollments = signal<Enrollment[]>([]);
  readonly allParticipants = signal<Participant[]>([]);
  readonly selectedParticipantId = signal<string>('');
  readonly enrollmentPage = signal(1);

  readonly modules = signal<CourseModule[]>([]);
  readonly exams = signal<Exam[]>([]);
  private readonly examResults = signal<ExamResult[]>([]);
  private readonly moduleChangeRequests = signal<ModuleChangeRequest[]>([]);
  readonly withdrawingModuleRequestIds = signal<Set<string>>(new Set());

  /** Bu kursun eğitmeninin, mevcut bir modül için gönderdiği ve henüz karara bağlanmamış talebi (varsa) — moduleId'ye göre. */
  readonly pendingModuleRequestByModuleId = computed(() => {
    const map = new Map<string, ModuleChangeRequest>();
    this.moduleChangeRequests()
      .filter((r) => r.status === ModuleChangeRequestStatus.Beklemede && r.moduleId)
      .forEach((r) => map.set(r.moduleId!, r));
    return map;
  });

  /** Henüz onaylanmamış, yeni modül oluşturma talepleri — karşılık gelen bir modül kaydı olmadığı için ayrı listelenir. */
  readonly pendingModuleCreationRequests = computed(() =>
    this.moduleChangeRequests().filter(
      (r) => r.status === ModuleChangeRequestStatus.Beklemede && r.changeType === ModuleChangeType.Olusturma,
    ),
  );

  readonly ModuleChangeType = ModuleChangeType;
  readonly CHANGE_TYPE_LABELS = CHANGE_TYPE_LABELS;

  readonly selectedModuleId = signal<string>('');
  private readonly attendanceRecords = signal<AttendanceRecord[]>([]);
  readonly pendingAttendance = signal<Map<string, AttendanceStatus>>(new Map());

  courseId = '';
  private participantNameById = new Map<string, string>();

  readonly resultRows = computed(() => {
    const exams = this.exams();
    const examTitleById = new Map(exams.map((e) => [e.id, e.title]));

    const latestByExamId = new Map<string, ExamResult>();
    this.examResults().forEach((r) => {
      const key = `${r.participantId}::${r.examId}`;
      const existing = latestByExamId.get(key);
      if (!existing || new Date(r.completedAt) > new Date(existing.completedAt)) {
        latestByExamId.set(key, r);
      }
    });

    let results = Array.from(latestByExamId.values());
    if (this.auth.hasRole(UserRole.Katilimci)) {
      const myId = this.auth.currentParticipantId();
      results = results.filter((r) => r.participantId === myId);
    }

    return results.map((r) => ({
      participantName: this.participantNameById.get(r.participantId) ?? r.participantId,
      examTitle: examTitleById.get(r.examId) ?? r.examId,
      netScore: r.netScore,
      passed: r.passed,
      completedAt: r.completedAt,
    }));
  });

  readonly enrollmentTotalPages = computed(() =>
    Math.max(1, Math.ceil(this.enrollments().length / ENROLLMENT_PAGE_SIZE)),
  );

  /** Bir işlem sonrası kayıt sayısı azalıp mevcut sayfa artık aşılmışsa (örn. son sayfadaki tek kayıt kayboldu) otomatik geri düşer. */
  readonly currentEnrollmentPage = computed(() =>
    Math.min(this.enrollmentPage(), this.enrollmentTotalPages()),
  );

  readonly pagedEnrollments = computed(() => {
    const start = (this.currentEnrollmentPage() - 1) * ENROLLMENT_PAGE_SIZE;
    return this.enrollments().slice(start, start + ENROLLMENT_PAGE_SIZE);
  });

  onEnrollmentPageChange(page: number): void {
    this.enrollmentPage.set(page);
  }

  /** Katılım (yoklama) sekmesinde işlem yapılabilecek katılımcılar — sadece AKTİF kayıtlılar. Tamamlamış/iptal edilmiş kayıtlar için yeni yoklama girilemez. */
  readonly enrolledParticipants = computed(() => {
    const participantIds = new Set(
      this.enrollments()
        .filter((e) => e.status === EnrollmentStatus.Aktif)
        .map((e) => e.participantId),
    );
    return this.allParticipants().filter((p) => participantIds.has(p.id));
  });

  readonly moduleOptions = computed<FilterSelectOption[]>(() =>
    this.modules().map((m) => ({
      value: m.id,
      label: `${m.title} — ${this.formatLessonDate(m.lessonDate)}${this.isModulePendingAttendance(m) ? ' ⚠' : ''}`,
    })),
  );

  readonly selectedModule = computed(() => this.modules().find((m) => m.id === this.selectedModuleId()) ?? null);

  readonly missingAttendanceCount = computed(() => {
    const module = this.selectedModule();
    return module ? this.missingAttendanceParticipantIds(module).length : 0;
  });

  readonly isManager = computed(() => this.auth.hasRole(UserRole.EgitimYoneticisi));
  readonly isParticipant = computed(() => this.auth.hasRole(UserRole.Katilimci));

  /**
   * Katılımcının bu kurstaki en güncel kayıt durumu (varsa) — "Kursa Katıl"
   * butonunun görünürlüğünü belirler. Aynı kursta geçmişte iptal edilmiş bir
   * kayıt varsa yeniden talep gönderebilir, o yüzden en son kaydı esas alırız.
   */
  readonly myEnrollment = computed<Enrollment | null>(() => {
    const myId = this.auth.currentParticipantId();
    const mine = this.enrollments()
      .filter((e) => e.participantId === myId)
      .sort((a, b) => new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime());
    return mine.length > 0 ? mine[0] : null;
  });

  readonly canJoinCourse = computed(() => {
    const status = this.myEnrollment()?.status;
    return !status || status === EnrollmentStatus.IptalEdildi;
  });

  readonly joiningCourse = signal(false);
  readonly withdrawingJoinRequest = signal(false);

  readonly learningOutcomes = computed(() => this.course()?.learningOutcomes ?? []);
  readonly requiredTools = computed(() => this.course()?.requiredTools ?? []);
  readonly faqs = computed(() => this.course()?.faqs ?? []);

  ngOnInit(): void {
    this.courseId = this.route.snapshot.paramMap.get('id') ?? '';
    if (!this.courseId) {
      this.loading.set(false);
      return;
    }

    this.courseData.getById(this.courseId).subscribe((course) => {
      this.course.set(course);
      this.loading.set(false);
    });

    this.participantData.getAll().subscribe((participants) => {
      this.allParticipants.set(participants);
      participants.forEach((p) => this.participantNameById.set(p.id, p.fullName));
    });

    this.loadEnrollments();
    this.loadModules();
    this.loadExams();
    this.loadExamResults();
    this.loadAttendance();
    this.loadModuleChangeRequests();

    this.instructorData.getAll().subscribe((instructors) => {
      this.instructorNameById = new Map(instructors.map((i) => [i.id, i.fullName]));
    });
  }

  selectTab(tab: CourseDetailTab): void {
    this.activeTab.set(tab);
  }

  toggleFaq(index: number): void {
    this.openFaqIndex.update((current) => (current === index ? null : index));
  }

  participantName(participantId: string): string {
    return this.participantNameById.get(participantId) ?? participantId;
  }

  instructorName(instructorId: string): string {
    return this.instructorNameById.get(instructorId) ?? '—';
  }

  get availableParticipants(): Participant[] {
    const activeParticipantIds = new Set(
      this.enrollments()
        .filter((e) => e.status === EnrollmentStatus.Aktif)
        .map((e) => e.participantId),
    );
    return this.allParticipants().filter((p) => !activeParticipantIds.has(p.id));
  }

  /** Katılımcının kurs detayından doğrudan "Kursa Katıl" ile gönderdiği talep — requestEnrollment ile aynı Beklemede akışı. */
  async joinCourse(): Promise<void> {
    const current = this.course();
    if (!current || this.joiningCourse()) {
      return;
    }

    const confirmed = await this.confirmDialog.confirm({
      title: 'Kursa katıl',
      message: `"${current.title}" kursuna katılma talebiniz Eğitim Yöneticisi onayına gönderilecek. Devam edilsin mi?`,
      confirmText: 'Talebi Gönder',
    });
    if (!confirmed) {
      return;
    }

    this.joiningCourse.set(true);
    this.enrollmentData
      .requestEnrollment({ courseId: current.id, participantId: this.auth.currentParticipantId() })
      .subscribe({
        next: () => {
          this.notification.success('Katılma talebiniz gönderildi, Eğitim Yöneticisi onayı bekleniyor.');
          this.joiningCourse.set(false);
          this.loadEnrollments();
        },
        error: (err: Error) => {
          this.notification.error(err.message);
          this.joiningCourse.set(false);
        },
      });
  }

  async withdrawJoinRequest(): Promise<void> {
    const enrollment = this.myEnrollment();
    if (!enrollment || this.withdrawingJoinRequest()) {
      return;
    }

    const confirmed = await this.confirmDialog.confirm({
      title: 'Talebi geri çek',
      message: 'Bu kursa katılma talebinizi geri çekmek istediğinize emin misiniz?',
      confirmText: 'Talebi Geri Çek',
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.withdrawingJoinRequest.set(true);
    this.enrollmentData.withdraw(enrollment).subscribe({
      next: () => {
        this.notification.success('Katılma talebiniz geri çekildi.');
        this.withdrawingJoinRequest.set(false);
        this.loadEnrollments();
      },
      error: (err: Error) => {
        this.notification.error(err.message);
        this.withdrawingJoinRequest.set(false);
      },
    });
  }

  enrollParticipant(): void {
    const participantId = this.selectedParticipantId();
    if (!participantId) {
      this.notification.error('Lütfen bir katılımcı seçin.');
      return;
    }

    this.enrollmentData.enroll({ courseId: this.courseId, participantId }).subscribe({
      next: () => {
        this.notification.success('Katılımcı kursa kaydedildi.');
        this.selectedParticipantId.set('');
        this.loadEnrollments();
      },
      error: (err: Error) => this.notification.error(err.message),
    });
  }

  async deleteEnrollment(enrollment: Enrollment): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Kaydı sil',
      message: `"${this.participantName(enrollment.participantId)}" adlı katılımcının kurs kaydını kalıcı olarak silmek istediğinize emin misiniz?`,
      confirmText: 'Sil',
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.enrollmentData.remove(enrollment).subscribe({
      next: () => {
        this.notification.success('Kayıt silindi.');
        this.loadEnrollments();
      },
      error: () => this.notification.error('Kayıt silinirken bir sorun oluştu.'),
    });
  }

  /**
   * İş kuralı (sertifika uygunluğuyla aynı kural — bkz. CertificateEligibilityFacade):
   * bir katılımcının kursu "Tamamlandı" sayılabilmesi için katılım oranı
   * kursun minAttendanceRate eşiğini geçmeli VE en güncel sınav denemesi
   * geçer notta olmalı. İkisi birlikte sağlanmadan ne otomatik ne de elle
   * tamamlama yapılabilir.
   */
  isEligibleForCompletion(participantId: string): boolean {
    const course = this.course();
    const courseModules = this.modules();
    if (!course || courseModules.length === 0) {
      return false;
    }

    const attendedModuleIds = new Set(
      this.attendanceRecords()
        .filter((a) => a.participantId === participantId && a.status === AttendanceStatus.Katildi)
        .map((a) => a.moduleId),
    );
    const attendanceRate = Math.round(
      (courseModules.filter((m) => attendedModuleIds.has(m.id)).length / courseModules.length) * 100,
    );

    const latestResult = [...this.examResults()]
      .filter((r) => r.participantId === participantId)
      .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())[0];

    return attendanceRate >= course.minAttendanceRate && !!latestResult?.passed;
  }

  async deleteModule(module: CourseModule): Promise<void> {
    const isInstructor = this.auth.hasRole(UserRole.Egitmen);

    const confirmed = await this.confirmDialog.confirm({
      title: 'Modülü sil',
      message: isInstructor
        ? `"${module.title}" modülünün silinmesini talep etmek istediğinize emin misiniz? Bu işlem Eğitim Yöneticisi onayına gönderilecek.`
        : `"${module.title}" modülünü silmek istediğinize emin misiniz?`,
      confirmText: isInstructor ? 'Onaya Gönder' : 'Sil',
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    if (isInstructor) {
      this.moduleChangeRequestData.requestDelete(module, this.auth.currentInstructorId()).subscribe({
        next: () => {
          this.notification.success('Modül silme talebiniz Eğitim Yöneticisi onayına gönderildi.');
          this.loadModules();
          this.loadModuleChangeRequests();
        },
        error: () => this.notification.error('Talep gönderilirken bir sorun oluştu.'),
      });
      return;
    }

    this.moduleData.delete(module.id).subscribe({
      next: () => {
        this.notification.success('Modül silindi.');
        this.loadModules();
      },
      error: () => this.notification.error('Modül silinirken bir sorun oluştu.'),
    });
  }

  async publishExam(exam: Exam): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Sınavı yayınla',
      message: `"${exam.title}" sınavını yayınlamak istediğinize emin misiniz? Yayınlandıktan sonra katılımcılar sınava girebilir.`,
      confirmText: 'Yayınla',
    });
    if (!confirmed) {
      return;
    }

    this.examData.publish(exam).subscribe({
      next: () => {
        this.notification.success('Sınav yayınlandı.');
        this.loadExams();
      },
      error: () => this.notification.error('Sınav yayınlanırken bir sorun oluştu.'),
    });
  }

  async deleteExam(exam: Exam): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Sınavı sil',
      message: `"${exam.title}" sınavını silmek istediğinize emin misiniz?`,
      confirmText: 'Sil',
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.examData.delete(exam.id).subscribe({
      next: () => {
        this.notification.success('Sınav silindi.');
        this.loadExams();
      },
      error: () => this.notification.error('Sınav silinirken bir sorun oluştu.'),
    });
  }

  async deleteCourse(): Promise<void> {
    const current = this.course();
    if (!current) {
      return;
    }

    const confirmed = await this.confirmDialog.confirm({
      title: 'Kursu sil',
      message: `"${current.title}" adlı kursu silmek istediğinize emin misiniz?`,
      confirmText: 'Sil',
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.courseData.delete(current.id).subscribe({
      next: () => {
        this.notification.success('Kurs silindi.');
        this.router.navigate(['/kurslar']);
      },
      error: () => {
        this.notification.error('Kurs silinirken bir sorun oluştu.');
      },
    });
  }

  onModuleChange(moduleId: string): void {
    this.selectedModuleId.set(moduleId);
    this.rebuildPendingAttendance();
  }

  setPendingStatus(participantId: string, status: AttendanceStatus): void {
    const next = new Map(this.pendingAttendance());
    next.set(participantId, status);
    this.pendingAttendance.set(next);
  }

  /** Bir katılım rozetine tıklanınca durumu seçer ve anında kaydeder — ayrı bir "Kaydet" adımı gerekmez. */
  markAttendance(participantId: string, status: AttendanceStatus): void {
    const module = this.selectedModule();
    if (module && this.isModuleUpcoming(module)) {
      this.notification.error('Bu dersin tarihi henüz gelmedi. Katılım, ders tarihinden sonra girilebilir.');
      return;
    }
    this.setPendingStatus(participantId, status);
    this.saveAttendance(participantId);
  }

  /** Dersin tarihi henüz gelmediyse true — katılım ancak ders gerçekleştikten sonra girilebilir. */
  isModuleUpcoming(module: CourseModule): boolean {
    return new Date(module.lessonDate).getTime() > Date.now();
  }

  saveAttendance(participantId: string): void {
    const moduleId = this.selectedModuleId();
    const status = this.pendingAttendance().get(participantId);
    if (!moduleId || !status) {
      this.notification.error('Lütfen bir durum seçin.');
      return;
    }

    const existing = this.attendanceRecords().find(
      (a) => a.moduleId === moduleId && a.participantId === participantId,
    );

    const request$ = existing
      ? this.attendanceData.update(existing.id, { status })
      : this.attendanceData.create({
          courseId: this.courseId,
          moduleId,
          participantId,
          status,
          recordedAt: new Date().toISOString(),
        });

    request$.subscribe({
      next: () => {
        this.notification.success('Katılım kaydedildi.');
        this.loadAttendance(() => this.checkAutoComplete(participantId));
      },
      error: () => this.notification.error('Katılım kaydedilirken bir sorun oluştu.'),
    });
  }

  /**
   * Bir katılım kaydı girildiğinde, katılımcı artık tamamlama şartlarını
   * (katılım oranı + sınav başarısı — bkz. isEligibleForCompletion())
   * sağlıyorsa aktif kaydını otomatik olarak "Tamamlandı" durumuna geçirir —
   * eğitmenin ayrıca elle "Tamamla" butonuna basmasına gerek kalmaz.
   */
  private checkAutoComplete(participantId: string): void {
    if (!this.isEligibleForCompletion(participantId)) {
      return;
    }

    const enrollment = this.enrollments().find(
      (e) => e.participantId === participantId && e.status === EnrollmentStatus.Aktif,
    );
    if (!enrollment) {
      return;
    }

    this.enrollmentData.complete(enrollment.id).subscribe({
      next: () => {
        this.notification.success(
          `${this.participantName(participantId)} katılım ve sınav şartlarını sağladı, kaydı otomatik olarak "Tamamlandı" yapıldı.`,
        );
        this.loadEnrollments();
      },
    });
  }

  async deleteAttendance(participantId: string): Promise<void> {
    const moduleId = this.selectedModuleId();
    const existing = this.attendanceRecords().find(
      (a) => a.moduleId === moduleId && a.participantId === participantId,
    );
    if (!existing) {
      return;
    }

    const confirmed = await this.confirmDialog.confirm({
      title: 'Katılım kaydını sil',
      message: 'Bu katılım kaydını silmek istediğinize emin misiniz?',
      confirmText: 'Sil',
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.attendanceData.delete(existing.id).subscribe({
      next: () => {
        this.notification.success('Katılım kaydı silindi.');
        this.loadAttendance();
      },
      error: () => this.notification.error('Silme sırasında bir sorun oluştu.'),
    });
  }

  hasExistingRecord(participantId: string): boolean {
    const moduleId = this.selectedModuleId();
    return this.attendanceRecords().some(
      (a) => a.moduleId === moduleId && a.participantId === participantId,
    );
  }

  formatLessonDate(lessonDate: string): string {
    return new Date(lessonDate).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  isModuleOverdue(module: CourseModule): boolean {
    return new Date(module.lessonDate).getTime() < Date.now();
  }

  /** Dersin tarihi geçtiği halde bazı katılımcılar için katılım girilmemişse true — eğitmen için zorunlu hatırlatma. */
  isModulePendingAttendance(module: CourseModule): boolean {
    return this.isModuleOverdue(module) && this.missingAttendanceParticipantIds(module).length > 0;
  }

  private missingAttendanceParticipantIds(module: CourseModule): string[] {
    const recorded = new Set(
      this.attendanceRecords()
        .filter((a) => a.moduleId === module.id)
        .map((a) => a.participantId),
    );
    return this.enrolledParticipants()
      .filter((p) => !recorded.has(p.id))
      .map((p) => p.id);
  }

  private loadEnrollments(): void {
    this.enrollmentData.getAll().subscribe((all) => {
      this.enrollments.set(all.filter((e) => e.courseId === this.courseId));
    });
  }

  private loadModules(): void {
    this.moduleData.getAll().subscribe((all) => {
      const list = all
        .filter((m) => m.courseId === this.courseId)
        .sort((a, b) => a.order - b.order);
      this.modules.set(list);
      if (!this.selectedModuleId() && list.length > 0) {
        this.selectedModuleId.set(list[0].id);
      }
    });
  }

  private loadExams(): void {
    this.examData.getAll().subscribe((all) => {
      this.exams.set(all.filter((e) => e.courseId === this.courseId));
    });
  }

  private loadModuleChangeRequests(): void {
    this.moduleChangeRequestData.getAll().subscribe((all) => {
      this.moduleChangeRequests.set(all.filter((r) => r.courseId === this.courseId));
    });
  }

  /** Eğitmen, henüz karara bağlanmamış kendi modül değişiklik talebini geri çeker. */
  async withdrawModuleRequest(request: ModuleChangeRequest): Promise<void> {
    if (this.withdrawingModuleRequestIds().has(request.id)) {
      return;
    }

    const confirmed = await this.confirmDialog.confirm({
      title: 'Talebi geri çek',
      message: 'Bu modül değişiklik talebini geri çekmek istediğinize emin misiniz?',
      confirmText: 'Talebi Geri Çek',
      danger: true,
    });
    if (!confirmed) {
      return;
    }

    this.withdrawingModuleRequestIds.update((set) => new Set(set).add(request.id));

    this.moduleChangeRequestData.withdraw(request).subscribe({
      next: () => {
        this.notification.success('Modül değişiklik talebiniz geri çekildi.');
        this.withdrawingModuleRequestIds.update((set) => {
          const next = new Set(set);
          next.delete(request.id);
          return next;
        });
        this.loadModuleChangeRequests();
      },
      error: (err: Error) => {
        this.notification.error(err.message);
        this.withdrawingModuleRequestIds.update((set) => {
          const next = new Set(set);
          next.delete(request.id);
          return next;
        });
      },
    });
  }

  private loadExamResults(): void {
    this.examResultData.getAll().subscribe((all) => {
      this.examResults.set(all.filter((r) => r.courseId === this.courseId));
    });
  }

  private loadAttendance(onLoaded?: () => void): void {
    this.attendanceData.getAll().subscribe((all) => {
      this.attendanceRecords.set(all.filter((a) => a.courseId === this.courseId));
      this.rebuildPendingAttendance();
      onLoaded?.();
    });
  }

  private rebuildPendingAttendance(): void {
    const moduleId = this.selectedModuleId();
    const map = new Map<string, AttendanceStatus>();
    this.attendanceRecords()
      .filter((a) => a.moduleId === moduleId)
      .forEach((a) => map.set(a.participantId, a.status));
    this.pendingAttendance.set(map);
  }
}