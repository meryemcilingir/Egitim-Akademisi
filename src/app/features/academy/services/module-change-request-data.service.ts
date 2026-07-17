import { Injectable, inject } from '@angular/core';
import { Observable, switchMap, tap, throwError } from 'rxjs';
import { MockApiService } from '../../../core/services/mock-api.service';
import { StorageService } from '../../../core/services/storage.service';
import { AuditService } from '../../../core/services/audit.service';
import { NotificationCenterService } from '../../../core/services/notification-center.service';
import { ModuleDataService } from './module-data.service';
import { SEED_MODULE_CHANGE_REQUESTS } from '../../../core/services/seed-data';
import { CourseModule, CourseModuleFormValue, ModuleChangeRequest } from '../models';
import {
  AuditActionType,
  AuditEntityType,
  ModuleChangeRequestStatus,
  ModuleChangeType,
  UserRole,
} from '../../../core/models/enums';

const toFormValue = (module: CourseModule): CourseModuleFormValue => ({
  courseId: module.courseId,
  title: module.title,
  description: module.description,
  order: module.order,
  durationMinutes: module.durationMinutes,
  status: module.status,
  lessonDate: module.lessonDate,
});

/**
 * İş kuralı: Eğitmen modül üzerinde oluşturma/düzenleme/silme yapmak istediğinde
 * değişiklik doğrudan uygulanmaz; burada "Beklemede" bir talep olarak birikir.
 * Sadece Eğitim Yöneticisi approve()/reject() ile karar verir — onaylanırsa
 * gerçek CourseModule kaydına (ModuleDataService üzerinden) yansıtılır.
 */
@Injectable({ providedIn: 'root' })
export class ModuleChangeRequestDataService extends MockApiService<ModuleChangeRequest> {
  private readonly moduleData = inject(ModuleDataService);
  private readonly audit = inject(AuditService);
  private readonly notificationCenter = inject(NotificationCenterService);

  constructor(storage: StorageService) {
    super(storage, 'module-change-requests', SEED_MODULE_CHANGE_REQUESTS);
  }

  requestCreate(
    courseId: string,
    data: CourseModuleFormValue,
    instructorId: string,
  ): Observable<ModuleChangeRequest> {
    return this.submitRequest({
      courseId,
      moduleId: null,
      changeType: ModuleChangeType.Olusturma,
      proposedData: data,
      requestedByInstructorId: instructorId,
      status: ModuleChangeRequestStatus.Beklemede,
    });
  }

  requestUpdate(
    module: CourseModule,
    data: CourseModuleFormValue,
    instructorId: string,
  ): Observable<ModuleChangeRequest> {
    return this.submitRequest({
      courseId: module.courseId,
      moduleId: module.id,
      changeType: ModuleChangeType.Guncelleme,
      proposedData: data,
      previousData: toFormValue(module),
      requestedByInstructorId: instructorId,
      status: ModuleChangeRequestStatus.Beklemede,
    });
  }

  requestDelete(module: CourseModule, instructorId: string): Observable<ModuleChangeRequest> {
    return this.submitRequest({
      courseId: module.courseId,
      moduleId: module.id,
      changeType: ModuleChangeType.Silme,
      proposedData: null,
      previousData: toFormValue(module),
      requestedByInstructorId: instructorId,
      status: ModuleChangeRequestStatus.Beklemede,
    });
  }

  /** Talebi onaylar: değişikliği gerçek modül kaydına uygular, ardından talebi "Onaylandı" işaretler. */
  approve(requestId: string): Observable<ModuleChangeRequest> {
    return this.getById(requestId).pipe(
      switchMap((request) => {
        if (!request) {
          return throwError(() => new Error('Talep bulunamadı.'));
        }
        if (request.status !== ModuleChangeRequestStatus.Beklemede) {
          return throwError(() => new Error('Bu talep zaten karara bağlanmış.'));
        }

        const applyChange$: Observable<unknown> =
          request.changeType === ModuleChangeType.Olusturma
            ? this.moduleData.create(request.proposedData!)
            : request.changeType === ModuleChangeType.Guncelleme
              ? this.moduleData.update(request.moduleId!, request.proposedData!)
              : this.moduleData.delete(request.moduleId!);

        return applyChange$.pipe(switchMap(() => this.finalize(request, ModuleChangeRequestStatus.Onaylandi)));
      }),
    );
  }

