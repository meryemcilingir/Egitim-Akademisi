import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MockApiService } from './mock-api.service';
import { StorageService } from './storage.service';
import { SEED_AUDIT_LOG } from './seed-data';
import { AuditLogEntry } from '../models';

/** log() metoduna verilecek veri — id/createdAt/updatedAt/occurredAt otomatik atanır. */
export type AuditLogInput = Omit<AuditLogEntry, 'id' | 'createdAt' | 'updatedAt' | 'occurredAt'>;

/**
 * Kritik işlemlerde (kayıt, sonuç değişikliği, sertifika uygunluğu vb.)
 * audit log üretmekten sorumlu tek servis.
 * MockApiService'i miras alır (sayfalama/arama audit-log ekranında lazım),
 * ancak update()/delete() burada kasıtlı olarak kullanılmaz — bir log kaydı
 * oluşturulduktan sonra değiştirilemez veya silinemez (audit log'un doğası gereği).
 */
@Injectable({ providedIn: 'root' })
export class AuditService extends MockApiService<AuditLogEntry> {
  constructor(storage: StorageService) {
    super(storage, 'audit-log', SEED_AUDIT_LOG);
  }

  /** Kritik bir işlemi loglar. occurredAt işlemin gerçekleştiği an olarak otomatik atanır. */
  log(input: AuditLogInput): Observable<AuditLogEntry> {
    return this.create({
      ...input,
      occurredAt: new Date().toISOString(),
    });
  }
}