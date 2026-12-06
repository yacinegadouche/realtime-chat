import type { SignUpInput } from '@realtime-chat/shared';
import {
  AuthGateway,
  type AuthUser,
  type ConfirmSignUpResult,
  type SignInResult,
} from '../auth-gateway';

/** In-memory stand-in for the identity provider, for tests. */
export class FakeAuthGateway extends AuthGateway {
  user: AuthUser | null = null;
  error: Error | null = null;
  signInResult: SignInResult = 'signed-in';
  confirmResult: ConfirmSignUpResult = 'signed-in';
  token: string | null = 'test-token';
  readonly calls: string[] = [];

  currentUser(): Promise<AuthUser | null> {
    return Promise.resolve(this.user);
  }

  signUp(input: SignUpInput): Promise<void> {
    return this.respond(`signUp:${input.username}`, undefined);
  }

  confirmSignUp(username: string, code: string): Promise<ConfirmSignUpResult> {
    if (!this.error && this.confirmResult === 'signed-in') {
      this.user = { userId: 'user-1', username };
    }
    return this.respond(`confirmSignUp:${username}:${code}`, this.confirmResult);
  }

  resendSignUpCode(username: string): Promise<void> {
    return this.respond(`resendSignUpCode:${username}`, undefined);
  }

  signIn(identifier: string, password: string): Promise<SignInResult> {
    if (!this.error && this.signInResult === 'signed-in') {
      this.user = { userId: 'user-1', username: identifier };
    }
    return this.respond(`signIn:${identifier}:${password}`, this.signInResult);
  }

  signOut(): Promise<void> {
    this.user = null;
    return this.respond('signOut', undefined);
  }

  accessToken(): Promise<string | null> {
    return Promise.resolve(this.user ? this.token : null);
  }

  private respond<T>(call: string, value: T): Promise<T> {
    this.calls.push(call);
    return this.error ? Promise.reject(this.error) : Promise.resolve(value);
  }
}
