import type { MessageHistory } from '@realtime-chat/shared';
import { authenticatedEvent } from '../testing/events';
import { listDirectMessages } from './list-direct-messages';
import { InMemoryMessageRepository } from './testing/in-memory-message-repository';

const participants = {
  sender: { userId: 'alex', username: 'alex' },
  recipient: { userId: 'sarah', username: 'sarah' },
};

function message(messageId: string, conversationId: string, sentAt: string) {
  return { messageId, conversationId, senderId: 'alex', text: messageId, sentAt, clientId: 'c' };
}

describe('listDirectMessages', () => {
  it('returns the conversation with the other user and when they last read it', async () => {
    const messages = new InMemoryMessageRepository();
    await messages.save(
      message('second', 'DM#alex#sarah', '2026-12-06T12:01:00.000Z'),
      participants,
    );
    await messages.save(
      message('first', 'DM#alex#sarah', '2026-12-06T12:00:00.000Z'),
      participants,
    );
    await messages.save(
      message('private', 'DM#alex#maya', '2026-12-06T12:02:00.000Z'),
      participants,
    );

    await messages.markRead('alex', 'DM#alex#sarah', '2026-12-06T12:05:00.000Z');

    const response = await listDirectMessages({ messages, conversations: messages })(
      authenticatedEvent(
        { sub: 'sarah', username: 'sarah' },
        { pathParameters: { userId: 'alex' } },
      ),
    );
    const body = JSON.parse(response.body ?? '') as MessageHistory;

    expect(response.statusCode).toBe(200);
    expect(body.messages.map(({ messageId }) => messageId)).toEqual(['first', 'second']);
    expect(body.peerLastReadAt).toBe('2026-12-06T12:05:00.000Z');
  });
});
