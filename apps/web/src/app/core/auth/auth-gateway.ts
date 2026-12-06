import type { SignUpInput } from '@realtime-chat/shared';

export interface AuthUser {
  userId: string;
  username: string;
}

export type SignInResult = 'signed-in' | 'confirmation-required';
export type ConfirmSignUpResult = 'signed-in' | 'sign-in-required';

/**
 * Boundary between the app and the identity provider. The app depends on this
 * abstraction, never on the Cognito SDK directly, so it can be faked in tests.
 */
export abstract class AuthGateway {
  abstract currentUser(): Promise<AuthUser | null>;
  abstract signUp(input: SignUpInput): Promise<void>;
  abstract confirmSignUp(username: string, code: string): Promise<ConfirmSignUpResult>;
  abstract resendSignUpCode(username: string): Promise<void>;
  abstract signIn(identifier: string, password: string): Promise<SignInResult>;
  abstract signOut(): Promise<void>;
  /** A valid access token for the API, refreshed when needed, or null when signed out. */
  abstract accessToken(): Promise<string | null>;
}
