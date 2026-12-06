import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthStore } from './auth-store';

/** Lets signed-in users through; sends everyone else to the sign-in page. */
export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  await auth.whenRestored();
  return auth.isSignedIn() ? true : router.createUrlTree(['/sign-in']);
};

/** Keeps signed-in users away from the sign-in and sign-up pages. */
export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  await auth.whenRestored();
  return auth.isSignedIn() ? router.createUrlTree(['/']) : true;
};
