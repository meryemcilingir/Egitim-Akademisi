import { BaseEntity } from '../../../core/models';
import { ModuleStatus } from '../../../core/models/enums';

/** Bir kursa bağlı ders/modül. */
export interface CourseModule extends BaseEntity {
  courseId: string;
  title: string;
  description: string;
  order: number;
  durationMinutes: number;
  status: ModuleStatus;
  /** Dersin işleneceği tarih (ISO 8601) — katılım bu tarih geçtikten sonra zorunlu hale gelir. */
  lessonDate: string;
}

export type CourseModuleFormValue = Omit<CourseModule, 'id' | 'createdAt' | 'updatedAt'>;