import { BaseEntity } from '../../../core/models';

/** Bir modül içindeki tekil ders içeriği (video, doküman, canlı oturum vb.). */
export interface Lesson extends BaseEntity {
  moduleId: string;
  title: string;
  contentType: 'VIDEO' | 'DOKUMAN' | 'CANLI_OTURUM';
  contentUrl: string;
  order: number;
  durationMinutes: number;
}

export type LessonFormValue = Omit<Lesson, 'id' | 'createdAt' | 'updatedAt'>;