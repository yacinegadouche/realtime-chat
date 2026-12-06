import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { emailSchema, passwordSchema, signUpSchema, usernameSchema } from '@realtime-chat/shared';
import { authErrorMessage } from '../../../core/auth/auth-errors';
import { AuthStore } from '../../../core/auth/auth-store';
import { errorMessage, zodValidator } from '../../../shared/forms/zod-validator';
import { Button } from '../../../shared/ui/button/button';
import { FormField } from '../../../shared/ui/form-field/form-field';
import { Input } from '../../../shared/ui/input/input';
import { PasswordToggle } from '../../../shared/ui/password-toggle/password-toggle';

@Component({
  selector: 'app-sign-up-page',
  imports: [Button, FormField, Input, PasswordToggle, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="flex flex-col gap-5" [formGroup]="form" (ngSubmit)="submit()" novalidate>
      <div class="flex flex-col gap-1.5 text-center">
        <h1 class="text-2xl font-bold tracking-tight">Create your account</h1>
        <p class="text-fg-muted">Start chatting in less than a minute.</p>
      </div>

      <app-form-field
        label="Username"
        inputId="username"
        hint="3 to 30 letters, digits, dots or underscores."
        [error]="error('username')"
      >
        <input
          appInput
          id="username"
          formControlName="username"
          autocomplete="username"
          autocapitalize="none"
          spellcheck="false"
          [attr.aria-invalid]="error('username') ? true : null"
          [attr.aria-describedby]="error('username') ? 'username-error' : 'username-hint'"
        />
      </app-form-field>

      <app-form-field label="Email" inputId="email" [error]="error('email')">
        <input
          appInput
          id="email"
          type="email"
          formControlName="email"
          autocomplete="email"
          [attr.aria-invalid]="error('email') ? true : null"
          [attr.aria-describedby]="error('email') ? 'email-error' : null"
        />
      </app-form-field>

      <app-form-field
        label="Password"
        inputId="password"
        hint="At least 10 characters, with a lowercase letter and a number."
        [error]="error('password')"
      >
        <div class="relative">
          <input
            appInput
            id="password"
            formControlName="password"
            class="pr-12"
            autocomplete="new-password"
            [type]="showPassword() ? 'text' : 'password'"
            [attr.aria-invalid]="error('password') ? true : null"
            [attr.aria-describedby]="error('password') ? 'password-error' : 'password-hint'"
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
        {{ pending() ? 'Creating your account…' : 'Create account' }}
      </button>

      <p class="text-center text-sm text-fg-muted">
        Already have an account?
        <a routerLink="/sign-in" class="font-semibold text-accent hover:underline">Sign in</a>
      </p>
    </form>
  `,
})
export class SignUpPage {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly form = inject(NonNullableFormBuilder).group({
    username: ['', zodValidator(usernameSchema)],
    email: ['', zodValidator(emailSchema)],
    password: ['', zodValidator(passwordSchema)],
  });
  protected readonly showPassword = signal(false);
  protected readonly pending = signal(false);
  protected readonly serverError = signal<string | null>(null);

  protected error(field: keyof typeof this.form.controls): string | null {
    return errorMessage(this.form.controls[field]);
  }

  protected async submit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.pending()) {
      return;
    }
    this.pending.set(true);
    this.serverError.set(null);
    const input = signUpSchema.parse(this.form.getRawValue());
    try {
      await this.auth.signUp(input);
      await this.router.navigate(['/sign-up/confirm'], {
        queryParams: { username: input.username },
      });
    } catch (error) {
      this.serverError.set(authErrorMessage(error));
    } finally {
      this.pending.set(false);
    }
  }
}
