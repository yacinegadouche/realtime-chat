import type { AuthenticatedEvent } from '../http/auth';

/** Builds the event API Gateway sends after validating a Cognito access token. */
export function authenticatedEvent(claims: Record<string, string>): AuthenticatedEvent {
  return {
    requestContext: { authorizer: { jwt: { claims, scopes: [] } } },
  } as unknown as AuthenticatedEvent;
}
