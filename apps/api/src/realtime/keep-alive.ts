import type { WebSocketResponse } from './websocket-event';

/**
 * $default: receives the client's periodic ping. API Gateway closes connections that stay
 * silent for 10 minutes, so receiving the message is all that matters.
 */
export const keepAlive = (): Promise<WebSocketResponse> => Promise.resolve({ statusCode: 200 });
