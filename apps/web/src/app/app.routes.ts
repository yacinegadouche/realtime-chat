import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth-guards';

export const routes: Routes = [
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./features/shell/shell-page').then((module) => module.ShellPage),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Messages · realtime-chat',
        loadComponent: () =>
          import('./features/shell/no-conversation').then((module) => module.NoConversation),
      },
      {
        path: 'people',
        title: 'New message · realtime-chat',
        loadComponent: () =>
          import('./features/people/people-page').then((module) => module.PeoplePage),
      },
      {
        path: 'dm/:userId',
        title: 'Conversation · realtime-chat',
        loadComponent: () =>
          import('./features/conversation/conversation-page').then(
            (module) => module.ConversationPage,
          ),
      },
    ],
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
  { path: '**', redirectTo: '' },
];
