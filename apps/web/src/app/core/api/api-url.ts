import { inject } from '@angular/core';
import { RUNTIME_CONFIG } from '../config/runtime-config';

/** Returns a function that turns an API path such as `users/me` into an absolute URL. */
export function injectApiUrl(): (path: string) => string {
  const { apiUrl } = inject(RUNTIME_CONFIG);
  return (path) => new URL(path, apiUrl).href;
}
