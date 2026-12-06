import { Injectable, inject } from '@angular/core';
import type { SignUpInput } from '@realtime-chat/shared';
import { Amplify } from 'aws-amplify';
import {
  autoSignIn,
  confirmSignUp,
  fetchAuthSession,
  getCurrentUser,
  resendSignUpCode,
  signIn,
  signOut,
  signUp,
} from 'aws-amplify/auth';
import { RUNTIME_CONFIG } from '../config/runtime-config';
import {
  AuthGateway,
  type AuthUser,
  type ConfirmSignUpResult,
  type SignInResult,
} from './auth-gateway';

@Injectable()
export class CognitoAuthGateway extends AuthGateway {
  constructor() {
    super();
    const config = inject(RUNTIME_CONFIG);
    Amplify.configure({
      Auth: {
        Cognito: {
          userPoolId: config.userPoolId,
          userPoolClientId: config.userPoolClientId,
          loginWith: { username: true, email: true },
        },
      },
    });
  }

  async currentUser(): Promise<AuthUser | null> {
    try {
      const { userId, username } = await getCurrentUser();
      return { userId, username };
    } catch {
      return null;
    }
  }

  async signUp({ username, email, password }: SignUpInput): Promise<void> {
    await signUp({
      username,
      password,
      options: { userAttributes: { email }, autoSignIn: true },
    });
  }

  async confirmSignUp(username: string, code: string): Promise<ConfirmSignUpResult> {
    const { nextStep } = await confirmSignUp({ username, confirmationCode: code });
    if (nextStep.signUpStep !== 'COMPLETE_AUTO_SIGN_IN') {
      return 'sign-in-required';
    }
    try {
      const { isSignedIn } = await autoSignIn();
      return isSignedIn ? 'signed-in' : 'sign-in-required';
    } catch {
      // Auto sign-in only works in the tab that signed up: fall back to a regular sign-in.
      return 'sign-in-required';
    }
  }

  async resendSignUpCode(username: string): Promise<void> {
    await resendSignUpCode({ username });
  }

  async signIn(identifier: string, password: string): Promise<SignInResult> {
    const { isSignedIn, nextStep } = await signIn({ username: identifier, password });
    if (isSignedIn) {
      return 'signed-in';
    }
    if (nextStep.signInStep === 'CONFIRM_SIGN_UP') {
      return 'confirmation-required';
    }
    throw new Error(`Unsupported sign-in step: ${nextStep.signInStep}`);
  }

  async signOut(): Promise<void> {
    await signOut();
  }

  async accessToken(): Promise<string | null> {
    try {
      const { tokens } = await fetchAuthSession();
      return tokens?.accessToken.toString() ?? null;
    } catch {
      return null;
    }
  }
}
