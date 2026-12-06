import { Injectable, effect, inject } from '@angular/core';
import { AuthStore } from '../auth/auth-store';
import { UsersApi } from './users-api';

/**
 * Makes sure every signed-in user has a public profile, so other people can find them.
 * Runs once per user and session: on sign-in, after email verification or on a return visit.
 */
@Injectable({ providedIn: 'root' })
export class ProfileRegistration {
  private readonly auth = inject(AuthStore);
  private readonly users = inject(UsersApi);
  private registeredUserId: string | null = null;

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (!user || user.userId === this.registeredUserId) {
        return;
      }
      this.registeredUserId = user.userId;
      this.users.registerProfile().catch((error: unknown) => {
        // Not fatal: the next sign-in tries again.
        this.registeredUserId = null;
        console.error('Could not register the profile', error);
      });
    });
  }
}
