import { Routes } from '@angular/router';
import { unsavedChangesGuard } from '../../core/guards/unsaved-changes.guard';
import { roleGuard } from '../../core/guards/role.guard';
import { UserRole } from '../../core/models/enums';

const STAFF_ROLES = [UserRole.EgitimYoneticisi, UserRole.Egitmen];
const MANAGER_ROLES = [UserRole.EgitimYoneticisi];

export const ACADEMY_ROUTES: Routes = [
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./pages/dashboard/dashboard-page.component').then((m) => m.DashboardPageComponent),
    title: 'Genel Bakış',
  },
  {
    path: 'kurslar',
    loadComponent: () =>
      import('./pages/courses/course-list-page.component').then(
        (m) => m.CourseListPageComponent,
      ),
    title: 'Kurslar',
  },
  {
    path: 'kurslar/yeni',
    loadComponent: () =>
      import('./pages/courses/course-form-page.component').then(
        (m) => m.CourseFormPageComponent,
      ),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: MANAGER_ROLES },
    title: 'Yeni Kurs',
  },
  {
    path: 'kurslar/:id',
    loadComponent: () =>
      import('./pages/courses/course-detail-page.component').then(
        (m) => m.CourseDetailPageComponent,
      ),
    title: 'Kurs Detayı',
  },
  {
    path: 'kurslar/:id/duzenle',
    loadComponent: () =>
      import('./pages/courses/course-form-page.component').then(
        (m) => m.CourseFormPageComponent,
      ),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: MANAGER_ROLES },
    title: 'Kurs Düzenle',
  },
  {
    path: 'moduller',
    loadComponent: () =>
      import('./pages/modules/module-list-page.component').then(
        (m) => m.ModuleListPageComponent,
      ),
    title: 'Ders/Modüller',
  },
  {
    path: 'moduller/yeni',
    loadComponent: () =>
      import('./pages/modules/module-form-page.component').then(
        (m) => m.ModuleFormPageComponent,
      ),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: STAFF_ROLES },
    title: 'Yeni Modül',
  },

  {
    path: 'moduller/:id/duzenle',
    loadComponent: () =>
      import('./pages/modules/module-form-page.component').then(
        (m) => m.ModuleFormPageComponent,
      ),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: STAFF_ROLES },
    title: 'Modül Düzenle',
  },
  {
    path: 'bekleyen-onaylar',
    loadComponent: () =>
      import('./pages/approvals/pending-approvals-page.component').then(
        (m) => m.PendingApprovalsPageComponent,
      ),
    canActivate: [roleGuard],
    data: { roles: MANAGER_ROLES },
    title: 'Bekleyen Onaylar',
  },
  {
    path: 'moduller/:id/dersler',
    loadComponent: () =>
      import('./pages/modules/lesson-bank-page.component').then(
        (m) => m.LessonBankPageComponent,
      ),
    canActivate: [roleGuard],
    data: { roles: STAFF_ROLES },
    title: 'Dersler',
  },
  {
    path: 'moduller/:id/dersler/yeni',
    loadComponent: () =>
      import('./pages/modules/lesson-form-page.component').then(
        (m) => m.LessonFormPageComponent,
      ),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: STAFF_ROLES },
    title: 'Yeni Ders',
  },
  {
    path: 'moduller/:id/dersler/:lessonId/duzenle',
    loadComponent: () =>
      import('./pages/modules/lesson-form-page.component').then(
        (m) => m.LessonFormPageComponent,
      ),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: STAFF_ROLES },
    title: 'Ders Düzenle',
  },
  {
  path: 'katilimcilar',
  loadComponent: () =>
    import('./pages/participants/participant-list-page.component').then(
      (m) => m.ParticipantListPageComponent,
    ),
  canActivate: [roleGuard],
  data: { roles: STAFF_ROLES },
  title: 'Katılımcılar',
},
  {
    path: 'katilimcilar/yeni',
    loadComponent: () =>
      import('./pages/participants/participant-form-page.component').then(
        (m) => m.ParticipantFormPageComponent,
      ),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: [UserRole.EgitimYoneticisi] },
    title: 'Yeni Katılımcı',
  },
  {
    path: 'katilimcilar/:id/duzenle',
    loadComponent: () =>
      import('./pages/participants/participant-form-page.component').then(
        (m) => m.ParticipantFormPageComponent,
      ),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: [UserRole.EgitimYoneticisi] },
    title: 'Katılımcı Düzenle',
  },
  {
    path: 'katilimcilar/:id',
    loadComponent: () =>
      import('./pages/participants/participant-detail-page.component').then(
        (m) => m.ParticipantDetailPageComponent,
      ),
    canActivate: [roleGuard],
    data: { roles: [UserRole.EgitimYoneticisi] },
    title: 'Katılımcı Detayı',
  },
  {
    path: 'egitmenler',
    loadComponent: () =>
      import('./pages/instructors/instructor-list-page.component').then(
        (m) => m.InstructorListPageComponent,
      ),
    canActivate: [roleGuard],
    data: { roles: MANAGER_ROLES },
    title: 'Eğitmenler',
  },
  {
    path: 'egitmenler/yeni',
    loadComponent: () =>
      import('./pages/instructors/instructor-form-page.component').then(
        (m) => m.InstructorFormPageComponent,
      ),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: MANAGER_ROLES },
    title: 'Yeni Eğitmen',
  },
  {
    path: 'egitmenler/:id/duzenle',
    loadComponent: () =>
      import('./pages/instructors/instructor-form-page.component').then(
        (m) => m.InstructorFormPageComponent,
      ),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: MANAGER_ROLES },
    title: 'Eğitmen Düzenle',
  },
  {
    path: 'egitmenler/:id',
    loadComponent: () =>
      import('./pages/instructors/instructor-detail-page.component').then(
        (m) => m.InstructorDetailPageComponent,
      ),
    canActivate: [roleGuard],
    data: { roles: MANAGER_ROLES },
    title: 'Eğitmen Detayı',
  },
  {
    path: 'sinavlar',
    loadComponent: () =>
      import('./pages/exams/exam-list-page.component').then((m) => m.ExamListPageComponent),
    title: 'Sınavlar',
  },
  {
    path: 'sinavlar/yeni',
    loadComponent: () =>
      import('./pages/exams/exam-form-page.component').then((m) => m.ExamFormPageComponent),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: STAFF_ROLES },
    title: 'Yeni Sınav',
  },
  {
    path: 'sinavlar/:id/duzenle',
    loadComponent: () =>
      import('./pages/exams/exam-form-page.component').then((m) => m.ExamFormPageComponent),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: STAFF_ROLES },
    title: 'Sınav Düzenle',
  },
  {
    path: 'sinavlar/:id/sorular',
    loadComponent: () =>
      import('./pages/exams/question-bank-page.component').then(
        (m) => m.QuestionBankPageComponent,
      ),
    canActivate: [roleGuard],
    data: { roles: STAFF_ROLES },
    title: 'Soru Bankası',
  },
  {
    path: 'sinavlar/:id/sorular/yeni',
    loadComponent: () =>
      import('./pages/exams/question-form-page.component').then(
        (m) => m.QuestionFormPageComponent,
      ),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: STAFF_ROLES },
    title: 'Yeni Soru',
  },
  {
    path: 'sinavlar/:id/sorular/:questionId/duzenle',
    loadComponent: () =>
      import('./pages/exams/question-form-page.component').then(
        (m) => m.QuestionFormPageComponent,
      ),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: STAFF_ROLES },
    title: 'Soru Düzenle',
  },

  {
  path: 'sonuclar',
  loadComponent: () =>
    import('./pages/results/result-list-page.component').then(
      (m) => m.ResultListPageComponent,
    ),
  canActivate: [roleGuard],
  data: { roles: STAFF_ROLES },
  title: 'Sınav Sonuçları',
},
  {
  path: 'sonuclar/:id/duzenle',
  loadComponent: () =>
    import('./pages/results/result-form-page.component').then(
      (m) => m.ResultFormPageComponent,
    ),
  canActivate: [roleGuard],
  canDeactivate: [unsavedChangesGuard],
  data: { roles: STAFF_ROLES },
  title: 'Sonuç Düzenle',
},
  {
    path: 'sonuclar/yeni',
    loadComponent: () =>
      import('./pages/results/result-form-page.component').then(
        (m) => m.ResultFormPageComponent,
      ),
    canActivate: [roleGuard],
    canDeactivate: [unsavedChangesGuard],
    data: { roles: STAFF_ROLES },
    title: 'Yeni Sonuç',
  },
  {
    path: 'sertifikalar',
    loadComponent: () =>
      import('./pages/certificates/certificate-list-page.component').then(
        (m) => m.CertificateListPageComponent,
      ),
    canActivate: [roleGuard],
    data: { roles: STAFF_ROLES },
    title: 'Sertifikalar',
  },
  {
    path: 'sertifikalarim',
    loadComponent: () =>
      import('./pages/certificates/my-certificates-page.component').then(
        (m) => m.MyCertificatesPageComponent,
      ),
    canActivate: [roleGuard],
    data: { roles: [UserRole.Katilimci] },
    title: 'Sertifikalarım',
  },
  {
    path: 'istatistiklerim',
    loadComponent: () =>
      import('./pages/dashboard/my-statistics-page.component').then(
        (m) => m.MyStatisticsPageComponent,
      ),
    canActivate: [roleGuard],
    data: { roles: [UserRole.Katilimci, UserRole.Egitmen] },
    title: 'İstatistiklerim',
  },
  {
    path: 'audit-log',
    loadComponent: () =>
      import('./pages/audit-log/audit-log-page.component').then(
        (m) => m.AuditLogPageComponent,
      ),
    canActivate: [roleGuard],
    data: { roles: [UserRole.EgitimYoneticisi] },
    title: 'Audit Log',
  },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
];