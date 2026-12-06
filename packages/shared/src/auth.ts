import * as z from 'zod/mini';
import { usernameSchema } from './username';

/** Mirrors the Cognito password policy defined in infra/app/auth.tf. */
export const PASSWORD_MIN_LENGTH = 10;

export const emailSchema = z
  .string()
  .check(z.trim(), z.toLowerCase(), z.email('Enter a valid email address.'));

export const passwordSchema = z
  .string()
  .check(
    z.minLength(PASSWORD_MIN_LENGTH, `Use at least ${String(PASSWORD_MIN_LENGTH)} characters.`),
    z.regex(/[a-z]/, 'Include a lowercase letter.'),
    z.regex(/\d/, 'Include a number.'),
  );

export const confirmationCodeSchema = z
  .string()
  .check(z.trim(), z.regex(/^\d{6}$/, 'Enter the 6-digit code from the email.'));

export const signUpSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export type SignUpInput = z.infer<typeof signUpSchema>;
