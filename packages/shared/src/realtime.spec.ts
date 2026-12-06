import { serverEventSchema } from './realtime';

describe('serverEventSchema', () => {
  it('accepts a presence event', () => {
    const event = { type: 'presence', userId: 'user-1', online: true };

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
