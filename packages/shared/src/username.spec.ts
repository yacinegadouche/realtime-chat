import { usernameSchema } from './username';

describe('usernameSchema', () => {
  it.each(['sarah', 'karim_b', 'lea.martin', 'Thomas99'])('accepts %s', (value) => {
    expect(usernameSchema.safeParse(value).success).toBe(true);
  });

  it.each(['ab', 'a'.repeat(31), 'sarah chen', 'karim!'])('rejects %s', (value) => {
    expect(usernameSchema.safeParse(value).success).toBe(false);
  });

  it('trims surrounding whitespace', () => {
    expect(usernameSchema.parse('  sarah  ')).toBe('sarah');
  });
});
