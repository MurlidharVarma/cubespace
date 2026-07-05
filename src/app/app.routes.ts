import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'CubeSpace — Learn to solve the Rubik’s Cube',
    loadComponent: () => import('./features/home/home-page').then((m) => m.HomePage),
  },
  {
    path: 'learn',
    title: 'Learn — CubeSpace',
    loadComponent: () => import('./features/learn/learn-page').then((m) => m.LearnPage),
  },
  {
    path: 'learn/notation',
    title: 'Cube notation — CubeSpace',
    loadComponent: () => import('./features/learn/notation-page').then((m) => m.NotationPage),
  },
  {
    path: 'learn/beginner/:stepId',
    title: 'Beginner method — CubeSpace',
    loadComponent: () => import('./features/learn/lesson-page').then((m) => m.LessonPage),
  },
  {
    path: 'algorithms',
    title: 'Algorithms — CubeSpace',
    loadComponent: () =>
      import('./features/algorithms/library-page').then((m) => m.LibraryPage),
  },
  {
    path: 'algorithms/:group',
    title: 'Algorithms — CubeSpace',
    loadComponent: () => import('./features/algorithms/group-page').then((m) => m.GroupPage),
  },
  {
    path: 'algorithms/:group/:caseId',
    title: 'Algorithm case — CubeSpace',
    loadComponent: () =>
      import('./features/algorithms/case-detail-page').then((m) => m.CaseDetailPage),
  },
  {
    path: 'solve',
    title: 'Solve your cube — CubeSpace',
    loadComponent: () => import('./features/solve/solve-setup-page').then((m) => m.SolveSetupPage),
  },
  {
    path: 'solve/walkthrough',
    title: 'Solve walkthrough — CubeSpace',
    loadComponent: () =>
      import('./features/solve/walkthrough-page').then((m) => m.WalkthroughPage),
  },
  {
    path: 'ar',
    title: 'AR solve assistant — CubeSpace',
    loadComponent: () => import('./features/ar/ar-page').then((m) => m.ArPage),
  },
  {
    path: 'settings',
    title: 'Settings — CubeSpace',
    loadComponent: () => import('./features/settings/settings-page').then((m) => m.SettingsPage),
  },
  {
    path: '**',
    title: 'Page not found — CubeSpace',
    loadComponent: () => import('./shared/not-found/not-found-page').then((m) => m.NotFoundPage),
  },
];
