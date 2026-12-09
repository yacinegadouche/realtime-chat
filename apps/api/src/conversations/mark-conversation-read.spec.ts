import { InMemoryMessageRepository } from '../messages/testing/in-memory-message-repository';
import { InMemoryConnectionRepository } from '../realtime/testing/in-memory-connection-repository';
import { RecordingBroadcaster } from '../realtime/testing/recording-broadcaster';
import { authenticatedEvent } from '../testing/events';
import { markConversationRead } from './mark-conversation-read';

const READ_AT = '2026-12-09T09:46:00.000Z';

describe('markConversationRead', () => {
  let store: InMemoryMessageRepository;
  let connections: InMemoryConnectionRepository;
  let broadcaster: RecordingBroadcaster;
  let handler: ReturnType<typeof markConversationRead>;

  beforeEach(async () => {
    store = new InMemoryMessageRepository();
    connections = new InMemoryConnectionRepository();
    broadcaster = new RecordingBroadcaster();
    handler = markConversationRead({
      conversations: store,
      connections,
      broadcaster,
      now: () => new Date(READ_AT),
    });
    await connections.add({ connectionId: 'sarah-phone', userId: 'sarah' });
    await connections.add({ connectionId: 'alex-laptop', userId: 'alex' });
    await connections.add({ connectionId: 'maya-tab', userId: 'maya' });
  });

  function read(peerId: string) {
    return handler(
      authenticatedEvent(
        { sub: 'sarah', username: 'sarah' },
        { pathParameters: { userId: peerId } },
      ),
    );
  }

  it('resets the unread count and sends a read receipt to both people', async () => {
    await store.save(
      {
        messageId: 'm1',
        conversationId: 'DM#alex#sarah',
        senderId: 'alex',
        text: 'Hi!',
        sentAt: '2026-12-09T09:45:00.000Z',
        clientId: 'c1',
      },
      {
        sender: { userId: 'alex', username: 'alex' },
        recipient: { userId: 'sarah', username: 'sarah' },
      },
    );

    const response = await read('alex');

    expect(response.statusCode).toBe(204);
    expect((await store.listForUser('sarah'))[0]?.unreadCount).toBe(0);
    expect(await store.lastReadAt('sarah', 'DM#alex#sarah')).toBe(READ_AT);
    expect(broadcaster.sent).toEqual([
      {
        connectionIds: ['sarah-phone', 'alex-laptop'],
        event: { type: 'read', conversationId: 'DM#alex#sarah', userId: 'sarah', readAt: READ_AT },
      },
    ]);
  });

  it('stays silent for a conversation without messages', async () => {
    const response = await read('alex');

    expect(response.statusCode).toBe(204);
    expect(broadcaster.sent).toEqual([]);
  });
});
