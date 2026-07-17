import { BaseEntity } from './base.model';
import { AuditActionType, AuditEntityType, UserRole } from './enums';

/**
 * Kritik işlemlerde üretilen audit log kaydı.
 * Enrollment, ExamResult değişikliği ve CertificateEligibility güncellemesi
 * dahil tüm kritik işlemler bu modeli üretir (AuditService.log ileride yazılacak).
 */
export interface AuditLogEntry extends BaseEntity {
  entityType: AuditEntityType;
  entityId: string;
  actionType: AuditActionType;
  performedByRole: UserRole;
  performedByName: string;
  description: string;
  oldValue?: unknown;
  newValue?: unknown;
  occurredAt: string;
}