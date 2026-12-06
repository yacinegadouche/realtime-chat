import type { APIGatewayRequestAuthorizerEvent } from 'aws-lambda';
import { authorize } from './authorize';

const METHOD_ARN = 'arn:aws:execute-api:us-east-2:123456789012:api-id/live/$connect';

function connectEvent(token?: string): APIGatewayRequestAuthorizerEvent {
  return {
    methodArn: METHOD_ARN,
    queryStringParameters: token === undefined ? null : { token },
  } as unknown as APIGatewayRequestAuthorizerEvent;
}

describe('authorize', () => {
  const handler = authorize({
    verifier: {
      verify: (token) =>
        token === 'valid'
          ? Promise.resolve({ sub: 'user-1', username: 'sarah' })
          : Promise.reject(new Error('JwtExpiredError')),
    },
  });

  it('allows a valid token and passes the user to the routes', async () => {
    await expect(handler(connectEvent('valid'))).resolves.toEqual({
      principalId: 'user-1',
      policyDocument: {
        Version: '2012-10-17',
        Statement: [{ Action: 'execute-api:Invoke', Effect: 'Allow', Resource: METHOD_ARN }],
      },
      context: { userId: 'user-1', username: 'sarah' },
    });
  });

  it('rejects an invalid token', async () => {
    await expect(handler(connectEvent('expired'))).rejects.toThrow('Unauthorized');
  });

  it('rejects a connection without a token', async () => {
    await expect(handler(connectEvent())).rejects.toThrow('Unauthorized');
  });
});
