import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CourseDataService } from '../../services/course-data.service';
import { ParticipantDataService } from '../../services/participant-data.service';
import { InstructorDataService } from '../../services/instructor-data.service';
import { ExamDataService } from '../../services/exam-data.service';
import { EnrollmentDataService } from '../../services/enrollment-data.service';
import { ExamResultDataService } from '../../services/exam-result-data.service';
import { ModuleDataService } from '../../services/module-data.service';
import { AttendanceRecordDataService } from '../../services/attendance-record-data.service';
import { CertificateEligibilityFacade } from '../../services/certificate-eligibility.facade';
import { AuthService } from '../../../../core/services/auth.service';
import { AuditService } from '../../../../core/services/audit.service';
import {
  CourseStatus,
  ExamStatus,
  EnrollmentStatus,
  CertificateStatus,
  ModuleStatus,
  UserRole,
} from '../../../../core/models/enums';
import { Course, Participant, Instructor, Exam, Enrollment, ExamResult, CourseModule, AttendanceRecord } from '../../models';
import { AuditLogEntry } from '../../../../core/models/audit-log-entry.model';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Router, RouterLink } from '@angular/router';

type KpiIcon = 'course' | 'exam' | 'certificate' | 'people' | 'instructor' | 'check' | 'alert';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const PREVIEW_LIMIT = 4;

interface DashboardKpi {
  label: string;
  value: number;
  icon: KpiIcon;
  subtitle?: string;
  previewItems?: string[];
  previewEmptyText?: string;
  viewAllPath?: string;
}

interface CourseProgressRow {
  courseId: string;
  courseTitle: string;
  enrolledAt: string;
  progress: number;
}

type UpcomingActivityType = 'ders' | 'sinav';

