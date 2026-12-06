import type { Broadcaster } from './broadcaster';
import type { ConnectionRepository } from './connection-repository';
import { type WebSocketEvent, type WebSocketResponse, connectionOf } from './websocket-event';

interface Dependencies {
  connections: ConnectionRepository;
  broadcaster: Broadcaster;
}

/** $disconnect: forgets the connection and tells everyone when the user goes offline. */
export function disconnect({ connections, broadcaster }: Dependencies) {
  return async (event: WebSocketEvent): Promise<WebSocketResponse> => {
    try {
      const connection = connectionOf(event);
      await connections.remove(connection);
      if ((await connections.countForUser(connection.userId)) === 0) {
        await broadcaster.send(await connections.listAll(), {
          type: 'presence',
          userId: connection.userId,
          online: false,
        });
      }
      return { statusCode: 200 };
    } catch (error) {
      console.error('Could not close the connection', error);
      return { statusCode: 500 };
    }
  };
}
