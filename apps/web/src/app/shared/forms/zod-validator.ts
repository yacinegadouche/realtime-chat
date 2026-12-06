import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

interface Schema {
  safeParse(value: unknown): { success: boolean; error?: { issues: { message: string }[] } };
}

/** Adapts a Zod schema to an Angular validator. The first issue becomes the error message. */
export function zodValidator(schema: Schema): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const result = schema.safeParse(control.value);
    return result.success ? null : { schema: result.error?.issues[0]?.message ?? 'Invalid value.' };
  };
}

/** The message to show for a control, once the user has left the field or submitted the form. */
export function errorMessage(control: AbstractControl): string | null {
  if (!control.touched || !control.errors) {
    return null;
  }
  const message: unknown = control.errors['schema'];
  return typeof message === 'string' ? message : null;
}