interface UpcomingActivityRow {
  id: string;
  type: UpcomingActivityType;
  title: string;
  courseTitle: string;
  date: string;
  daysLeft: number;
}

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink, DatePipe],
  templateUrl: './dashboard-page.component.html',
  styleUrl: './dashboard-page.component.scss',
})
export class DashboardPageComponent implements OnInit {
  private readonly courseData = inject(CourseDataService);
  private readonly participantData = inject(ParticipantDataService);
  private readonly instructorData = inject(InstructorDataService);
  private readonly examData = inject(ExamDataService);
  private readonly enrollmentData = inject(EnrollmentDataService);
  private readonly examResultData = inject(ExamResultDataService);
  private readonly moduleData = inject(ModuleDataService);
  private readonly attendanceRecordData = inject(AttendanceRecordDataService);
  private readonly certificateFacade = inject(CertificateEligibilityFacade);
  private readonly auditService = inject(AuditService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly UserRole = UserRole;
  readonly PREVIEW_LIMIT = PREVIEW_LIMIT;
  readonly currentRole = this.auth.currentRole;
  readonly currentDisplayName = this.auth.currentDisplayName;

  private readonly courses = signal<Course[]>([]);
  private readonly participants = signal<Participant[]>([]);
  private readonly instructors = signal<Instructor[]>([]);
  private readonly exams = signal<Exam[]>([]);
  private readonly enrollments = signal<Enrollment[]>([]);
  private readonly examResults = signal<ExamResult[]>([]);
  private readonly modules = signal<CourseModule[]>([]);
  private readonly attendanceRecords = signal<AttendanceRecord[]>([]);
  readonly recentActivity = signal<AuditLogEntry[]>([]);

  private readonly courseTitleById = computed(() => new Map(this.courses().map((c) => [c.id, c.title])));

  readonly pageTitle = computed(() => {
    switch (this.currentRole()) {
      case UserRole.EgitimYoneticisi:
        return 'Yönetim Paneli';
      case UserRole.Egitmen:
        return 'Eğitmen Panelim';
      default:
        return 'Panelim';
    }
  });

  readonly welcomeMessage = computed(() => {
    const name = this.currentDisplayName();
    switch (this.currentRole()) {
      case UserRole.EgitimYoneticisi:
        return `Hoş geldiniz${name ? ', ' + name : ''}. Sistem geneline buradan göz atabilirsiniz.`;
      case UserRole.Egitmen:
        return `Hoş geldiniz${name ? ', ' + name : ''}. Kurslarınızın güncel durumu aşağıda.`;
      default:
        return `Hoş geldiniz${name ? ', ' + name : ''}. Eğitim yolculuğunuz burada.`;
    }
  });

  readonly adminKpis = computed<DashboardKpi[]>(() => {
    const publishedCourses = this.courses().filter((c) => c.status === CourseStatus.Yayinda);
    const eligibleCertificates = this.certificateFacade
      .eligibilityList()
      .filter((c) => c.status === CertificateStatus.Uygun || c.status === CertificateStatus.Uretildi).length;

    return [
      {
        label: 'Toplam Kurs',
        value: this.courses().length,
        icon: 'course',
        previewItems: this.courses().map((c) => c.title),
        previewEmptyText: 'Henüz kurs yok.',
        viewAllPath: '/kurslar',
      },
      {
        label: 'Yayındaki Kurslar',
        value: publishedCourses.length,
        icon: 'course',
        previewItems: publishedCourses.map((c) => c.title),
        previewEmptyText: 'Yayında kurs yok.',
        viewAllPath: '/kurslar',
      },
      {
        label: 'Toplam Katılımcı',
        value: this.participants().length,
        icon: 'people',
        viewAllPath: '/katilimcilar',
      },
      {
        label: 'Toplam Eğitmen',
        value: this.instructors().length,
        icon: 'instructor',
        previewItems: this.instructors().map((i) => i.fullName),
      },
      { label: 'Sertifikaya Uygun Katılımcı', value: eligibleCertificates, icon: 'certificate', viewAllPath: '/sertifikalar' },
    ];
  });

  readonly instructorKpis = computed<DashboardKpi[]>(() => {
    const myId = this.auth.currentInstructorId();
    const myCourses = this.courses().filter((c) => c.instructorId === myId);
    const myCourseIds = new Set(myCourses.map((c) => c.id));

    const activeStudents = this.enrollments().filter(
      (e) => myCourseIds.has(e.courseId) && e.status === EnrollmentStatus.Aktif,
    ).length;

    const publishedExams = this.exams().filter(
      (e) => myCourseIds.has(e.courseId) && e.status === ExamStatus.Yayinda,
    );

    const eligibleCertificates = this.certificateFacade
      .eligibilityList()
      .filter(
        (c) =>
          myCourseIds.has(c.courseId) &&
          (c.status === CertificateStatus.Uygun || c.status === CertificateStatus.Uretildi),
      ).length;

    const pendingModules = this.pendingAttendanceModules();
    const courseTitles = this.courseTitleById();

    return [
      {
        label: 'Verdiğim Kurslar',
        value: myCourses.length,
        icon: 'course',
        previewItems: myCourses.map((c) => c.title),
        previewEmptyText: 'Henüz bir kurs vermiyorsunuz.',
        viewAllPath: '/kurslar',
      },
      { label: 'Aktif Öğrencilerim', value: activeStudents, icon: 'people' },
      {
        label: 'Yayındaki Sınavlarım',
        value: publishedExams.length,
        icon: 'exam',
        previewItems: publishedExams.map((e) => e.title),
        previewEmptyText: 'Yayında sınavınız yok.',
        viewAllPath: '/sinavlar',
      },
      {
        label: 'Sertifikaya Uygun Öğrencilerim',
        value: eligibleCertificates,
        icon: 'certificate',
        viewAllPath: '/sertifikalar',
      },
      {
        label: 'Bekleyen Katılım Girişi',
        value: pendingModules.length,
        icon: 'alert',
        previewItems: pendingModules.map((m) => `${courseTitles.get(m.courseId) ?? m.courseId} — ${m.title}`),
        previewEmptyText: 'Bekleyen katılım girişi yok.',
        viewAllPath: '/kurslar',
      },
    ];
  });

  /** Tarihi geçtiği halde en az bir katılımcı için katılımı girilmemiş, kendi kurslarına ait yayındaki modüller. */
  private readonly pendingAttendanceModules = computed<CourseModule[]>(() => {
    const myId = this.auth.currentInstructorId();
    const myCourseIds = new Set(this.courses().filter((c) => c.instructorId === myId).map((c) => c.id));
    const enrollments = this.enrollments();
    const attendance = this.attendanceRecords();
    const now = Date.now();

    return this.modules().filter((m) => {
      if (!myCourseIds.has(m.courseId) || m.status !== ModuleStatus.Yayinda) {
        return false;
      }
      if (new Date(m.lessonDate).getTime() >= now) {
        return false;
      }
      const participantIds = enrollments.filter((e) => e.courseId === m.courseId).map((e) => e.participantId);
      if (participantIds.length === 0) {
        return false;
      }
      const recorded = new Set(
        attendance.filter((a) => a.moduleId === m.id).map((a) => a.participantId),
      );
      return participantIds.some((id) => !recorded.has(id));
    });
  });

  /**
   * "Son Aktiviteler" yerine eğitmen dashboard'unda gösterilen kompakt
   * istatistik özeti (bkz. /istatistiklerim sayfasındaki detaylı hali) —
   * kendi kurslarına kayıtlı öğrencilerin ortalama katılım oranı ve sınav
   * başarı oranı.
   */
  readonly instructorStatsOverview = computed(() => {
    const myId = this.auth.currentInstructorId();
    const myCourseIds = new Set(this.courses().filter((c) => c.instructorId === myId).map((c) => c.id));

    const attendanceRates = Array.from(myCourseIds).map((courseId) => {
      const participantIds = this.enrollments()
        .filter(
          (e) =>
            e.courseId === courseId &&
            (e.status === EnrollmentStatus.Aktif || e.status === EnrollmentStatus.Tamamlandi),
        )
        .map((e) => e.participantId);
      if (participantIds.length === 0) {
        return null;
      }
      const rates = participantIds.map((pid) => this.certificateFacade.getAttendanceRate(pid, courseId));
      return rates.reduce((sum, r) => sum + r, 0) / rates.length;
    });
    const validRates = attendanceRates.filter((r): r is number => r !== null);
    const averageAttendanceRate =
      validRates.length === 0 ? 0 : Math.round(validRates.reduce((sum, r) => sum + r, 0) / validRates.length);

    const latestByKey = new Map<string, ExamResult>();
    this.examResults()
      .filter((r) => myCourseIds.has(r.courseId))
      .forEach((r) => {
        const key = `${r.participantId}::${r.examId}`;
        const existing = latestByKey.get(key);
        if (!existing || new Date(r.completedAt) > new Date(existing.completedAt)) {
          latestByKey.set(key, r);
        }
      });
    const latestResults = Array.from(latestByKey.values());
    const examSuccessRate =
      latestResults.length === 0
        ? 0
        : Math.round((latestResults.filter((r) => r.passed).length / latestResults.length) * 100);

    return {
      courseCount: myCourseIds.size,
      averageAttendanceRate,
      examSuccessRate,
    };
  });

  /** Eğitmenin kendi kurslarında önümüzdeki 1 hafta içinde işlenecek ders ve sınavlar. */
  readonly instructorUpcomingActivities = computed<UpcomingActivityRow[]>(() => {
    const myId = this.auth.currentInstructorId();
    const titles = this.courseTitleById();
    const myCourseIds = new Set(this.courses().filter((c) => c.instructorId === myId).map((c) => c.id));

    const lessonRows: UpcomingActivityRow[] = this.modules()
      .filter((m) => myCourseIds.has(m.courseId) && m.status === ModuleStatus.Yayinda)
      .map((m) => ({
        id: m.id,
        type: 'ders' as const,
        title: m.title,
        courseTitle: titles.get(m.courseId) ?? m.courseId,
        date: m.lessonDate,
        daysLeft: 0,
      }));

    const examRows: UpcomingActivityRow[] = this.exams()
      .filter((e) => myCourseIds.has(e.courseId) && e.status === ExamStatus.Yayinda)
      .map((e) => ({
        id: e.id,
        type: 'sinav' as const,
        title: e.title,
        courseTitle: titles.get(e.courseId) ?? e.courseId,
        date: e.examDate,
        daysLeft: 0,
      }));

    return this.filterUpcomingWithinWeek([...lessonRows, ...examRows]);
  });

  readonly participantKpis = computed<DashboardKpi[]>(() => {
    const myId = this.auth.currentParticipantId();
    const myEnrollments = this.enrollments().filter((e) => e.participantId === myId);
    const titles = this.courseTitleById();

    const activeEnrollments = myEnrollments.filter((e) => e.status === EnrollmentStatus.Aktif);
    const completedEnrollments = myEnrollments.filter((e) => e.status === EnrollmentStatus.Tamamlandi);

    const myResults = this.examResults().filter((r) => r.participantId === myId);
    const latestByExamId = new Map<string, ExamResult>();
    myResults.forEach((r) => {
      const existing = latestByExamId.get(r.examId);
      if (!existing || new Date(r.completedAt) > new Date(existing.completedAt)) {
        latestByExamId.set(r.examId, r);
      }
    });
    const latestResults = Array.from(latestByExamId.values());
    const passedResults = latestResults.filter((r) => r.passed);

    const examTitleById = new Map(this.exams().map((e) => [e.id, e.title]));

    const issuedCertificates = this.certificateFacade
      .eligibilityList()
      .filter((c) => c.participantId === myId && c.status === CertificateStatus.Uretildi);

    return [
      {
        label: 'Aktif Kurslarım',
        value: activeEnrollments.length,
        icon: 'course',
        subtitle: 'Devam ettiğiniz kurslar',
        previewItems: activeEnrollments.map((e) => titles.get(e.courseId) ?? e.courseId),
        previewEmptyText: 'Aktif kaydınız yok.',
        viewAllPath: '/kurslar?view=kurslarim',
      },
      {
        label: 'Tamamladığım Kurslar',
        value: completedEnrollments.length,
        icon: 'check',
        subtitle: 'Bitirdiğiniz kurslar',
        previewItems: completedEnrollments.map((e) => titles.get(e.courseId) ?? e.courseId),
        previewEmptyText: 'Henüz tamamlanmış kursunuz yok.',
        viewAllPath: '/kurslar?view=kurslarim',
      },
      {
        label: 'Girdiğim Sınavlar',
        value: latestResults.length,
        icon: 'exam',
        subtitle: 'Toplam sınav denemesi',
        previewItems: latestResults.map((r) => examTitleById.get(r.examId) ?? r.examId),
        previewEmptyText: 'Henüz sınava girmediniz.',
        viewAllPath: '/sinavlar',
      },
      {
        label: 'Geçtiğim Sınavlar',
        value: passedResults.length,
        icon: 'check',
        subtitle: 'Başarılı olduğunuz sınavlar',
        viewAllPath: '/istatistiklerim',
      },
      {
        label: 'Sertifikalarım',
        value: issuedCertificates.length,
        icon: 'certificate',
        subtitle: 'Kazandığınız sertifikalar',
        previewItems: issuedCertificates.map((c) => titles.get(c.courseId) ?? c.courseId),
        previewEmptyText: 'Henüz sertifikanız yok.',
        viewAllPath: '/sertifikalarim',
      },
    ];
  });

  /**
   * "Son Aktiviteler" yerine katılımcı dashboard'unda gösterilen kompakt
   * istatistik özeti (bkz. /istatistiklerim sayfasındaki detaylı hali) —
   * yüz yüze eğitim veren bir kurumda "aktivite akışı" yerine katılım/başarı
   * özetinin anlamlı olduğu düşünülerek eklendi.
   */
  readonly participantStatsOverview = computed(() => {
    const progress = this.courseProgress();
    const averageAttendanceRate =
      progress.length === 0 ? 0 : Math.round(progress.reduce((sum, p) => sum + p.progress, 0) / progress.length);

    const myId = this.auth.currentParticipantId();
    const latestByExamId = new Map<string, ExamResult>();
    this.examResults()
      .filter((r) => r.participantId === myId)
      .forEach((r) => {
        const existing = latestByExamId.get(r.examId);
        if (!existing || new Date(r.completedAt) > new Date(existing.completedAt)) {
          latestByExamId.set(r.examId, r);
        }
      });
    const latestResults = Array.from(latestByExamId.values());
    const examSuccessRate =
      latestResults.length === 0
        ? 0
        : Math.round((latestResults.filter((r) => r.passed).length / latestResults.length) * 100);

    return {
      courseCount: progress.length,
      averageAttendanceRate,
      examSuccessRate,
    };
  });

  /**
   * Katılımcının aktif VE tamamladığı kurslardaki ilerlemesi — devamsızlık/
   * katılım oranına göre hesaplanır. Kurs tamamlandığında (otomatik ya da
   * elle) bu listeden kaybolmaz, %100 olarak görünmeye devam eder.
   *
   * Bir katılımcının aynı kursta birden fazla kayıt geçmişi olabilir (örn.
   * bir kez tamamlayıp tekrar kaydolmuş) — kursId'ye göre tekilleştirilir,
   * varsa aktif kayıt öncelikli gösterilir, aksi halde tamamlanan kayıt.
   */
  readonly courseProgress = computed<CourseProgressRow[]>(() => {
    const myId = this.auth.currentParticipantId();
    const titles = this.courseTitleById();

    const relevant = this.enrollments().filter(
      (e) =>
        e.participantId === myId &&
        (e.status === EnrollmentStatus.Aktif || e.status === EnrollmentStatus.Tamamlandi),
    );

    const byCourseId = new Map<string, Enrollment>();
    relevant.forEach((e) => {
      const existing = byCourseId.get(e.courseId);
      if (!existing || existing.status !== EnrollmentStatus.Aktif) {
        byCourseId.set(e.courseId, e);
      }
    });

    return Array.from(byCourseId.values()).map((e) => ({
      courseId: e.courseId,
      courseTitle: titles.get(e.courseId) ?? e.courseId,
      enrolledAt: e.enrolledAt,
      progress: this.certificateFacade.getAttendanceRate(myId, e.courseId),
    }));
  });

  /** Katılımcının aktif kurslarında önümüzdeki 1 hafta içinde işlenecek dersler — takvim olayı gibi gösterilir. */
  readonly upcomingActivities = computed<UpcomingActivityRow[]>(() => {
    const myId = this.auth.currentParticipantId();
    const titles = this.courseTitleById();

    const myActiveCourseIds = new Set(
      this.enrollments()
        .filter((e) => e.participantId === myId && e.status === EnrollmentStatus.Aktif)
        .map((e) => e.courseId),
    );

    const lessonRows: UpcomingActivityRow[] = this.modules()
      .filter((m) => myActiveCourseIds.has(m.courseId) && m.status === ModuleStatus.Yayinda)
      .map((m) => ({
        id: m.id,
        type: 'ders' as const,
        title: m.title,
        courseTitle: titles.get(m.courseId) ?? m.courseId,
        date: m.lessonDate,
        daysLeft: 0,
      }));

    const examRows: UpcomingActivityRow[] = this.exams()
      .filter((e) => myActiveCourseIds.has(e.courseId) && e.status === ExamStatus.Yayinda)
      .map((e) => ({
        id: e.id,
        type: 'sinav' as const,
        title: e.title,
        courseTitle: titles.get(e.courseId) ?? e.courseId,
        date: e.examDate,
        daysLeft: 0,
      }));

    return this.filterUpcomingWithinWeek([...lessonRows, ...examRows]);
  });

  /** Ders ve sınavları tek listede birleştirip önümüzdeki 1 hafta içindekileri tarihe göre sıralar. */
  private filterUpcomingWithinWeek(rows: UpcomingActivityRow[]): UpcomingActivityRow[] {
    const now = Date.now();
    return rows
      .map((row) => ({ ...row, daysLeft: Math.ceil((new Date(row.date).getTime() - now) / DAY_MS) }))
      .filter((row) => {
        const diff = new Date(row.date).getTime() - now;
        return diff >= 0 && diff <= WEEK_MS;
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }

  navigateTo(path?: string): void {
    if (path) {
      this.router.navigateByUrl(path);
    }
  }

  ngOnInit(): void {
    this.courseData.getAll().subscribe((courses) => this.courses.set(courses));
    this.participantData.getAll().subscribe((participants) => this.participants.set(participants));
    this.instructorData.getAll().subscribe((instructors) => this.instructors.set(instructors));
    this.examData.getAll().subscribe((exams) => this.exams.set(exams));
    this.enrollmentData.getAll().subscribe((enrollments) => this.enrollments.set(enrollments));
    this.examResultData.getAll().subscribe((results) => this.examResults.set(results));
    this.moduleData.getAll().subscribe((modules) => this.modules.set(modules));
    this.attendanceRecordData.getAll().subscribe((records) => this.attendanceRecords.set(records));
    this.certificateFacade.load();

    if (this.auth.hasRole(UserRole.EgitimYoneticisi)) {
      this.auditService.getAll().subscribe((entries) => {
        const sorted = [...entries].sort(
          (a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
        );
        this.recentActivity.set(sorted.slice(0, 5));
      });
    }
  }

  formatRelativeTime(iso: string): string {
    return new Date(iso).toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}