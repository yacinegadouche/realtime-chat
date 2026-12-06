import { FormControl } from '@angular/forms';
import { usernameSchema } from '@realtime-chat/shared';
import { errorMessage, zodValidator } from './zod-validator';

describe('zodValidator', () => {
  it('accepts a value the schema accepts', () => {
    const control = new FormControl('sarah', { validators: zodValidator(usernameSchema) });

    expect(control.valid).toBe(true);
  });

  it('reports the first schema issue', () => {
    const control = new FormControl('a!', { validators: zodValidator(usernameSchema) });

    expect(control.errors).toEqual({ schema: 'Use at least 3 characters.' });
  });
});

describe('errorMessage', () => {
  it('stays silent until the field has been touched', () => {
    const control = new FormControl('a!', { validators: zodValidator(usernameSchema) });

    expect(errorMessage(control)).toBeNull();

    control.markAsTouched();

    expect(errorMessage(control)).toBe('Use at least 3 characters.');
  });
});
