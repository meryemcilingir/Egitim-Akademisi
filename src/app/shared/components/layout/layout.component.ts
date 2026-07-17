import { Component, ElementRef, HostListener, ViewChild, computed, inject, signal } from '@angular/core';
import { Location } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';
import { ToastComponent } from '../toast/toast.component';
import { ConfirmDialogComponent } from '../confirm-dialog/confirm-dialog.component';
import { NotificationBellComponent } from '../notification-bell/notification-bell.component';
import { AuthService } from '../../../core/services/auth.service';
import { PendingApprovalsCountService } from '../../../features/academy/services/pending-approvals-count.service';
import { UserRole } from '../../../core/models/enums';

interface NavItem {
  label: string;
  path: string;
  roles?: UserRole[];
  /** Bu path için sidebar'da gösterilecek sayı rozetini üretir (örn. bekleyen onay sayısı). */
  badgeCount?: () => number;
}

const STAFF_ROLES = [UserRole.EgitimYoneticisi, UserRole.Egitmen];

/** Servis instance'ına ihtiyaç duyan (rozet sayısı) nav item'lar için, sabit dizi yerine fonksiyon. */
function buildNavItems(pendingApprovalsCount: () => number): NavItem[] {
  return [
    { label: 'Genel Bakış', path: '/dashboard' },
    { label: 'Kurslar', path: '/kurslar' },
    { label: 'Katılımcılar', path: '/katilimcilar', roles: [UserRole.EgitimYoneticisi] },
    { label: 'Eğitmenler', path: '/egitmenler', roles: [UserRole.EgitimYoneticisi] },
    {
      label: 'Bekleyen Onaylar',
      path: '/bekleyen-onaylar',
      roles: [UserRole.EgitimYoneticisi],
      badgeCount: pendingApprovalsCount,
    },
    { label: 'Sınavlar', path: '/sinavlar' },
    { label: 'Sonuçlar', path: '/sonuclar', roles: STAFF_ROLES },
    { label: 'Sertifikalar', path: '/sertifikalar', roles: STAFF_ROLES },
    { label: 'Sertifikalarım', path: '/sertifikalarim', roles: [UserRole.Katilimci] },
    { label: 'İstatistiklerim', path: '/istatistiklerim', roles: [UserRole.Katilimci, UserRole.Egitmen] },
    { label: 'Audit Log', path: '/audit-log', roles: [UserRole.EgitimYoneticisi] },
  ];
}

const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.EgitimYoneticisi]: 'Eğitim Yöneticisi',
  [UserRole.Egitmen]: 'Eğitmen',
  [UserRole.Katilimci]: 'Katılımcı',
};

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    ToastComponent,
    ConfirmDialogComponent,
    NotificationBellComponent,
  ],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.scss',
})
export class LayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly pendingApprovalsCount = inject(PendingApprovalsCountService);

  private readonly allNavItems = buildNavItems(() => this.pendingApprovalsCount.count());

  @ViewChild('accountMenuRef') accountMenuRef?: ElementRef<HTMLElement>;

  readonly ROLE_LABELS = ROLE_LABELS;
  readonly currentRole = this.auth.currentRole;
  readonly currentDisplayName = this.auth.currentDisplayName;

  readonly sidebarCollapsed = signal(true);
  readonly accountMenuOpen = signal(false);

  /**
   * Uygulama içi geri/ileri gezinme geçmişi. Tarayıcının kendi geri/ileri
   * tuşlarına güvenmek yerine (kullanıcı bunları site içinde bulamıyordu),
   * topbar'da kendi butonlarımızı sağlıyoruz — ama alttan hâlâ gerçek
   * tarayıcı history API'sini (Location.back/forward) kullanıyoruz, böylece
   * tarayıcının kendi geri/ileri tuşlarıyla da senkron kalır.
   */
  private readonly historyStack: string[] = [];
  private historyIndex = -1;
  private isPopState = false;

  readonly canGoBack = signal(false);
  readonly canGoForward = signal(false);

  constructor() {
    if (this.auth.hasRole(UserRole.EgitimYoneticisi)) {
      this.pendingApprovalsCount.refresh();
    }

    this.location.subscribe(() => {
      this.isPopState = true;
    });

    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => {
      const url = e.urlAfterRedirects;

      if (this.isPopState) {
        const backIndex = this.historyIndex - 1;
        const forwardIndex = this.historyIndex + 1;
        if (backIndex >= 0 && this.historyStack[backIndex] === url) {
          this.historyIndex = backIndex;
        } else if (forwardIndex < this.historyStack.length && this.historyStack[forwardIndex] === url) {
          this.historyIndex = forwardIndex;
        } else {
          this.historyStack.splice(this.historyIndex + 1);
          this.historyStack.push(url);
          this.historyIndex++;
        }
        this.isPopState = false;
      } else {
        this.historyStack.splice(this.historyIndex + 1);
        this.historyStack.push(url);
        this.historyIndex++;
      }

      this.canGoBack.set(this.historyIndex > 0);
      this.canGoForward.set(this.historyIndex < this.historyStack.length - 1);
    });
  }

  goBack(): void {
    if (this.canGoBack()) {
      this.location.back();
    }
  }

  goForward(): void {
    if (this.canGoForward()) {
      this.location.forward();
    }
  }

  readonly initials = computed(() => {
    const name = this.currentDisplayName() || this.ROLE_LABELS[this.currentRole()];
    return name.charAt(0).toUpperCase();
  });

  readonly navItems = computed<NavItem[]>(() => {
    const role = this.currentRole();
    return this.allNavItems.filter((item) => !item.roles || item.roles.includes(role));
  });

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.accountMenuOpen()) {
      return;
    }
    if (this.accountMenuRef && !this.accountMenuRef.nativeElement.contains(event.target as Node)) {
      this.accountMenuOpen.set(false);
    }
  }

  toggleAccountMenu(): void {
    this.accountMenuOpen.update((open) => !open);
  }

  toggleSidebar(): void {
    this.sidebarCollapsed.update((collapsed) => !collapsed);
  }

  closeSidebar(): void {
    this.sidebarCollapsed.set(true);
  }

  /** Mobilde bir menü linkine tıklayınca sidebar'ı kapatır; masaüstünde davranış değişmez. */
  onNavLinkClick(): void {
    // $breakpoint-mobile (styles/_tokens.scss) ile aynı değer olmalı.
    if (window.matchMedia('(max-width: 640px)').matches) {
      this.closeSidebar();
    }
  }

  switchAccount(): void {
    this.auth.logout();
    this.router.navigate(['/giris']);
  }
}