import { InMemoryMessageRepository } from '../messages/testing/in-memory-message-repository';
import { authenticatedEvent } from '../testing/events';
import { markConversationRead } from './mark-conversation-read';

describe('markConversationRead', () => {
  it('resets the caller unread count for the conversation', async () => {
    const store = new InMemoryMessageRepository();
    await store.save(
      {
        messageId: 'm1',
        conversationId: 'DM#alex#sarah',
        senderId: 'alex',
        text: 'Hi!',
        sentAt: '2026-12-06T12:00:00.000Z',
        clientId: 'c1',
      },
      {
        sender: { userId: 'alex', username: 'alex' },
        recipient: { userId: 'sarah', username: 'sarah' },
      },
    );

    const response = await markConversationRead({ conversations: store })(
      authenticatedEvent(
        { sub: 'sarah', username: 'sarah' },
        { pathParameters: { userId: 'alex' } },
      ),
    );

    expect(response.statusCode).toBe(204);
    expect((await store.listForUser('sarah'))[0]?.unreadCount).toBe(0);
  });
});
