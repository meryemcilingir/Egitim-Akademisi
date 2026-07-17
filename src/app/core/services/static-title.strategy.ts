import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

/**
 * Rota `title` alanları (ör. "Genel Bakış", "Kurslar") sayfa içi başlıklar
 * (breadcrumb, sekme adı vb.) için hâlâ tanımlı kalır, ama tarayıcı sekme
 * başlığı sayfadan sayfaya değişmesin diye burada göz ardı edilir — sekme
 * her zaman sabit "Eğitim Akademisi" gösterir.
 */
@Injectable({ providedIn: 'root' })
export class StaticTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(_snapshot: RouterStateSnapshot): void {
    this.title.setTitle('Eğitim Akademisi');
  }
}
