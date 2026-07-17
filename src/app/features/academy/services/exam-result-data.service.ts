import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { MockApiService } from '../../../core/services/mock-api.service';
import { StorageService } from '../../../core/services/storage.service';
import { AuditService } from '../../../core/services/audit.service';
import { NotificationCenterService } from '../../../core/services/notification-center.service';
import { SEED_EXAM_RESULTS } from '../../../core/services/seed-data';
import { ExamResult } from '../models';
import { AuditActionType, AuditEntityType, UserRole } from '../../../core/models/enums';

@Injectable({ providedIn: 'root' })
export class ExamResultDataService extends MockApiService<ExamResult> {
  private readonly audit = inject(AuditService);
  private readonly notificationCenter = inject(NotificationCenterService);

  constructor(storage: StorageService) {
    super(storage, 'exam-results', SEED_EXAM_RESULTS);
  }

  recordResult(input: Omit<ExamResult, 'id' | 'createdAt' | 'updatedAt'>): Observable<ExamResult> {
    return this.create(input).pipe(
      tap((result) => {
        this.audit
          .log({
            entityType: AuditEntityType.ExamResult,
            entityId: result.id,
            actionType: AuditActionType.Olusturma,
            performedByRole: UserRole.Egitmen,
            performedByName: 'Sistem Kullanıcısı',
            description: `Sınav sonucu girildi (Net: ${result.netScore}, ${result.passed ? 'Geçti' : 'Kaldı'}).`,
            newValue: { netScore: result.netScore, passed: result.passed },
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.EgitimYoneticisi,
          entityType: AuditEntityType.ExamResult,
          entityId: result.id,
          title: 'Sınav sonucu girildi',
          message: `Bir sınav sonucu girildi (Net: ${result.netScore}, ${result.passed ? 'Geçti' : 'Kaldı'}).`,
          link: '/sonuclar',
        });
        this.notificationCenter.notify({
          recipientRole: UserRole.Katilimci,
          recipientId: result.participantId,
          entityType: AuditEntityType.ExamResult,
          entityId: result.id,
          title: 'Sınav sonucunuz girildi',
          message: `Sınav sonucunuz belli oldu: ${result.netScore} net puan, ${result.passed ? 'Geçtiniz' : 'Kaldınız'}.`,
          link: '/sinavlar',
        });
      }),
    );
  }

  /** Mevcut bir sınav sonucunu düzenler ve audit log üretir (dokümanın 7. kritik kuralı: "sonuç değişikliği"). */
  editResult(
    id: string,
    changes: Partial<Omit<ExamResult, 'id' | 'createdAt'>>,
  ): Observable<ExamResult> {
    return this.update(id, changes).pipe(
      tap((result) => {
        this.audit
          .log({
            entityType: AuditEntityType.ExamResult,
            entityId: result.id,
            actionType: AuditActionType.Guncelleme,
            performedByRole: UserRole.Egitmen,
            performedByName: 'Sistem Kullanıcısı',
            description: `Sınav sonucu güncellendi (yeni net: ${result.netScore}, ${result.passed ? 'Geçti' : 'Kaldı'}).`,
            newValue: { netScore: result.netScore, passed: result.passed },
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.EgitimYoneticisi,
          entityType: AuditEntityType.ExamResult,
          entityId: result.id,
          title: 'Sınav sonucu güncellendi',
          message: `Bir sınav sonucu güncellendi (yeni net: ${result.netScore}, ${result.passed ? 'Geçti' : 'Kaldı'}).`,
          link: '/sonuclar',
        });
        this.notificationCenter.notify({
          recipientRole: UserRole.Katilimci,
          recipientId: result.participantId,
          entityType: AuditEntityType.ExamResult,
          entityId: result.id,
          title: 'Sınav sonucunuz güncellendi',
          message: `Sınav sonucunuz güncellendi: ${result.netScore} net puan, ${result.passed ? 'Geçtiniz' : 'Kaldınız'}.`,
          link: '/sinavlar',
        });
      }),
    );
  }

  /** Bir sınav sonucunu siler ve audit log üretir. */
  removeResult(id: string): Observable<void> {
    return this.delete(id).pipe(
      tap(() => {
        this.audit
          .log({
            entityType: AuditEntityType.ExamResult,
            entityId: id,
            actionType: AuditActionType.Iptal,
            performedByRole: UserRole.Egitmen,
            performedByName: 'Sistem Kullanıcısı',
            description: `Sınav sonucu silindi (id: ${id}).`,
          })
          .subscribe();

        this.notificationCenter.notify({
          recipientRole: UserRole.EgitimYoneticisi,
          entityType: AuditEntityType.ExamResult,
          entityId: id,
          title: 'Sınav sonucu silindi',
          message: `Bir sınav sonucu silindi.`,
          link: '/sonuclar',
        });
      }),
    );
  }
}