import type { APIGatewayAuthorizerResult, APIGatewayRequestAuthorizerEvent } from 'aws-lambda';

export interface VerifiedToken {
  sub: string;
  username: string;
}

/** Verifies a Cognito access token: signature, issuer, client, token use and expiry. */
export interface TokenVerifier {
  verify(token: string): Promise<VerifiedToken>;
}

/**
 * Lambda authorizer for the WebSocket $connect route. Browsers cannot set headers on a
 * WebSocket, so the access token travels in the `token` query string parameter.
 */
export function authorize({ verifier }: { verifier: TokenVerifier }) {
  return async (event: APIGatewayRequestAuthorizerEvent): Promise<APIGatewayAuthorizerResult> => {
    const token = event.queryStringParameters?.token;
    if (!token) {
      throw new Error('Unauthorized');
    }
    let verified: VerifiedToken;
    try {
      verified = await verifier.verify(token);
    } catch {
      // API Gateway answers 401 when the authorizer throws exactly this message.
      throw new Error('Unauthorized');
    }
    return {
      principalId: verified.sub,
      policyDocument: {
        Version: '2012-10-17',
        Statement: [{ Action: 'execute-api:Invoke', Effect: 'Allow', Resource: event.methodArn }],
      },
      context: { userId: verified.sub, username: verified.username },
    };
  };
}
