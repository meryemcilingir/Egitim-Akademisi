import { Injectable, inject } from '@angular/core';
import { Observable, switchMap, tap } from 'rxjs';
import { MockApiService } from '../../../core/services/mock-api.service';
import { StorageService } from '../../../core/services/storage.service';
import { AuditService } from '../../../core/services/audit.service';
import { NotificationCenterService } from '../../../core/services/notification-center.service';
import { SEED_CERTIFICATE_ELIGIBILITY } from '../../../core/services/seed-data';
import { CertificateEligibility } from '../models';
import { AuditActionType, AuditEntityType, CertificateStatus, UserRole } from '../../../core/models/enums';

@Injectable({ providedIn: 'root' })
export class CertificateEligibilityDataService extends MockApiService<CertificateEligibility> {
  private readonly audit = inject(AuditService);
  private readonly notificationCenter = inject(NotificationCenterService);

  constructor(storage: StorageService) {
    super(storage, 'certificate-eligibility', SEED_CERTIFICATE_ELIGIBILITY);
  }

  /**
   * Uygunluğu gerçek bir sertifikaya dönüştürür (status: Üretildi).
   * Aynı katılımcı+kurs için zaten bir kayıt varsa onu günceller, yoksa
   * yeni kayıt oluşturur. Dokümanın 7. kritik kuralı gereği
   * ("sertifika uygunluğu audit log üretir") audit log üretir.
   */
  issue(
    courseId: string,
    participantId: string,
    attendanceRate: number,
    examPassed: boolean,
  ): Observable<CertificateEligibility> {
    return this.getAll().pipe(
      switchMap((all) => {
        const existing = all.find(
          (c) => c.courseId === courseId && c.participantId === participantId,
        );

        const request$ = existing
          ? this.update(existing.id, {
              attendanceRate,
              examPassed,
              status: CertificateStatus.Uretildi,
              issuedAt: new Date().toISOString(),
            })
          : this.create({
              courseId,
              participantId,
              attendanceRate,
              examPassed,
              status: CertificateStatus.Uretildi,
              issuedAt: new Date().toISOString(),
            });

        return request$;
      }),
      tap((certificate) => {
        this.audit
          .log({
            entityType: AuditEntityType.CertificateEligibility,
            entityId: certificate.id,
            actionType: AuditActionType.DurumDegisikligi,
            performedByRole: UserRole.EgitimYoneticisi,
            performedByName: 'Sistem Kullanıcısı',
            description: `Sertifika üretildi (kurs: ${courseId}, katılımcı: ${participantId}).`,
            oldValue: { status: CertificateStatus.Uygun },
            newValue: { status: CertificateStatus.Uretildi },
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.EgitimYoneticisi,
          entityType: AuditEntityType.CertificateEligibility,
          entityId: certificate.id,
          title: 'Sertifika üretildi',
          message: `Bir sertifika üretildi (kurs: ${courseId}).`,
          link: '/sertifikalar',
        });
        this.notificationCenter.notify({
          recipientRole: UserRole.Katilimci,
          recipientId: participantId,
          entityType: AuditEntityType.CertificateEligibility,
          entityId: certificate.id,
          title: 'Sertifikanız üretildi',
          message: `Tebrikler! Kurs sertifikanız üretildi.`,
          link: '/sertifikalar',
        });
      }),
    );
  }
}