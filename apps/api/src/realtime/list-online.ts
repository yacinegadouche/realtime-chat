import type { OnlineUsers } from '@realtime-chat/shared';
import type { AuthenticatedEvent } from '../http/auth';
import { type HttpResponse, json, withErrorHandling } from '../http/responses';
import type { ConnectionRepository } from './connection-repository';

/** GET /presence: who is online now. The WebSocket then keeps the client up to date. */
export function listOnline({ connections }: { connections: ConnectionRepository }) {
  return withErrorHandling<AuthenticatedEvent>(async (): Promise<HttpResponse> => {
    const userIds = [...new Set((await connections.listAll()).map(({ userId }) => userId))];
    return json(200, { userIds } satisfies OnlineUsers);
  });
}
