import { confirmationCodeSchema, emailSchema, passwordSchema, signUpSchema } from './auth';

describe('emailSchema', () => {
  it('normalizes the address', () => {
    expect(emailSchema.parse('  Sarah.Chen@Example.com ')).toBe('sarah.chen@example.com');
  });

  it.each(['sarah', 'sarah@', '@example.com', 'sarah chen@example.com'])('rejects %s', (value) => {
    expect(emailSchema.safeParse(value).success).toBe(false);
  });
});

describe('passwordSchema', () => {
  it('accepts a long password with a lowercase letter and a number', () => {
    expect(passwordSchema.safeParse('correct horse 42').success).toBe(true);
  });

  it.each([
    ['short1', 'Use at least 10 characters.'],
    ['NOLOWERCASE123', 'Include a lowercase letter.'],
    ['no numbers here', 'Include a number.'],
  ])('rejects %s', (value, message) => {
    const result = passwordSchema.safeParse(value);

    expect(result.error?.issues.map((issue) => issue.message)).toContain(message);
  });
});

describe('confirmationCodeSchema', () => {
  it('accepts six digits', () => {
    expect(confirmationCodeSchema.parse(' 123456 ')).toBe('123456');
  });

  it.each(['12345', '1234567', '12a456'])('rejects %s', (value) => {
    expect(confirmationCodeSchema.safeParse(value).success).toBe(false);
  });
});

describe('signUpSchema', () => {
  it('validates every field', () => {
    const result = signUpSchema.safeParse({ username: 'x', email: 'nope', password: 'short' });

    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(
      expect.arrayContaining(['username', 'email', 'password']),
    );
  });
});
