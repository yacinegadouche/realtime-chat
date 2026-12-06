import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { AuthGateway } from './core/auth/auth-gateway';
import { AuthStore } from './core/auth/auth-store';
import { CognitoAuthGateway } from './core/auth/cognito-auth-gateway';
import { RUNTIME_CONFIG, type RuntimeConfig } from './core/config/runtime-config';
import { ThemeStore } from './core/theme/theme-store';

export function createAppConfig(runtimeConfig: RuntimeConfig): ApplicationConfig {
  return {
    providers: [
      provideBrowserGlobalErrorListeners(),
      provideRouter(routes, withComponentInputBinding()),
      { provide: RUNTIME_CONFIG, useValue: runtimeConfig },
      { provide: AuthGateway, useClass: CognitoAuthGateway },
      provideAppInitializer(() => {
        inject(ThemeStore);
        inject(AuthStore);
      }),
    ],
  };
}
