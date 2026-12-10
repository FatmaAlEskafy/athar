import { Routes } from '@angular/router';
import { adminGuard, authGuard, authorityGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
    title: 'أثر · كل بلاغ ممكن يرجع طفل لأهله'
  },
  {
    path: 'about',
    loadComponent: () => import('./features/about/about').then((m) => m.About),
    title: 'من نحن · أثر'
  },
  {
    path: 'how-we-work',
    loadComponent: () => import('./features/how/how-it-works').then((m) => m.HowItWorks),
    title: 'كيف نعمل · أثر'
  },
  {
    path: 'missing',
    loadComponent: () => import('./features/missing/missing-list').then((m) => m.MissingList),
    title: 'الأطفال المفقودون · أثر'
  },
  {
    path: 'missing/:id',
    loadComponent: () => import('./features/child/child-detail').then((m) => m.ChildDetail),
    title: 'تفاصيل البلاغ · أثر'
  },
  {
    path: 'report',
    loadComponent: () => import('./features/report/report-form').then((m) => m.ReportForm),
    title: 'أبلغ الآن · أثر'
  },
  {
    path: 'track',
    loadComponent: () => import('./features/track/track').then((m) => m.Track),
    title: 'متابعة بلاغ · أثر'
  },
  {
    path: 'contact',
    loadComponent: () => import('./features/contact/contact').then((m) => m.Contact),
    title: 'تواصل معنا · أثر'
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login').then((m) => m.Login),
    canActivate: [guestGuard],
    title: 'تسجيل الدخول · أثر'
  },
  {
    path: 'authority',
    loadComponent: () => import('./features/authority/authority-queue').then((m) => m.AuthorityQueue),
    canActivate: [authorityGuard],
    title: 'بلاغات الجهة المختصة · أثر'
  },
  {
    path: 'authority/insights',
    loadComponent: () =>
      import('./features/authority/authority-insights').then((m) => m.AuthorityInsightsPage),
    canActivate: [authorityGuard],
    title: 'لوحة المؤشرات · أثر'
  },
  {
    path: 'authority/accounts',
    loadComponent: () =>
      import('./features/authority/authority-accounts').then((m) => m.AuthorityAccountsPage),
    canActivate: [adminGuard],
    title: 'إدارة الحسابات · أثر'
  },
  {
    path: 'authority/:id',
    loadComponent: () => import('./features/authority/authority-case').then((m) => m.AuthorityCase),
    canActivate: [authorityGuard],
    title: 'مراجعة بلاغ · أثر'
  },
  { path: '**', redirectTo: '' }
];
