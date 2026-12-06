import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import * as z from 'zod/mini';
import { authErrorMessage } from '../../../core/auth/auth-errors';
import { AuthStore } from '../../../core/auth/auth-store';
import { errorMessage, zodValidator } from '../../../shared/forms/zod-validator';
import { Button } from '../../../shared/ui/button/button';
import { FormField } from '../../../shared/ui/form-field/form-field';
import { Input } from '../../../shared/ui/input/input';
import { PasswordToggle } from '../../../shared/ui/password-toggle/password-toggle';

// Sign-in only checks that both fields are filled: the password policy applies when choosing a password.
const identifierSchema = z
  .string()
  .check(z.trim(), z.minLength(1, 'Enter your username or email.'));
const passwordSchema = z.string().check(z.minLength(1, 'Enter your password.'));

@Component({
  selector: 'app-sign-in-page',
  imports: [Button, FormField, Input, PasswordToggle, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="flex flex-col gap-5" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="flex flex-col gap-1.5 text-center">
        <h1 class="text-2xl font-bold tracking-tight">Welcome back</h1>
        <p class="text-fg-muted">Sign in to continue the conversation.</p>
      </div>

      @if (confirmed()) {
        <p class="rounded-xl bg-selected px-4 py-3 text-sm text-fg" role="status">
          Your email is verified. Sign in to continue.
        </p>
      }

      <app-form-field label="Username or email" inputId="identifier" [error]="identifierError()">
        <input
          appInput
          id="identifier"
          formControlName="identifier"
          autocomplete="username"
          autocapitalize="none"
          spellcheck="false"
          [attr.aria-invalid]="identifierError() ? true : null"
          [attr.aria-describedby]="identifierError() ? 'identifier-error' : null"
        />
      </app-form-field>

      <app-form-field label="Password" inputId="password" [error]="passwordError()">
        <div class="relative">
          <input
            appInput
            id="password"
            formControlName="password"
            class="pr-12"
            autocomplete="current-password"
            [type]="showPassword() ? 'text' : 'password'"
            [attr.aria-invalid]="passwordError() ? true : null"
            [attr.aria-describedby]="passwordError() ? 'password-error' : null"
          />
          <app-password-toggle [(visible)]="showPassword" />
        </div>
      </app-form-field>

      @if (serverError()) {
        <p class="rounded-xl bg-field px-4 py-3 text-sm text-danger" role="alert">
          {{ serverError() }}
        </p>
      }

      <button appButton type="submit" class="w-full" [disabled]="pending()">
        {{ pending() ? 'Signing in…' : 'Sign in' }}
      </button>

      <p class="text-center text-sm text-fg-muted">
        New to realtime-chat?
        <a routerLink="/sign-up" class="font-semibold text-accent hover:underline"
          >Create an account</a
        >
      </p>
    </form>
  `,
})
export class SignInPage {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  /** Set by the confirmation page through the ?confirmed=true query parameter. */
  readonly confirmed = input(false, {
    transform: (value: unknown) => value === 'true' || value === true,
  });

  protected readonly form = inject(NonNullableFormBuilder).group({
    identifier: ['', zodValidator(identifierSchema)],
    password: ['', zodValidator(passwordSchema)],
  });
  protected readonly showPassword = signal(false);
  protected readonly pending = signal(false);
  protected readonly serverError = signal<string | null>(null);

  protected identifierError(): string | null {
    return errorMessage(this.form.controls.identifier);
  }

  protected passwordError(): string | null {
    return errorMessage(this.form.controls.password);
  }

  protected async submit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.pending()) {
      return;
    }
    this.pending.set(true);
    this.serverError.set(null);
    const { identifier, password } = this.form.getRawValue();
    try {
      const result = await this.auth.signIn(identifier.trim(), password);
      if (result === 'signed-in') {
        await this.router.navigateByUrl('/');
      } else {
        await this.router.navigate(['/sign-up/confirm'], {
          queryParams: { username: identifier.trim() },
        });
      }
    } catch (error) {
      this.serverError.set(authErrorMessage(error));
    } finally {
      this.pending.set(false);
    }
  }
}
