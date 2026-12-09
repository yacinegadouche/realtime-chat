/** The part of a WebSocket route event the handlers use. */
export interface WebSocketEvent {
  requestContext: {
    connectionId: string;
    /** Context returned by the authorizer on $connect, available on every route. */
    authorizer?: { userId?: unknown };
  };
  /** The message the browser sent, on routes other than $connect and $disconnect. */
  body?: string | null;
}

export interface WebSocketResponse {
  statusCode: number;
}

export function connectionOf(event: WebSocketEvent): { connectionId: string; userId: string } {
  const userId = event.requestContext.authorizer?.userId;
  if (typeof userId !== 'string') {
    throw new Error('Missing authorizer context');
  }
  return { connectionId: event.requestContext.connectionId, userId };
}
