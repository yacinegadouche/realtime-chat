import type { AuthenticatedEvent } from '../http/auth';

interface Request {
  pathParameters?: Record<string, string>;
  body?: string;
}

/** Builds the event API Gateway sends after validating a Cognito access token. */
export function authenticatedEvent(
  claims: Record<string, string>,
  request: Request = {},
): AuthenticatedEvent {
  return {
    requestContext: { authorizer: { jwt: { claims, scopes: [] } } },
    ...request,
  } as unknown as AuthenticatedEvent;
}
