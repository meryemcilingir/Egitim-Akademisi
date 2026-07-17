import { BaseEntity } from './base.model';
import { AuditEntityType, UserRole } from './enums';

/**
 * Bir kullanıcıya (yönetici/eğitmen/katılımcı) gösterilen bildirim.
 * recipientId boşsa recipientRole'deki HERKESE (örn. tüm yöneticilere)
 * gider; doluysa sadece o katılımcı/eğitmene özeldir.
 */
export interface UserNotification extends BaseEntity {
  recipientRole: UserRole;
  recipientId?: string;
  entityType: AuditEntityType;
  entityId: string;
  title: string;
  message: string;
  read: boolean;
  link?: string;
}
