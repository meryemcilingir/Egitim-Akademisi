import { Injectable, computed, inject, signal } from '@angular/core';
import { CourseDataService } from './course-data.service';
import { ExamResultDataService } from './exam-result-data.service';
import { AttendanceRecordDataService } from './attendance-record-data.service';
import { CertificateEligibilityDataService } from './certificate-eligibility-data.service';
import { ModuleDataService } from './module-data.service';
import { AttendanceStatus, CertificateStatus } from '../../../core/models/enums';
import { Course, ExamResult, AttendanceRecord, CertificateEligibility, CourseModule } from '../models';

export interface CertificateEligibilityView {
  courseId: string;
  participantId: string;
  attendanceRate: number;
  examPassed: boolean;
  status: CertificateStatus;
  /** Sertifika üretildiyse veriliş tarihi (ISO 8601); henüz üretilmediyse yok. */
  issuedAt?: string;
}

/**
 * Sertifika uygunluğunu, üç veri kaynağını (kurs kuralı, katılım kayıtları,
 * sınav sonuçları) birleştirerek OTOMATİK hesaplayan facade. Ayrıca
 * gerçekten ÜRETİLMİŞ sertifikaları (CertificateEligibilityDataService'ten)
 * okuyup, hesaplanan "Uygun" durumunun üzerine "Üretildi" yazar — bir
 * sertifika bir kez üretildiyse, yeniden hesaplansa bile "Uygun"a geri
 * dönmemeli.
 */
@Injectable({ providedIn: 'root' })
export class CertificateEligibilityFacade {
  private readonly courseData = inject(CourseDataService);
  private readonly examResultData = inject(ExamResultDataService);
  private readonly attendanceData = inject(AttendanceRecordDataService);
  private readonly issuedCertificateData = inject(CertificateEligibilityDataService);
  private readonly moduleData = inject(ModuleDataService);

  private readonly courses = signal<Course[]>([]);
  private readonly examResults = signal<ExamResult[]>([]);
  private readonly attendanceRecords = signal<AttendanceRecord[]>([]);
  private readonly issuedCertificates = signal<CertificateEligibility[]>([]);
  private readonly modules = signal<CourseModule[]>([]);
  private readonly loaded = signal(false);

  readonly isLoaded = this.loaded.asReadonly();

  readonly eligibilityList = computed<CertificateEligibilityView[]>(() => {
    const courses = this.courses();
    const results = this.examResults();
    const attendance = this.attendanceRecords();
    const issued = this.issuedCertificates();

    const pairKeys = new Set<string>();
    results.forEach((r) => pairKeys.add(`${r.participantId}::${r.courseId}`));
    attendance.forEach((a) => pairKeys.add(`${a.participantId}::${a.courseId}`));
    issued.forEach((c) => pairKeys.add(`${c.participantId}::${c.courseId}`));

    return Array.from(pairKeys).map((key) => {
      const [participantId, courseId] = key.split('::');
      const course = courses.find((c) => c.id === courseId);

      const attendanceRate = this.calculateAttendanceRate(attendance, participantId, courseId);
      /**
 * Bir katılımcının bir kurstaki SON (en güncel) sınav denemesi sayılır —
 * önceki başarısız denemeler artık geçerli değil, en son deneme neyse
 * sertifika hakkı ona göre belirlenir.
 */
const courseResults = results
  .filter((r) => r.participantId === participantId && r.courseId === courseId)
  .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
const examPassed = courseResults.length > 0 ? courseResults[0].passed : false;

      const computedStatus = this.determineStatus(
        attendanceRate,
        examPassed,
        course?.minAttendanceRate ?? 100,
      );

      const issuedCertificate = issued.find(
        (c) =>
          c.participantId === participantId &&
          c.courseId === courseId &&
          c.status === CertificateStatus.Uretildi,
      );

      return {
        courseId,
        participantId,
        attendanceRate,
        examPassed,
        status: issuedCertificate ? CertificateStatus.Uretildi : computedStatus,
        issuedAt: issuedCertificate?.issuedAt,
      };
    });
  });

  load(): void {
    this.courseData.getAll().subscribe((courses) => this.courses.set(courses));
    this.examResultData.getAll().subscribe((results) => this.examResults.set(results));
    this.issuedCertificateData.getAll().subscribe((issued) => this.issuedCertificates.set(issued));
    this.moduleData.getAll().subscribe((modules) => this.modules.set(modules));
    this.attendanceData.getAll().subscribe((records) => {
      this.attendanceRecords.set(records);
      this.loaded.set(true);
    });
  }

  /** Bir sertifikayı gerçekten üretir. certificate-list-page'teki "Sertifika Oluştur" butonu bunu çağırır. */
  issueCertificate(courseId: string, participantId: string, attendanceRate: number, examPassed: boolean) {
    return this.issuedCertificateData.issue(courseId, participantId, attendanceRate, examPassed);
  }

  /** Bir katılımcının bir kurstaki devamsızlık/katılım oranını (%) döner — dashboard'daki kurs ilerlemesi bunu kullanır. */
  getAttendanceRate(participantId: string, courseId: string): number {
    return this.calculateAttendanceRate(this.attendanceRecords(), participantId, courseId);
  }

  /**
   * Payda: kursun TÜM modül sayısıdır (tarihine/durumuna bakılmaz) — bir
   * kaydı hiç olmayan modül de "Katılmadı" sayılır, tek bir "Katıldı" kaydı
   * olması diğer modüllerin görmezden gelinmesine yol açmaz. Gelecek tarihli
   * bir modül için zaten katılım sekmesi girişe izin vermiyor (bkz.
   * CourseDetailPageComponent.isModuleUpcoming) — o modül işaretlenene kadar
   * burada da "katılmadı" gibi payda + boş pay olarak sayılır.
   */
  private calculateAttendanceRate(
    records: AttendanceRecord[],
    participantId: string,
    courseId: string,
  ): number {
    const courseModules = this.modules().filter((m) => m.courseId === courseId);
    if (courseModules.length === 0) {
      return 0;
    }

    const attendedModuleIds = new Set(
      records
        .filter((r) => r.participantId === participantId && r.courseId === courseId && r.status === AttendanceStatus.Katildi)
        .map((r) => r.moduleId),
    );
    const attended = courseModules.filter((m) => attendedModuleIds.has(m.id)).length;
    return Math.round((attended / courseModules.length) * 100);
  }

  private determineStatus(
    attendanceRate: number,
    examPassed: boolean,
    minAttendanceRate: number,
  ): CertificateStatus {
    if (attendanceRate >= minAttendanceRate && examPassed) {
      return CertificateStatus.Uygun;
    }
    return CertificateStatus.UygunDegil;
  }
}