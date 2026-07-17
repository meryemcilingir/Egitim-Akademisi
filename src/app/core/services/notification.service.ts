import { Injectable, signal } from '@angular/core';

export type NotificationType = 'success' | 'error' | 'info' | 'warning';

export interface Notification {
  id: string;
  type: NotificationType;
  message: string;
}

/**
 * Uygulama genelindeki kullanıcı geri bildirimlerini (toast) yönetir.
 * Component'ler doğrudan alert()/console kullanmaz; hepsi bu servisten geçer.
 * Görsel gösterim (shared/components altında yazılacak ToastComponent)
 * bu servisin signal'ini dinleyerek render edilecek.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly notificationsSignal = signal<Notification[]>([]);
  readonly notifications = this.notificationsSignal.asReadonly();

  private readonly autoDismissMs = 4000;

  success(message: string): void {
    this.push('success', message);
  }

  error(message: string): void {
    this.push('error', message);
  }

  info(message: string): void {
    this.push('info', message);
  }

  warning(message: string): void {
    this.push('warning', message);
  }

  dismiss(id: string): void {
    this.notificationsSignal.update((list) => list.filter((n) => n.id !== id));
  }

  private push(type: NotificationType, message: string): void {
    const notification: Notification = { id: crypto.randomUUID(), type, message };
    this.notificationsSignal.update((list) => [...list, notification]);
    setTimeout(() => this.dismiss(notification.id), this.autoDismissMs);
  }
}