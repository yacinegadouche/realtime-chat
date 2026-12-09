import { connect } from './connect';
import { InMemoryConnectionRepository } from './testing/in-memory-connection-repository';
import { RecordingBroadcaster } from './testing/recording-broadcaster';
import type { WebSocketEvent } from './websocket-event';

function connectEvent(connectionId: string, userId: string): WebSocketEvent {
  return { requestContext: { connectionId, authorizer: { userId } } };
}

describe('connect', () => {
  let connections: InMemoryConnectionRepository;
  let broadcaster: RecordingBroadcaster;
  let handler: ReturnType<typeof connect>;

  beforeEach(() => {
    connections = new InMemoryConnectionRepository();
    broadcaster = new RecordingBroadcaster();
    handler = connect({ connections, broadcaster });
  });

  it('records the connection and announces the user to everyone else', async () => {
    await connections.add({ connectionId: 'alex-tab', userId: 'alex' });

    await expect(handler(connectEvent('sarah-tab', 'sarah'))).resolves.toEqual({
      statusCode: 200,
    });

    expect(connections.connections).toContainEqual({ connectionId: 'sarah-tab', userId: 'sarah' });
    expect(broadcaster.sent).toEqual([
      {
        connectionIds: ['alex-tab'],
        event: { type: 'presence', userId: 'sarah', online: true },
      },
    ]);
  });

  it('announces the user again when they open another tab', async () => {
    await connections.add({ connectionId: 'sarah-phone', userId: 'sarah' });

    await handler(connectEvent('sarah-laptop', 'sarah'));

    expect(broadcaster.sent).toEqual([
      {
        connectionIds: ['sarah-phone'],
        event: { type: 'presence', userId: 'sarah', online: true },
      },
    ]);
  });

  it('refuses a connection without authorizer context', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(handler({ requestContext: { connectionId: 'x' } })).resolves.toEqual({
      statusCode: 500,
    });
  });
});
