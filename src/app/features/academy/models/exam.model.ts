import { BaseEntity } from '../../../core/models';
import { ExamStatus } from '../../../core/models/enums';

/** Bir kursa bağlı sınav. Geçme notu kurstan miras alınır (Course.passingScore). */
export interface Exam extends BaseEntity {
  courseId: string;
  title: string;
  status: ExamStatus;
  durationMinutes: number;
  /** Sınavın yapılacağı/yapıldığı tarih (ISO 8601) — "yaklaşan aktiviteler" bunu kullanır. */
  examDate: string;
  questionIds: string[];
}

export type ExamFormValue = Omit<Exam, 'id' | 'createdAt' | 'updatedAt'>;