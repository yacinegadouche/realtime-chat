import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Lays out a label, a projected input, and either an error or a hint.
 * The input should point to them with aria-describedby: `<id>-error` or `<id>-hint`.
 */
@Component({
  selector: 'app-form-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-1.5' },
  template: `
    <label class="text-sm font-medium text-fg" [for]="inputId()">{{ label() }}</label>
    <ng-content />
    @if (error()) {
      <p class="text-sm text-danger" [id]="inputId() + '-error'">{{ error() }}</p>
    } @else if (hint()) {
      <p class="text-sm text-fg-muted" [id]="inputId() + '-hint'">{{ hint() }}</p>
    }
  `,
})
export class FormField {
  readonly label = input.required<string>();
  readonly inputId = input.required<string>();
  readonly error = input<string | null>(null);
  readonly hint = input<string | null>(null);
}
