import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Kullanıcı "giriş" yapmamışsa (hesap seçmemişse), hiçbir sayfaya
 * erişemez, /giris ekranına yönlendirilir. roleGuard'dan farkı: roleGuard
 * "hangi role bu sayfa açık" sorusuna bakar, authGuard ise "giriş yapılmış
 * mı" sorusuna — ikisi birlikte, art arda çalışır.
 */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isLoggedIn()) {
    return true;
  }

  return router.createUrlTree(['/giris']);
};