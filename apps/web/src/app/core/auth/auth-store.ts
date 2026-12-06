import { Injectable, computed, inject, signal } from '@angular/core';
import type { SignUpInput } from '@realtime-chat/shared';
import {
  AuthGateway,
  type AuthUser,
  type ConfirmSignUpResult,
  type SignInResult,
} from './auth-gateway';

/** Holds the signed-in user and exposes the authentication actions to the app. */
@Injectable({ providedIn: 'root' })
export class AuthStore {
  private readonly gateway = inject(AuthGateway);
  private readonly currentUser = signal<AuthUser | null>(null);
  private readonly restored = this.refreshUser();

  readonly user = this.currentUser.asReadonly();
  readonly isSignedIn = computed(() => this.currentUser() !== null);

  /** Resolves once the session saved by a previous visit has been restored. */
  whenRestored(): Promise<void> {
    return this.restored;
  }

  async signIn(identifier: string, password: string): Promise<SignInResult> {
    const result = await this.gateway.signIn(identifier, password);
    if (result === 'signed-in') {
      await this.refreshUser();
    }
    return result;
  }

  signUp(input: SignUpInput): Promise<void> {
    return this.gateway.signUp(input);
  }

  async confirmSignUp(username: string, code: string): Promise<ConfirmSignUpResult> {
    const result = await this.gateway.confirmSignUp(username, code);
    if (result === 'signed-in') {
      await this.refreshUser();
    }
    return result;
  }

  resendSignUpCode(username: string): Promise<void> {
    return this.gateway.resendSignUpCode(username);
  }

  async signOut(): Promise<void> {
    await this.gateway.signOut();
    this.currentUser.set(null);
  }

  private async refreshUser(): Promise<void> {
    this.currentUser.set(await this.gateway.currentUser());
  }
}
