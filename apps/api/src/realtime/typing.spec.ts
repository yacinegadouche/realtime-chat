import { InMemoryConnectionRepository } from './testing/in-memory-connection-repository';
import { RecordingBroadcaster } from './testing/recording-broadcaster';
import { typing } from './typing';
import type { WebSocketEvent } from './websocket-event';

function typingEvent(body: unknown): WebSocketEvent {
  return {
    requestContext: { connectionId: 'sarah-tab', authorizer: { userId: 'sarah' } },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  };
}

describe('typing', () => {
  let connections: InMemoryConnectionRepository;
  let broadcaster: RecordingBroadcaster;
  let handler: ReturnType<typeof typing>;

  beforeEach(async () => {
    connections = new InMemoryConnectionRepository();
    broadcaster = new RecordingBroadcaster();
    handler = typing({ connections, broadcaster });
    await connections.add({ connectionId: 'alex-phone', userId: 'alex' });
    await connections.add({ connectionId: 'alex-laptop', userId: 'alex' });
    await connections.add({ connectionId: 'maya-tab', userId: 'maya' });
  });

  it('tells every tab of the other person, and only them', async () => {
    await expect(handler(typingEvent({ action: 'typing', to: 'alex' }))).resolves.toEqual({
      statusCode: 200,
    });

    expect(broadcaster.sent).toEqual([
      {
        connectionIds: ['alex-phone', 'alex-laptop'],
        event: { type: 'typing', conversationId: 'DM#alex#sarah', userId: 'sarah' },
      },
    ]);
  });

  it.each([['not json'], [{ action: 'typing' }], [{ action: 'typing', to: 'sarah' }]])(
    'ignores an invalid action: %j',
    async (body) => {
      await expect(handler(typingEvent(body))).resolves.toEqual({ statusCode: 400 });

      expect(broadcaster.sent).toEqual([]);
    },
  );
});
