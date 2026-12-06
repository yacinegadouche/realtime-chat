import {
  ApiGatewayManagementApiClient,
  GoneException,
  PostToConnectionCommand,
} from '@aws-sdk/client-apigatewaymanagementapi';
import { mockClient } from 'aws-sdk-client-mock';
import { ApiGatewayBroadcaster } from './broadcaster';
import type { Connection } from './connection-repository';

const event = { type: 'presence', userId: 'sarah', online: true } as const;

describe('ApiGatewayBroadcaster', () => {
  const api = mockClient(ApiGatewayManagementApiClient);
  let gone: Connection[];
  let broadcaster: ApiGatewayBroadcaster;

  beforeEach(() => {
    api.reset();
    gone = [];
    broadcaster = new ApiGatewayBroadcaster(
      new ApiGatewayManagementApiClient({ region: 'us-east-2', endpoint: 'https://ws.example' }),
      (connection) => {
        gone.push(connection);
        return Promise.resolve();
      },
    );
  });

  it('posts the event as JSON to every connection', async () => {
    api.on(PostToConnectionCommand).resolves({});

    await broadcaster.send(
      [
        { connectionId: 'a', userId: 'alex' },
        { connectionId: 'b', userId: 'maya' },
      ],
      event,
    );

    expect(api.commandCalls(PostToConnectionCommand).map((call) => call.args[0].input)).toEqual([
      { ConnectionId: 'a', Data: JSON.stringify(event) },
      { ConnectionId: 'b', Data: JSON.stringify(event) },
    ]);
  });

  it('cleans up connections that closed without saying goodbye', async () => {
    api
      .on(PostToConnectionCommand, { ConnectionId: 'stale' })
      .rejects(new GoneException({ message: 'gone', $metadata: {} }));
    api.on(PostToConnectionCommand, { ConnectionId: 'live' }).resolves({});

    await broadcaster.send(
      [
        { connectionId: 'stale', userId: 'alex' },
        { connectionId: 'live', userId: 'maya' },
      ],
      event,
    );

    expect(gone).toEqual([{ connectionId: 'stale', userId: 'alex' }]);
  });
});
