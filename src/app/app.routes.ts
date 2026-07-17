import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { LayoutComponent } from './shared/components/layout/layout.component';

/**
 * /giris sidebar'sız, herkese açık bir ekran. Geri kalan her şey
 * LayoutComponent (sidebar) içine sarılı ve authGuard ile korunuyor —
 * giriş yapılmadan hiçbir sayfaya erişilemez.
 */
export const routes: Routes = [
  {
    path: 'giris',
    loadComponent: () =>
      import('./features/auth/pages/login-page.component').then((m) => m.LoginPageComponent),
    title: 'Giriş',
  },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadChildren: () =>
          import('./features/academy/academy.routes').then((m) => m.ACADEMY_ROUTES),
      },
    ],
  },
  { path: '**', redirectTo: 'giris' },
];