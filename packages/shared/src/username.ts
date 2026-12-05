import * as z from 'zod/mini';

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;
const USERNAME_PATTERN = /^[a-z0-9_.]+$/i;

export const usernameSchema = z
  .string()
  .check(
    z.trim(),
    z.minLength(USERNAME_MIN_LENGTH),
    z.maxLength(USERNAME_MAX_LENGTH),
    z.regex(USERNAME_PATTERN, 'Only letters, digits, underscores and dots are allowed'),
  );

export type Username = z.infer<typeof usernameSchema>;
