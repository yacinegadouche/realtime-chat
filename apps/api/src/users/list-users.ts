import type { AuthenticatedEvent } from '../http/auth';
import { type HttpResponse, json, withErrorHandling } from '../http/responses';
import type { UserRepository } from './user-repository';

interface Dependencies {
  users: UserRepository;
}

/** GET /users: the directory of people the caller can start a conversation with. */
export function listUsers({ users }: Dependencies) {
  return withErrorHandling<AuthenticatedEvent>(async (): Promise<HttpResponse> =>
    json(200, await users.list()),
  );
}
