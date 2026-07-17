import { Injectable, inject } from '@angular/core';
import { Observable, of, switchMap, tap } from 'rxjs';
import { MockApiService } from '../../../core/services/mock-api.service';
import { StorageService } from '../../../core/services/storage.service';
import { AuditService } from '../../../core/services/audit.service';
import { NotificationCenterService } from '../../../core/services/notification-center.service';
import { CourseDataService } from './course-data.service';
import { SEED_EXAMS } from '../../../core/services/seed-data';
import { Exam } from '../models';
import { AuditActionType, AuditEntityType, ExamStatus, UserRole } from '../../../core/models/enums';

@Injectable({ providedIn: 'root' })
export class ExamDataService extends MockApiService<Exam> {
  private readonly audit = inject(AuditService);
  private readonly notificationCenter = inject(NotificationCenterService);
  private readonly courseData = inject(CourseDataService);

  constructor(storage: StorageService) {
    super(storage, 'exams', SEED_EXAMS);
  }

  /**
   * İş kuralı: Eğitmenin oluşturduğu bir sınav Taslak durumunda kalır; sadece
   * Eğitim Yöneticisi bu metodla Yayında durumuna geçirebilir (bkz.
   * ExamFormPageComponent — eğitmen için durum alanı devre dışı bırakılır).
   */
  publish(exam: Exam): Observable<Exam> {
    return this.update(exam.id, { status: ExamStatus.Yayinda }).pipe(
      tap((updated) => {
        this.audit
          .log({
            entityType: AuditEntityType.Exam,
            entityId: updated.id,
            actionType: AuditActionType.DurumDegisikligi,
            performedByRole: UserRole.EgitimYoneticisi,
            performedByName: 'Eğitim Yöneticisi',
            description: `"${updated.title}" sınavı yayınlandı.`,
            oldValue: { status: ExamStatus.Taslak },
            newValue: { status: ExamStatus.Yayinda },
          })
          .subscribe();
      }),
      switchMap((updated) =>
        this.courseData.getById(updated.courseId).pipe(
          tap((course) => {
            if (course) {
              this.notificationCenter.notify({
                recipientRole: UserRole.Egitmen,
                recipientId: course.instructorId,
                entityType: AuditEntityType.Exam,
                entityId: updated.id,
                title: 'Sınavınız yayınlandı',
                message: `"${updated.title}" sınavı Eğitim Yöneticisi tarafından yayınlandı.`,
                link: '/sinavlar',
              });
            }
          }),
          switchMap(() => of(updated)),
        ),
      ),
    );
  }
}
