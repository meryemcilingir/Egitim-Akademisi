import { BaseEntity } from '../../../core/models';
import { CourseStatus } from '../../../core/models/enums';

export interface CourseFaq {
  question: string;
  answer: string;
}

/**
 * Kurs kataloğundaki ana varlık.
 * İş kuralı: status = Yayinda iken title, description, instructorId, passingScore
 * alanları boş bırakılamaz (bkz. CourseValidator).
 * learningOutcomes/requiredTools/faqs opsiyoneldir — publish kuralına dahil değildir,
 * eski (bu alanlar eklenmeden önce oluşturulmuş) kayıtlarda da bulunmayabilir.
 */
export interface Course extends BaseEntity {
  title: string;
  description: string;
  category: string;
  /** Ana kategorinin altındaki alt kategori (mega-menu filtresi için). Opsiyonel. */
  subCategory?: string;
  instructorId: string;
  status: CourseStatus;
  startDate: string;
  endDate: string;
  capacity: number;
  passingScore: number;
  minAttendanceRate: number;
  tags: string[];
  /** Katılımcının bu kurs sonunda kazanacağı yetkinlikler. */
  learningOutcomes?: string[];
  /** Katılımcının kursa katılmadan önce hazır bulundurması gereken araç/gereçler. */
  requiredTools?: string[];
  faqs?: CourseFaq[];
}

export type CourseFormValue = Omit<Course, 'id' | 'createdAt' | 'updatedAt'>;