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
