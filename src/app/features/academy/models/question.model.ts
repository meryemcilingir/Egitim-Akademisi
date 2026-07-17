import { BaseEntity } from '../../../core/models';
import { QuestionStatus, QuestionType } from '../../../core/models/enums';

/**
 * Soru bankasındaki tekil soru.
 * İş kuralı: Yayında bir sınava bağlı soru silinemez; yalnızca status = Pasif
 * yapılabilir (QuestionService.delete içinde hard delete engellenecek).
 */
export interface Question extends BaseEntity {
  examId: string;
  type: QuestionType;
  text: string;
  options: QuestionOption[];
  correctOptionId: string;
  points: number;
  status: QuestionStatus;
}

export interface QuestionOption {
  id: string;
  text: string;
}

export type QuestionFormValue = Omit<Question, 'id' | 'createdAt' | 'updatedAt'>;