import { Component, ElementRef, HostListener, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NotificationCenterService } from '../../../core/services/notification-center.service';
import { UserNotification } from '../../../core/models';
import { AuditEntityType } from '../../../core/models/enums';

/**
 * Topbar'daki bildirim zili — NotificationCenterService'in ürettiği
 * kullanıcıya-özel bildirimleri rozet sayısı + açılır panel olarak gösterir.
 */
@Component({
  selector: 'app-notification-bell',
  standalone: true,
  templateUrl: './notification-bell.component.html',
  styleUrl: './notification-bell.component.scss',
})
export class NotificationBellComponent {
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly router = inject(Router);
  private readonly notificationCenter = inject(NotificationCenterService);

  readonly AuditEntityType = AuditEntityType;
  readonly open = signal(false);

  readonly notifications = this.notificationCenter.myNotifications;
  readonly unreadCount = this.notificationCenter.unreadCount;

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.open()) {
      return;
    }
    if (!this.elementRef.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.open.set(false);
  }

  toggle(): void {
    this.open.update((isOpen) => !isOpen);
  }

  select(notification: UserNotification): void {
    this.notificationCenter.markAsRead(notification.id);
    this.open.set(false);
    if (notification.link) {
      this.router.navigateByUrl(notification.link);
    }
  }

  markAllAsRead(event: Event): void {
    event.stopPropagation();
    this.notificationCenter.markAllAsRead();
  }

  formatTime(iso: string): string {
    return new Date(iso).toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
