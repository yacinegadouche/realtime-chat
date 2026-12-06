import {
  type ApiGatewayManagementApiClient,
  GoneException,
  PostToConnectionCommand,
} from '@aws-sdk/client-apigatewaymanagementapi';
import type { ServerEvent } from '@realtime-chat/shared';
import type { Connection } from './connection-repository';

/** Pushes events to open WebSocket connections. */
export interface Broadcaster {
  send(connections: Connection[], event: ServerEvent): Promise<void>;
}

export class ApiGatewayBroadcaster implements Broadcaster {
  constructor(
    private readonly client: ApiGatewayManagementApiClient,
    /** Called for connections that closed without a disconnect event. */
    private readonly onGone: (connection: Connection) => Promise<void>,
  ) {}

  async send(connections: Connection[], event: ServerEvent): Promise<void> {
    const data = JSON.stringify(event);
    // One slow or closed connection must not block the others.
    await Promise.all(
      connections.map(async (connection) => {
        try {
          await this.client.send(
            new PostToConnectionCommand({ ConnectionId: connection.connectionId, Data: data }),
          );
        } catch (error) {
          if (error instanceof GoneException) {
            await this.onGone(connection);
          } else {
            console.error('Could not send to connection', connection.connectionId, error);
          }
        }
      }),
    );
  }
}
