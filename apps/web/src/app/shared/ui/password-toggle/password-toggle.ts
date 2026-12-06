import { ChangeDetectionStrategy, Component, model } from '@angular/core';

/** Eye button placed inside a password field to show or hide what was typed. */
@Component({
  selector: 'app-password-toggle',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'absolute inset-y-0 right-0 flex' },
  template: `
    <button
      type="button"
      class="grid w-12 place-items-center rounded-r-xl text-fg-muted hover:text-fg"
      [attr.aria-label]="visible() ? 'Hide password' : 'Show password'"
      [attr.aria-pressed]="visible()"
      (click)="visible.set(!visible())"
    >
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
        @if (visible()) {
          <path d="M3 3l18 18" />
        }
      </svg>
    </button>
  `,
})
export class PasswordToggle {
  readonly visible = model(false);
}
