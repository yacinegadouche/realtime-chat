import type { APIGatewayProxyEventV2WithJWTAuthorizer } from 'aws-lambda';
import { HttpError } from './responses';

export type AuthenticatedEvent = APIGatewayProxyEventV2WithJWTAuthorizer;

export interface Caller {
  userId: string;
  username: string;
}

/**
 * Reads the caller from the Cognito access token. API Gateway has already verified the
 * token's signature, issuer, audience and expiry before invoking the function.
 */
export function callerOf(event: AuthenticatedEvent): Caller {
  const { sub, username } = event.requestContext.authorizer.jwt.claims;
  if (typeof sub !== 'string' || typeof username !== 'string') {
    throw new HttpError(401, 'Unauthorized.');
  }
  return { userId: sub, username };
}
