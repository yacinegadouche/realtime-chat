import { disconnect } from './disconnect';
import { InMemoryConnectionRepository } from './testing/in-memory-connection-repository';
import { RecordingBroadcaster } from './testing/recording-broadcaster';
import type { WebSocketEvent } from './websocket-event';

function disconnectEvent(connectionId: string, userId: string): WebSocketEvent {
  return { requestContext: { connectionId, authorizer: { userId } } };
}

describe('disconnect', () => {
  let connections: InMemoryConnectionRepository;
  let broadcaster: RecordingBroadcaster;
  let handler: ReturnType<typeof disconnect>;

  beforeEach(async () => {
    connections = new InMemoryConnectionRepository();
    broadcaster = new RecordingBroadcaster();
    handler = disconnect({ connections, broadcaster });
    await connections.add({ connectionId: 'alex-tab', userId: 'alex' });
    await connections.add({ connectionId: 'sarah-tab', userId: 'sarah' });
  });

  it('announces that the user went offline after their last connection closes', async () => {
    await handler(disconnectEvent('sarah-tab', 'sarah'));

    expect(connections.connections).toEqual([{ connectionId: 'alex-tab', userId: 'alex' }]);
    expect(broadcaster.sent).toEqual([
      {
        connectionIds: ['alex-tab'],
        event: { type: 'presence', userId: 'sarah', online: false },
      },
    ]);
  });

  it('keeps the user online while another connection is open', async () => {
    await connections.add({ connectionId: 'sarah-phone', userId: 'sarah' });

    await handler(disconnectEvent('sarah-tab', 'sarah'));

    expect(broadcaster.sent).toEqual([]);
  });
});
