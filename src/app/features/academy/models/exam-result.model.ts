import { BaseEntity } from '../../../core/models';

/**
 * Bir katılımcının bir sınavdaki sonucu.
 * correctCount/wrongCount/netScore/passed alanları otomatik hesaplanır,
 * elle girilmez (ExamResultCalculator ileride yazılacak).
 */
export interface ExamResult extends BaseEntity {
  examId: string;
  courseId: string;
  participantId: string;
  answers: ExamAnswer[];
  correctCount: number;
  wrongCount: number;
  netScore: number;
  passed: boolean;
  completedAt: string;
}

export interface ExamAnswer {
  questionId: string;
  selectedOptionId: string;
}