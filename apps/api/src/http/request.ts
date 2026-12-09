import type { AuthenticatedEvent } from './auth';
import { HttpError } from './responses';

interface Schema<T> {
  safeParse(
    value: unknown,
  ): { success: true; data: T } | { success: false; error: { issues: { message: string }[] } };
}

/** Parses and validates the JSON body. Invalid input becomes a 400 with a readable message. */
export function parseBody<T>(event: AuthenticatedEvent, schema: Schema<T>): T {
  let body: unknown;
  try {
    body = JSON.parse(event.body ?? '');
  } catch {
    throw new HttpError(400, 'The request body must be valid JSON.');
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new HttpError(400, result.error.issues[0]?.message ?? 'Invalid request body.');
  }
  return result.data;
}

/** Reads a path parameter declared in the route, such as {userId}. */
export function pathParameter(event: AuthenticatedEvent, name: string): string {
  const value = event.pathParameters?.[name];
  if (!value) {
    throw new HttpError(400, `Missing path parameter ${name}.`);
  }
  return value;
}
