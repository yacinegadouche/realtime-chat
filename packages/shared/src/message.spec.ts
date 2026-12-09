import { directConversationId, directConversationPeer, sendMessageSchema } from './message';

const clientId = '0b9e7d4c-3f1a-4c55-9b7e-2d6f1a8c9e01';

describe('sendMessageSchema', () => {
  it('trims the text', () => {
    expect(sendMessageSchema.parse({ text: '  hello  ', clientId })).toEqual({
      text: 'hello',
      clientId,
    });
  });

  it.each([
    [{ text: '   ', clientId }, 'Write a message first.'],
    [{ text: 'x'.repeat(2001), clientId }, 'Keep messages under 2000 characters.'],
  ])('rejects %#', (input, message) => {
    expect(sendMessageSchema.safeParse(input).error?.issues[0]?.message).toBe(message);
  });

  it('accepts a photo without text', () => {
    const image = { key: `media/sarah/${clientId}.jpg`, width: 1600, height: 1200 };

    expect(sendMessageSchema.parse({ text: '', clientId, image })).toEqual({
      text: '',
      clientId,
      image,
    });
  });

  it('rejects a photo stored outside the media folder', () => {
    const image = { key: 'web/index.html', width: 10, height: 10 };

    expect(sendMessageSchema.safeParse({ text: 'look', clientId, image }).success).toBe(false);
  });

  it('requires a client id', () => {
    expect(sendMessageSchema.safeParse({ text: 'hello', clientId: 'nope' }).success).toBe(false);
  });
});

describe('directConversationId', () => {
  it('is the same whoever starts the conversation', () => {
    expect(directConversationId('sarah', 'alex')).toBe(directConversationId('alex', 'sarah'));
    expect(directConversationId('sarah', 'alex')).toBe('DM#alex#sarah');
  });
});

describe('directConversationPeer', () => {
  it('returns the other participant', () => {
    expect(directConversationPeer('DM#alex#sarah', 'sarah')).toBe('alex');
    expect(directConversationPeer('DM#alex#sarah', 'alex')).toBe('sarah');
  });
});
