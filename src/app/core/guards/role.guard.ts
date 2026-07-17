import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';
import { UserRole } from '../models/enums';

/**
 * Route'un data.roles alanında listelenen rollerden biri, o an aktif
 * kullanıcının rolüyle eşleşmiyorsa erişimi engeller ve dashboard'a
 * yönlendirir. Route tanımında data kullanılması, hangi ekranın hangi
 * role açık olduğunu TEK bir yerde (route tablosu) görünür kılar —
 * component'lerin içine dağılmış izin kontrolleri yerine.
 */
export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const notification = inject(NotificationService);

  const allowedRoles = route.data['roles'] as UserRole[] | undefined;
  if (!allowedRoles || allowedRoles.length === 0) {
    return true;
  }

  if (auth.hasRole(...allowedRoles)) {
    return true;
  }

  notification.error('Bu sayfaya erişim yetkiniz yok.');
  return router.createUrlTree(['/dashboard']);
};