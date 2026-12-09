import type { ConversationList } from '@realtime-chat/shared';
import { InMemoryMessageRepository } from '../messages/testing/in-memory-message-repository';
import { authenticatedEvent } from '../testing/events';
import { listConversations } from './list-conversations';

const sarah = { userId: 'sarah', username: 'sarah' };

function message(peer: string, sentAt: string) {
  return {
    messageId: sentAt,
    conversationId: `DM#${peer}#sarah`,
    senderId: peer,
    text: `from ${peer}`,
    sentAt,
    clientId: sentAt,
  };
}

describe('listConversations', () => {
  it('returns the caller conversations, most recent first, with their unread count', async () => {
    const store = new InMemoryMessageRepository();
    await store.save(message('alex', '2026-12-06T12:00:00.000Z'), {
      sender: { userId: 'alex', username: 'alex' },
      recipient: sarah,
    });
    await store.save(message('maya', '2026-12-06T13:00:00.000Z'), {
      sender: { userId: 'maya', username: 'maya' },
      recipient: sarah,
    });

    const response = await listConversations({ conversations: store })(
      authenticatedEvent({ sub: 'sarah', username: 'sarah' }),
    );
    const body = JSON.parse(response.body ?? '') as ConversationList;

    expect(response.statusCode).toBe(200);
    expect(
      body.conversations.map(({ peerUsername, unreadCount }) => [peerUsername, unreadCount]),
    ).toEqual([
      ['maya', 1],
      ['alex', 1],
    ]);
  });
});
