import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { confirmationCodeSchema } from '@realtime-chat/shared';
import { authErrorMessage } from '../../../core/auth/auth-errors';
import { AuthStore } from '../../../core/auth/auth-store';
import { errorMessage, zodValidator } from '../../../shared/forms/zod-validator';
import { Button } from '../../../shared/ui/button/button';
import { FormField } from '../../../shared/ui/form-field/form-field';
import { Input } from '../../../shared/ui/input/input';

@Component({
  selector: 'app-confirm-sign-up-page',
  imports: [Button, FormField, Input, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (username()) {
      <form class="flex flex-col gap-5" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="flex flex-col gap-1.5 text-center">
          <h1 class="text-2xl font-bold tracking-tight">Check your email</h1>
          <p class="text-fg-muted">
            We sent a 6-digit code to the email address of
            <strong class="font-semibold text-fg">{{ username() }}</strong>.
          </p>
        </div>

        <app-form-field label="Verification code" inputId="code" [error]="codeError()">
          <input
            appInput
            id="code"
            formControlName="code"
            class="text-center text-2xl font-semibold tracking-[0.4em]"
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength="6"
            [attr.aria-invalid]="codeError() ? true : null"
            [attr.aria-describedby]="codeError() ? 'code-error' : null"
          />
        </app-form-field>

        @if (serverError()) {
          <p class="rounded-xl bg-field px-4 py-3 text-sm text-danger" role="alert">
            {{ serverError() }}
          </p>
        }
        @if (codeResent()) {
          <p class="rounded-xl bg-selected px-4 py-3 text-sm text-fg" role="status">
            A new code is on its way.
          </p>
        }

        <button appButton type="submit" class="w-full" [disabled]="pending()">
          {{ pending() ? 'Verifying…' : 'Verify email' }}
        </button>

        <button
          appButton
          variant="ghost"
          type="button"
          class="w-full"
          [disabled]="pending()"
          (click)="resendCode()"
        >
          Send a new code
        </button>
      </form>
    } @else {
      <div class="flex flex-col gap-4 text-center">
        <h1 class="text-2xl font-bold tracking-tight">Verification link incomplete</h1>
        <p class="text-fg-muted">Start again from the sign-up page to receive a new code.</p>
        <a appButton routerLink="/sign-up" class="w-full">Back to sign up</a>
      </div>
    }
  `,
})
export class ConfirmSignUpPage {
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  /** Read from the ?username= query parameter. */
  readonly username = input('');

  protected readonly form = inject(NonNullableFormBuilder).group({
    code: ['', zodValidator(confirmationCodeSchema)],
  });
  protected readonly pending = signal(false);
  protected readonly serverError = signal<string | null>(null);
  protected readonly codeResent = signal(false);

  protected codeError(): string | null {
    return errorMessage(this.form.controls.code);
  }

  protected async submit(): Promise<void> {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.pending()) {
      return;
    }
    this.pending.set(true);
    this.serverError.set(null);
    this.codeResent.set(false);
    const code = confirmationCodeSchema.parse(this.form.controls.code.value);
    try {
      const result = await this.auth.confirmSignUp(this.username(), code);
      if (result === 'signed-in') {
        await this.router.navigateByUrl('/');
      } else {
        await this.router.navigate(['/sign-in'], { queryParams: { confirmed: 'true' } });
      }
    } catch (error) {
      this.serverError.set(authErrorMessage(error));
    } finally {
      this.pending.set(false);
    }
  }

  protected async resendCode(): Promise<void> {
    this.serverError.set(null);
    this.codeResent.set(false);
    try {
      await this.auth.resendSignUpCode(this.username());
      this.codeResent.set(true);
    } catch (error) {
      this.serverError.set(authErrorMessage(error));
    }
  }
}
