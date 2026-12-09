import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/api/auth-interceptor';
import { AuthGateway } from './core/auth/auth-gateway';
import { AuthStore } from './core/auth/auth-store';
import { CognitoAuthGateway } from './core/auth/cognito-auth-gateway';
import { InboxStore } from './core/conversations/inbox-store';
import { RUNTIME_CONFIG, type RuntimeConfig } from './core/config/runtime-config';
import { PresenceStore } from './core/realtime/presence-store';
import { ThemeStore } from './core/theme/theme-store';
import { ProfileRegistration } from './core/users/profile-registration';

export function createAppConfig(runtimeConfig: RuntimeConfig): ApplicationConfig {
  return {
    providers: [
      provideBrowserGlobalErrorListeners(),
      provideRouter(routes, withComponentInputBinding()),
      provideHttpClient(withInterceptors([authInterceptor])),
      { provide: RUNTIME_CONFIG, useValue: runtimeConfig },
      { provide: AuthGateway, useClass: CognitoAuthGateway },
      provideAppInitializer(() => {
        inject(ThemeStore);
        inject(AuthStore);
        inject(ProfileRegistration);
        inject(PresenceStore);
        inject(InboxStore);
      }),
    ],
  };
}
