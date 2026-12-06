import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { AuthGateway } from '../auth/auth-gateway';
import { RUNTIME_CONFIG } from '../config/runtime-config';

/**
 * Adds the Cognito access token to requests sent to our API, and only to those:
 * the token must never leak to another origin.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const { apiUrl } = inject(RUNTIME_CONFIG);
  if (!request.url.startsWith(apiUrl)) {
    return next(request);
  }
  return from(inject(AuthGateway).accessToken()).pipe(
    switchMap((token) =>
      next(token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request),
    ),
  );
};
