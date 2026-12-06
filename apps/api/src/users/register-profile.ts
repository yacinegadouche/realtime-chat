import { type AuthenticatedEvent, callerOf } from '../http/auth';
import { type HttpResponse, json, withErrorHandling } from '../http/responses';
import type { UserRepository } from './user-repository';

interface Dependencies {
  users: UserRepository;
  now: () => Date;
}

/**
 * PUT /users/me: creates the caller's public profile on first sign-in. Idempotent, so the
 * web app can call it after every sign-in: 201 when created, 200 when it already existed.
 */
export function registerProfile({ users, now }: Dependencies) {
  return withErrorHandling(async (event: AuthenticatedEvent): Promise<HttpResponse> => {
    const { userId, username } = callerOf(event);
    const { profile, created } = await users.saveIfAbsent({
      userId,
      username,
      createdAt: now().toISOString(),
    });
    return json(created ? 201 : 200, profile);
  });
}
