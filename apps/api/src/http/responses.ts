import type { APIGatewayProxyStructuredResultV2 } from 'aws-lambda';

export type HttpResponse = APIGatewayProxyStructuredResultV2;

export function json(statusCode: number, body: unknown): HttpResponse {
  return {
    statusCode,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  };
}

/** An error whose message is safe to send to the client. */
export class HttpError extends Error {
  constructor(
    readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

/**
 * Turns thrown errors into JSON responses. Expected errors keep their status and message;
 * anything else is logged and hidden behind a generic 500, so internals never leak.
 */
export function withErrorHandling<E>(
  handler: (event: E) => Promise<HttpResponse>,
): (event: E) => Promise<HttpResponse> {
  return async (event) => {
    try {
      return await handler(event);
    } catch (error) {
      if (error instanceof HttpError) {
        return json(error.statusCode, { message: error.message });
      }
      console.error('Unhandled error', error);
      return json(500, { message: 'Internal server error.' });
    }
  };
}
