import { Component, inject } from '@angular/core';
import { NotificationService } from '../../../core/services/notification.service';

/**
 * NotificationService'in ürettiği bildirimleri ekranın sağ üst köşesinde
 * gösterir. Uygulamada sadece bir kez, LayoutComponent içinde kullanılır.
 */
@Component({
  selector: 'app-toast',
  standalone: true,
  templateUrl: './toast.component.html',
  styleUrl: './toast.component.scss',
})
export class ToastComponent {
  private readonly notificationService = inject(NotificationService);

  readonly notifications = this.notificationService.notifications;

  dismiss(id: string): void {
    this.notificationService.dismiss(id);
  }
}