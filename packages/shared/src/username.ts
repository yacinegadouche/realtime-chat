import * as z from 'zod/mini';

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;
const USERNAME_PATTERN = /^[a-z0-9_.]+$/i;

export const usernameSchema = z
  .string()
  .check(
    z.trim(),
    z.minLength(USERNAME_MIN_LENGTH, `Use at least ${String(USERNAME_MIN_LENGTH)} characters.`),
    z.maxLength(USERNAME_MAX_LENGTH, `Use at most ${String(USERNAME_MAX_LENGTH)} characters.`),
    z.regex(USERNAME_PATTERN, 'Only letters, digits, underscores and dots are allowed.'),
  );

export type Username = z.infer<typeof usernameSchema>;
