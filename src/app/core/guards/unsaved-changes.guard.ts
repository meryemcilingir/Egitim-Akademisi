import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { ConfirmDialogService } from '../services/confirm-dialog.service';

/**
 * Kaydedilmemiş değişikliği olan her form component'i bu arayüzü uygulamalı.
 * Guard, component'in kendisine değil, sadece bu tek metoda bağımlı —
 * böylece hangi formda kullanılırsa kullanılsın aynı guard işe yarar.
 */
export interface CanComponentDeactivate {
  hasUnsavedChanges(): boolean;
}

/**
 * Kullanıcı, kaydedilmemiş değişikliği olan bir formdan başka bir rotaya
 * geçmeye çalıştığında uygulamanın kendi onay diyaloğuyla durdurur.
 * Generic'tir; hangi form component'inde kullanılırsa kullanılsın çalışır.
 */
export const unsavedChangesGuard: CanDeactivateFn<CanComponentDeactivate> = (component) => {
  if (!component.hasUnsavedChanges()) {
    return true;
  }
  const confirmDialog = inject(ConfirmDialogService);
  return confirmDialog.confirm({
    title: 'Kaydedilmemiş değişiklikler',
    message: 'Kaydedilmemiş değişiklikleriniz var. Yine de çıkmak istiyor musunuz?',
    confirmText: 'Çık',
    cancelText: 'Vazgeç',
    danger: true,
  });
};