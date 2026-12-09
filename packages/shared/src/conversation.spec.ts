import { conversationSummarySchema } from './conversation';

describe('conversationSummarySchema', () => {
  const summary = {
    conversationId: 'DM#alex#sarah',
    peerId: 'alex',
    peerUsername: 'alex',
    lastMessage: { text: 'See you!', senderId: 'alex', sentAt: '2026-12-06T12:00:00.000Z' },
    unreadCount: 2,
  };

  it('accepts a summary and drops storage fields', () => {
    expect(conversationSummarySchema.parse({ ...summary, PK: 'USER#sarah' })).toEqual(summary);
  });

  it('rejects a summary without its last message', () => {
    expect(
      conversationSummarySchema.safeParse({ ...summary, lastMessage: undefined }).success,
    ).toBe(false);
  });
});
