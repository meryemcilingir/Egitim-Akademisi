import { Injectable, computed, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';
import { AuthService } from './auth.service';
import { UserNotification } from '../models/user-notification.model';
import { UserRole } from '../models/enums';

export type NotifyInput = Omit<UserNotification, 'id' | 'createdAt' | 'updatedAt' | 'read'>;

const STORAGE_KEY = 'user-notifications';

/**
 * Kullanıcıya özel, kalıcı (localStorage) bildirim kutusu — topbar'daki
 * bildirim ziliyle Katılımcı Genel Bakış sayfasındaki "Son Aktiviteler"
 * kartının tek veri kaynağı. AuditService'ten farkı: audit log tüm sistemi
 * kaydeder, bu servis ise "bu bildirim hangi kullanıcıya görünür" sorusuna
 * cevap verir ve okunma durumu tutar.
 */
@Injectable({ providedIn: 'root' })
export class NotificationCenterService {
  private readonly storage = inject(StorageService);
  private readonly auth = inject(AuthService);

  private readonly listSignal = signal<UserNotification[]>(this.readAll());

  readonly myNotifications = computed(() => {
    const role = this.auth.currentRole();
    const recipientId = this.currentRecipientId(role);
    return this.listSignal()
      .filter((n) => n.recipientRole === role && (!n.recipientId || n.recipientId === recipientId))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  });

  readonly unreadCount = computed(() => this.myNotifications().filter((n) => !n.read).length);

  notify(input: NotifyInput): void {
    const now = new Date().toISOString();
    const entity: UserNotification = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
      read: false,
    };
    this.writeAll([entity, ...this.readAll()]);
  }

  markAsRead(id: string): void {
    this.writeAll(
      this.readAll().map((n) => (n.id === id ? { ...n, read: true, updatedAt: new Date().toISOString() } : n)),
    );
  }

  markAllAsRead(): void {
    const mineIds = new Set(this.myNotifications().map((n) => n.id));
    this.writeAll(
      this.readAll().map((n) => (mineIds.has(n.id) ? { ...n, read: true, updatedAt: new Date().toISOString() } : n)),
    );
  }

  private currentRecipientId(role: UserRole): string {
    if (role === UserRole.Katilimci) {
      return this.auth.currentParticipantId();
    }
    if (role === UserRole.Egitmen) {
      return this.auth.currentInstructorId();
    }
    return '';
  }

  private readAll(): UserNotification[] {
    return this.storage.get<UserNotification[]>(STORAGE_KEY) ?? [];
  }

  private writeAll(items: UserNotification[]): void {
    this.storage.set(STORAGE_KEY, items);
    this.listSignal.set(items);
  }
}
