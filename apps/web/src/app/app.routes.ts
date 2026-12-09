import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth-guards';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [authGuard],
    title: 'People · realtime-chat',
    loadComponent: () =>
      import('./features/people/people-page').then((module) => module.PeoplePage),
  },
  {
    path: '',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/auth-layout').then((module) => module.AuthLayout),
    children: [
      {
        path: 'sign-in',
        title: 'Sign in · realtime-chat',
        loadComponent: () =>
          import('./features/auth/sign-in/sign-in-page').then((module) => module.SignInPage),
      },
      {
        path: 'sign-up',
        title: 'Create your account · realtime-chat',
        loadComponent: () =>
          import('./features/auth/sign-up/sign-up-page').then((module) => module.SignUpPage),
      },
      {
        path: 'sign-up/confirm',
        title: 'Verify your email · realtime-chat',
        loadComponent: () =>
          import('./features/auth/confirm-sign-up/confirm-sign-up-page').then(
            (module) => module.ConfirmSignUpPage,
          ),
      },
    ],
  },
  {
    path: 'dm/:userId',
    canActivate: [authGuard],
    title: 'Conversation · realtime-chat',
    loadComponent: () =>
      import('./features/conversation/conversation-page').then((module) => module.ConversationPage),
  },
  { path: '**', redirectTo: '' },
];
