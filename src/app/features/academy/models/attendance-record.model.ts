import { BaseEntity } from '../../../core/models';
import { AttendanceStatus } from '../../../core/models/enums';

/** Bir katılımcının bir modül/ders oturumundaki katılım kaydı. */
export interface AttendanceRecord extends BaseEntity {
  courseId: string;
  moduleId: string;
  participantId: string;
  status: AttendanceStatus;
  recordedAt: string;
}