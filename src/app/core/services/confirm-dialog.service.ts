import { Injectable, signal } from '@angular/core';

export interface ConfirmDialogOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  /** Silme gibi geri alınamaz eylemler için onay butonunu kırmızı (tehlike) yapar. */
  danger?: boolean;
  /** Belirtilirse diyalog, prompt() yerine geçen opsiyonel bir metin alanı da gösterir. */
  inputLabel?: string;
  inputPlaceholder?: string;
  /** Sadece bilgilendirme (alert) amaçlı diyaloglarda "Vazgeç" butonunu gizler. */
  hideCancel?: boolean;
}

export interface ConfirmDialogResult {
  confirmed: boolean;
  /** inputLabel verilmediyse veya kullanıcı vazgeçtiyse boş string. */
  value: string;
}

interface ActiveConfirmDialog extends ConfirmDialogOptions {
  resolve: (result: ConfirmDialogResult) => void;
}

/**
 * Native `confirm()`/`prompt()` yerine kullanılan, uygulamanın kendi tasarım
 * diliyle uyumlu onay diyaloğu. Diyalog kartı `ConfirmDialogComponent`
 * tarafından (layout içinde, tek instance) render edilir; bu servis sadece
 * "hangi diyalog açık, sonucu kime döneceğim" durumunu tutar.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  private readonly activeDialog = signal<ActiveConfirmDialog | null>(null);
  readonly active = this.activeDialog.asReadonly();

  /** Onay + opsiyonel metin girişi. Kullanıcı ne seçerse seçsin promise resolve olur. */
  open(options: ConfirmDialogOptions): Promise<ConfirmDialogResult> {
    return new Promise((resolve) => {
      this.activeDialog.set({ ...options, resolve });
    });
  }

  /** Sadece evet/hayır gereken, prompt() ihtiyacı olmayan çağrılar için kısayol. */
  confirm(options: ConfirmDialogOptions): Promise<boolean> {
    return this.open(options).then((result) => result.confirmed);
  }

  /** Tek butonlu bilgilendirme kartı — bir eylemin neden yapılamadığını açıklamak için. */
  alert(options: Omit<ConfirmDialogOptions, 'hideCancel' | 'danger'> & { okText?: string }): Promise<void> {
    return this.open({
      ...options,
      confirmText: options.okText ?? 'Anladım',
      hideCancel: true,
    }).then(() => undefined);
  }

  respond(confirmed: boolean, value: string): void {
    const dialog = this.activeDialog();
    if (!dialog) {
      return;
    }
    this.activeDialog.set(null);
    dialog.resolve({ confirmed, value });
  }
}
