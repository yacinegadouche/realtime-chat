import { serverEventSchema } from './realtime';

describe('serverEventSchema', () => {
  it('accepts a presence event', () => {
    const event = { type: 'presence', userId: 'user-1', online: true };

    expect(serverEventSchema.parse(event)).toEqual(event);
  });

  it('accepts a message event', () => {
    const event = {
      type: 'message',
      message: {
        messageId: 'm1',
        conversationId: 'DM#alex#sarah',
        senderId: 'sarah',
        text: 'Hi!',
        sentAt: '2026-12-06T12:00:00.000Z',
        clientId: 'c1',
      },
    };

    expect(serverEventSchema.parse(event)).toEqual(event);
  });

  it.each([
    { type: 'unknown', userId: 'user-1', online: true },
    { type: 'presence', userId: 'user-1' },
    'not an object',
  ])('rejects %j', (event) => {
    expect(serverEventSchema.safeParse(event).success).toBe(false);
  });
});
