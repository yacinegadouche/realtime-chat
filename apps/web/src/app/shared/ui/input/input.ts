import { Directive } from '@angular/core';

/** Styles a native text input. 16px text keeps iOS Safari from zooming in on focus. */
@Directive({
  selector: 'input[appInput]',
  host: {
    class:
      'h-12 w-full rounded-xl border border-field-line bg-canvas px-4 text-base text-fg ' +
      'transition-colors placeholder:text-fg-muted focus:border-accent ' +
      'aria-invalid:border-danger',
  },
})
export class Input {}
