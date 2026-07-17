import { BaseEntity } from '../../../core/models';
import { EnrollmentStatus } from '../../../core/models/enums';

/**
 * Katılımcı-kurs kayıt ilişkisi.
 * İş kuralı: Aynı participantId + courseId için status = Aktif olan ikinci bir
 * kayıt oluşturulamaz. Bu kural burada değil, ileride yazacağımız
 * EnrollmentService içinde (canEnroll fonksiyonu) uygulanacak — model sadece
 * veri şeklini tanımlar, iş kuralını yürütmez.
 */
export interface Enrollment extends BaseEntity {
  courseId: string;
  participantId: string;
  status: EnrollmentStatus;
  enrolledAt: string;
  cancelledAt?: string;
  cancelReason?: string;
}

export type EnrollmentFormValue = Pick<Enrollment, 'courseId' | 'participantId'>;