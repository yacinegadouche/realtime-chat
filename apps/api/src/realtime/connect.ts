import type { Broadcaster } from './broadcaster';
import type { ConnectionRepository } from './connection-repository';
import { type WebSocketEvent, type WebSocketResponse, connectionOf } from './websocket-event';

interface Dependencies {
  connections: ConnectionRepository;
  broadcaster: Broadcaster;
}

/** $connect: records the connection and tells everyone when the user comes online. */
export function connect({ connections, broadcaster }: Dependencies) {
  return async (event: WebSocketEvent): Promise<WebSocketResponse> => {
    try {
      const connection = connectionOf(event);
      await connections.add(connection);
      if ((await connections.countForUser(connection.userId)) === 1) {
        // The new connection only opens once this handler returns: it cannot receive yet.
        const others = (await connections.listAll()).filter(
          (other) => other.connectionId !== connection.connectionId,
        );
        await broadcaster.send(others, {
          type: 'presence',
          userId: connection.userId,
          online: true,
        });
      }
      return { statusCode: 200 };
    } catch (error) {
      console.error('Could not open the connection', error);
      return { statusCode: 500 };
    }
  };
}
