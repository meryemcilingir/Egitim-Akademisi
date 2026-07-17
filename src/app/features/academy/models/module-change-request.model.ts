import { BaseEntity } from '../../../core/models';
import { ModuleChangeRequestStatus, ModuleChangeType } from '../../../core/models/enums';
import { CourseModuleFormValue } from './course-module.model';

/**
 * İş kuralı: Eğitmen bir modülde oluşturma/düzenleme/silme yapmak istediğinde,
 * değişiklik doğrudan uygulanmaz — burada "Beklemede" durumunda bir talep olarak
 * kaydedilir. Sadece Eğitim Yöneticisi onaylayınca gerçek CourseModule kaydına
 * yansır (bkz. ModuleChangeRequestDataService.approve()).
 */
export interface ModuleChangeRequest extends BaseEntity {
  courseId: string;
  /** Oluşturma talebinde henüz bir modül yok, bu yüzden null. */
  moduleId: string | null;
  changeType: ModuleChangeType;
  /** Silme talebinde uygulanacak yeni veri olmadığı için null. */
  proposedData: CourseModuleFormValue | null;
  /** Güncelleme/silme talebinde, onay ekranında "önce/sonra" gösterebilmek için modülün talep anındaki hali. */
  previousData?: CourseModuleFormValue;
  requestedByInstructorId: string;
  status: ModuleChangeRequestStatus;
  reviewNote?: string;
  reviewedAt?: string;
}