  /**
   * Eğitmen, henüz karara bağlanmamış (Beklemede) kendi modül değişiklik
   * talebini geri çeker — yöneticinin reddetmesini beklemesine gerek yok.
   */
  withdraw(request: ModuleChangeRequest): Observable<void> {
    if (request.status !== ModuleChangeRequestStatus.Beklemede) {
      return throwError(() => new Error('Sadece onay bekleyen bir talep geri çekilebilir.'));
    }

    return this.delete(request.id).pipe(
      tap(() => {
        this.audit
          .log({
            entityType: AuditEntityType.CourseModule,
            entityId: request.id,
            actionType: AuditActionType.Iptal,
            performedByRole: UserRole.Egitmen,
            performedByName: 'Eğitmen',
            description: `Eğitmen kendi modül değişiklik talebini geri çekti (${request.changeType}).`,
            oldValue: { status: ModuleChangeRequestStatus.Beklemede },
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.EgitimYoneticisi,
          entityType: AuditEntityType.CourseModule,
          entityId: request.id,
          title: 'Modül değişiklik talebi geri çekildi',
          message: 'Bir eğitmen modül değişiklik talebini geri çekti.',
          link: '/bekleyen-onaylar',
        });
      }),
    );
  }

  reject(requestId: string, note: string): Observable<ModuleChangeRequest> {
    return this.getById(requestId).pipe(
      switchMap((request) => {
        if (!request) {
          return throwError(() => new Error('Talep bulunamadı.'));
        }
        if (request.status !== ModuleChangeRequestStatus.Beklemede) {
          return throwError(() => new Error('Bu talep zaten karara bağlanmış.'));
        }
        return this.finalize(request, ModuleChangeRequestStatus.Reddedildi, note);
      }),
    );
  }

  private submitRequest(
    input: Omit<ModuleChangeRequest, 'id' | 'createdAt' | 'updatedAt'>,
  ): Observable<ModuleChangeRequest> {
    return this.create(input).pipe(
      tap((request) => {
        this.audit
          .log({
            entityType: AuditEntityType.CourseModule,
            entityId: request.id,
            actionType: AuditActionType.Olusturma,
            performedByRole: UserRole.Egitmen,
            performedByName: 'Eğitmen',
            description: `Modül değişiklik talebi oluşturuldu (${request.changeType}).`,
            newValue: { status: request.status },
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.EgitimYoneticisi,
          entityType: AuditEntityType.CourseModule,
          entityId: request.id,
          title: 'Onay bekleyen modül değişikliği',
          message: 'Bir eğitmen modül üzerinde değişiklik talep etti.',
          link: '/bekleyen-onaylar',
        });
      }),
    );
  }

  private finalize(
    request: ModuleChangeRequest,
    status: ModuleChangeRequestStatus,
    note?: string,
  ): Observable<ModuleChangeRequest> {
    return this.update(request.id, {
      status,
      reviewNote: note,
      reviewedAt: new Date().toISOString(),
    }).pipe(
      tap((updated) => {
        this.audit
          .log({
            entityType: AuditEntityType.CourseModule,
            entityId: updated.id,
            actionType: AuditActionType.DurumDegisikligi,
            performedByRole: UserRole.EgitimYoneticisi,
            performedByName: 'Eğitim Yöneticisi',
            description:
              status === ModuleChangeRequestStatus.Onaylandi
                ? 'Modül değişiklik talebi onaylandı.'
                : `Modül değişiklik talebi reddedildi.${note ? ' Sebep: ' + note : ''}`,
            oldValue: { status: ModuleChangeRequestStatus.Beklemede },
            newValue: { status },
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.Egitmen,
          recipientId: request.requestedByInstructorId,
          entityType: AuditEntityType.CourseModule,
          entityId: updated.id,
          title:
            status === ModuleChangeRequestStatus.Onaylandi
              ? 'Modül değişikliğiniz onaylandı'
              : 'Modül değişikliğiniz reddedildi',
          message:
            status === ModuleChangeRequestStatus.Onaylandi
              ? 'Talep ettiğiniz modül değişikliği uygulandı.'
              : `Talep ettiğiniz modül değişikliği reddedildi.${note ? ' Sebep: ' + note : ''}`,
          link: '/moduller',
        });
      }),
    );
  }
}
