import { Routes } from '@angular/router';
import { adminGuard, authGuard, authorityGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./design/pages/main.page').then((m) => m.HomePage),
    data: { header: { active: 'home', overlay: true } },
    title: 'أثر · كل بلاغ ممكن يرجع طفل لأهله'
  },
  {
    path: 'about',
    loadComponent: () => import('./design/pages/about.page').then((m) => m.AboutPage),
    data: { header: { active: 'about', overlay: true } },
    title: 'من نحن · أثر'
  },
  {
    path: 'how-we-work',
    loadComponent: () => import('./design/pages/how-it-works.page').then((m) => m.HowItWorksPage),
    data: { header: { active: 'how' } },
    title: 'كيف نعمل · أثر'
  },
  {
    path: 'missing',
    loadComponent: () => import('./design/pages/missing-list.page').then((m) => m.MissingListPage),
    data: { header: { active: 'missing' } },
    title: 'الأطفال المفقودون · أثر'
  },
  {
    path: 'missing/:id',
    loadComponent: () => import('./design/pages/child-detail.page').then((m) => m.ChildDetailPage),
    data: { header: { active: 'missing' } },
    title: 'تفاصيل البلاغ · أثر'
  },
  {
    path: 'report',
    loadComponent: () => import('./design/pages/report.page').then((m) => m.ReportPage),
    data: { header: { active: 'report' } },
    title: 'أبلغ الآن · أثر'
  },
  {
    path: 'track',
    loadComponent: () => import('./features/track/track').then((m) => m.Track),
    data: { header: { active: 'none' } },
    title: 'متابعة بلاغ · أثر'
  },
  {
    path: 'contact',
    loadComponent: () => import('./design/pages/contact.page').then((m) => m.ContactPage),
    data: { header: { active: 'contact' } },
    title: 'تواصل معنا · أثر'
  },
  {
    path: 'login',
    loadComponent: () => import('./design/pages/sign-in.page').then((m) => m.SignInPage),
    data: { header: { active: 'none' } },
    canActivate: [guestGuard],
    title: 'تسجيل الدخول · أثر'
  },
  {
    path: 'my-reports',
    loadComponent: () => import('./design/pages/my-reports.page').then((m) => m.MyReportsPage),
    data: { header: { active: 'none' } },
    title: 'بلاغاتي · أثر'
  },
  {
    path: 'privacy',
    loadComponent: () => import('./design/pages/privacy.page').then((m) => m.PrivacyPage),
    data: { header: { active: 'none' } },
    title: 'سياسة الخصوصية · أثر'
  },
  {
    path: 'terms',
    loadComponent: () => import('./design/pages/terms.page').then((m) => m.TermsPage),
    data: { header: { active: 'none' } },
    title: 'شروط الاستخدام · أثر'
  },
  {
    path: 'authority',
    data: { header: { active: 'none' } },
    loadComponent: () => import('./features/authority/authority-queue').then((m) => m.AuthorityQueue),
    canActivate: [authorityGuard],
    title: 'بلاغات الجهة المختصة · أثر'
  },
  {
    path: 'authority/insights',
    loadComponent: () =>
      import('./features/authority/authority-insights').then((m) => m.AuthorityInsightsPage),
    data: { header: { active: 'none' } },
    canActivate: [authorityGuard],
    title: 'لوحة المؤشرات · أثر'
  },
  {
    path: 'authority/accounts',
    loadComponent: () =>
      import('./features/authority/authority-accounts').then((m) => m.AuthorityAccountsPage),
    data: { header: { active: 'none' } },
    canActivate: [adminGuard],
    title: 'إدارة الحسابات · أثر'
  },
  {
    path: 'authority/:id',
    data: { header: { active: 'none' } },
    loadComponent: () => import('./features/authority/authority-case').then((m) => m.AuthorityCase),
    canActivate: [authorityGuard],
    title: 'مراجعة بلاغ · أثر'
  },
  { path: '**', redirectTo: '' }
];
