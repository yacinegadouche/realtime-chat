import { serverEventSchema, typingActionSchema } from './realtime';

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

  it('accepts a read event', () => {
    const event = {
      type: 'read',
      conversationId: 'DM#alex#sarah',
      userId: 'alex',
      readAt: '2026-12-09T09:46:00.000Z',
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

describe('typingActionSchema', () => {
  it('accepts a typing action for someone', () => {
    expect(typingActionSchema.safeParse({ action: 'typing', to: 'alex' }).success).toBe(true);
  });

  it.each([{ action: 'typing' }, { action: 'typing', to: '' }, { action: 'ping', to: 'alex' }])(
    'rejects %j',
    (action) => {
      expect(typingActionSchema.safeParse(action).success).toBe(false);
    },
  );
});
