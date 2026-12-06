import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'realtime-chat',
    loadComponent: () =>
      import('./features/welcome/welcome-page').then((module) => module.WelcomePage),
  },
  { path: '**', redirectTo: '' },
];
