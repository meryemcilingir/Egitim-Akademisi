import { Directive, effect, inject, Input, TemplateRef, ViewContainerRef } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { UserRole } from '../../core/models/enums';

/**
 * Yapısal directive: içine aldığı HTML bloğunu, sadece aktif kullanıcının
 * rolü verilen listede varsa render eder.
 *
 * Kullanım: <button *appHasRole="[UserRole.EgitimYoneticisi, UserRole.Egitmen]">
 *             Kursu Sil
 *           </button>
 *
 * Route guard (roleGuard) sayfaya GİRİŞİ engeller; bu directive ise aynı
 * sayfa içindeki, role göre görünmemesi gereken TEK TEK elemanları
 * (butonlar, tab'lar, formlar) gizler — ikisi birbirini tamamlar.
 */
@Directive({
  selector: '[appHasRole]',
  standalone: true,
})
export class HasRoleDirective {
  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly auth = inject(AuthService);

  private allowedRoles: UserRole[] = [];
  private hasView = false;

  @Input() set appHasRole(roles: UserRole[]) {
    this.allowedRoles = roles;
  }

  constructor() {
    effect(() => {
      const currentRole = this.auth.currentRole();
      const isAllowed = this.allowedRoles.includes(currentRole);

      if (isAllowed && !this.hasView) {
        this.viewContainer.createEmbeddedView(this.templateRef);
        this.hasView = true;
      } else if (!isAllowed && this.hasView) {
        this.viewContainer.clear();
        this.hasView = false;
      }
    });
  }
}