import { BaseEntity } from '../../../core/models';
import { CertificateStatus } from '../../../core/models/enums';

/**
 * Bir katılımcının bir kurs için sertifika uygunluğu.
 * İş kuralı: status = Uygun olması için attendanceRate >= course.minAttendanceRate
 * VE examPassed = true olmalı — bu hesap component'te değil, computed signal
 * ile ilgili facade'da yapılacak (dokümanın kabul kriteri: "computed signal
 * veya selector kullanılmalı").
 */
export interface CertificateEligibility extends BaseEntity {
  courseId: string;
  participantId: string;
  attendanceRate: number;
  examPassed: boolean;
  status: CertificateStatus;
  issuedAt?: string;
}