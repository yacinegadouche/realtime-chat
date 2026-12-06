const MESSAGES: Record<string, string> = {
  UsernameExistsException: 'This username is already taken.',
  AliasExistsException: 'An account already uses this email address.',
  InvalidPasswordException: 'This password does not meet the requirements.',
  CodeMismatchException: 'This code is incorrect. Check the email and try again.',
  ExpiredCodeException: 'This code has expired. Request a new one.',
  NotAuthorizedException: 'Incorrect username or password.',
  UserNotFoundException: 'Incorrect username or password.',
  LimitExceededException: 'Too many attempts. Wait a moment and try again.',
  TooManyRequestsException: 'Too many attempts. Wait a moment and try again.',
  NetworkError: 'Cannot reach the server. Check your connection and try again.',
};

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

/** Turns an identity provider error into a message that can be shown to the user. */
export function authErrorMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  return MESSAGES[name] ?? FALLBACK_MESSAGE;
}
