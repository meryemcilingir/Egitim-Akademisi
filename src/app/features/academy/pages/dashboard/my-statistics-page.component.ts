import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CourseDataService } from '../../services/course-data.service';
import { EnrollmentDataService } from '../../services/enrollment-data.service';
import { ExamResultDataService } from '../../services/exam-result-data.service';
import { CertificateEligibilityFacade } from '../../services/certificate-eligibility.facade';
import { AuthService } from '../../../../core/services/auth.service';
import { EnrollmentStatus, UserRole } from '../../../../core/models/enums';
import { Course, Enrollment, ExamResult } from '../../models';

interface CourseAttendanceRow {
  courseId: string;
  courseTitle: string;
  attendanceRate: number;
}

const DONUT_CIRCUMFERENCE = 2 * Math.PI * 42;

/**
 * Hem Katılımcı hem Eğitmen için kullanılan istatistik özeti — kaç kursa
 * katıldığı/verdiği, kurs bazında katılım oranı ve sınav başarı oranı.
 * Yüz yüze eğitim veren bir kurum için "son aktiviteler" yerine anlamlı olan,
 * kalıcı bir özet (bkz. DashboardPageComponent'teki İstatistik Özeti kartı,
 * bu sayfaya bağlanır). Eğitmen için sayılar kendi ÖĞRENCİLERİNİN ortalaması,
 * katılımcı için ise kendi kişisel oranlarıdır.
 */
@Component({
  selector: 'app-my-statistics-page',
  standalone: true,
  templateUrl: './my-statistics-page.component.html',
  styleUrl: './my-statistics-page.component.scss',
})
export class MyStatisticsPageComponent implements OnInit {
  private readonly courseData = inject(CourseDataService);
  private readonly enrollmentData = inject(EnrollmentDataService);
  private readonly examResultData = inject(ExamResultDataService);
  private readonly certificateFacade = inject(CertificateEligibilityFacade);
  private readonly auth = inject(AuthService);

  private readonly courses = signal<Course[]>([]);
  private readonly enrollments = signal<Enrollment[]>([]);
  private readonly examResults = signal<ExamResult[]>([]);

  readonly isInstructor = computed(() => this.auth.hasRole(UserRole.Egitmen));
  readonly courseCountLabel = computed(() => (this.isInstructor() ? 'Verdiğim Kurs' : 'Katıldığım Kurs'));
  readonly attendanceLabel = computed(() =>
    this.isInstructor() ? 'Öğrencilerimin Ortalama Katılım Oranı' : 'Ortalama Katılım Oranı',
  );
  readonly successLabel = computed(() =>
    this.isInstructor() ? 'Öğrencilerimin Sınav Başarı Oranı' : 'Sınav Başarı Oranı',
  );

  readonly loading = computed(
    () => this.courses().length === 0 && this.enrollments().length === 0 && !this.certificateFacade.isLoaded(),
  );

  private readonly myCourses = computed<{ courseId: string; courseTitle: string }[]>(() => {
    const titles = new Map(this.courses().map((c) => [c.id, c.title]));

    if (this.isInstructor()) {
      const myId = this.auth.currentInstructorId();
      return this.courses()
        .filter((c) => c.instructorId === myId)
        .map((c) => ({ courseId: c.id, courseTitle: c.title }));
    }

    const myId = this.auth.currentParticipantId();
    const courseIds = new Set(
      this.enrollments()
        .filter(
          (e) =>
            e.participantId === myId &&
            (e.status === EnrollmentStatus.Aktif || e.status === EnrollmentStatus.Tamamlandi),
        )
        .map((e) => e.courseId),
    );

    return Array.from(courseIds).map((courseId) => ({
      courseId,
      courseTitle: titles.get(courseId) ?? courseId,
    }));
  });

  readonly totalCourseCount = computed(() => this.myCourses().length);

  /** Bir kursa aktif/tamamlanmış kayıtlı tüm katılımcıların ortalama katılım oranı. */
  private courseAverageAttendanceRate(courseId: string): number {
    const participantIds = this.enrollments()
      .filter(
        (e) =>
          e.courseId === courseId &&
          (e.status === EnrollmentStatus.Aktif || e.status === EnrollmentStatus.Tamamlandi),
      )
      .map((e) => e.participantId);

    if (participantIds.length === 0) {
      return 0;
    }

    const rates = participantIds.map((pid) => this.certificateFacade.getAttendanceRate(pid, courseId));
    return Math.round(rates.reduce((sum, r) => sum + r, 0) / rates.length);
  }

  readonly attendanceRows = computed<CourseAttendanceRow[]>(() => {
    const myId = this.auth.currentParticipantId();
    const isInstructor = this.isInstructor();

    return this.myCourses()
      .map((c) => ({
        ...c,
        attendanceRate: isInstructor
          ? this.courseAverageAttendanceRate(c.courseId)
          : this.certificateFacade.getAttendanceRate(myId, c.courseId),
      }))
      .sort((a, b) => b.attendanceRate - a.attendanceRate);
  });

  readonly averageAttendanceRate = computed(() => {
    const rows = this.attendanceRows();
    if (rows.length === 0) {
      return 0;
    }
    return Math.round(rows.reduce((sum, r) => sum + r.attendanceRate, 0) / rows.length);
  });

  /** En güncel deneme bazında (katılımcı+sınav başına tek kayıt) sınav sonuçları — kapsam role göre daraltılır. */
  private readonly latestExamResults = computed<ExamResult[]>(() => {
    const isInstructor = this.isInstructor();
    const myCourseIds = new Set(this.myCourses().map((c) => c.courseId));
    const myParticipantId = this.auth.currentParticipantId();

    const scoped = this.examResults().filter((r) =>
      isInstructor ? myCourseIds.has(r.courseId) : r.participantId === myParticipantId,
    );

    const latestByKey = new Map<string, ExamResult>();
    scoped.forEach((r) => {
      const key = `${r.participantId}::${r.examId}`;
      const existing = latestByKey.get(key);
      if (!existing || new Date(r.completedAt) > new Date(existing.completedAt)) {
        latestByKey.set(key, r);
      }
    });
    return Array.from(latestByKey.values());
  });

  readonly examTotal = computed(() => this.latestExamResults().length);
  readonly examPassedCount = computed(() => this.latestExamResults().filter((r) => r.passed).length);
  readonly examSuccessRate = computed(() =>
    this.examTotal() === 0 ? 0 : Math.round((this.examPassedCount() / this.examTotal()) * 100),
  );

  readonly successDonutOffset = computed(
    () => DONUT_CIRCUMFERENCE - (this.examSuccessRate() / 100) * DONUT_CIRCUMFERENCE,
  );
  readonly attendanceDonutOffset = computed(
    () => DONUT_CIRCUMFERENCE - (this.averageAttendanceRate() / 100) * DONUT_CIRCUMFERENCE,
  );
  readonly donutCircumference = DONUT_CIRCUMFERENCE;

  ngOnInit(): void {
    this.courseData.getAll().subscribe((courses) => this.courses.set(courses));
    this.enrollmentData.getAll().subscribe((enrollments) => this.enrollments.set(enrollments));
    this.examResultData.getAll().subscribe((results) => this.examResults.set(results));
    this.certificateFacade.load();
  }
}
