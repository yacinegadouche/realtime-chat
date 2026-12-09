import { sendMessageSchema } from '@realtime-chat/shared';
import { authenticatedEvent } from '../testing/events';
import { parseBody, pathParameter } from './request';
import { HttpError } from './responses';

const claims = { sub: 'sarah', username: 'sarah' };

describe('parseBody', () => {
  it('returns the validated body', () => {
    const body = JSON.stringify({ text: ' hi ', clientId: '0b9e7d4c-3f1a-4c55-9b7e-2d6f1a8c9e01' });

    expect(parseBody(authenticatedEvent(claims, { body }), sendMessageSchema).text).toBe('hi');
  });

  it.each([
    ['not json', 'The request body must be valid JSON.'],
    [
      JSON.stringify({ text: '', clientId: '0b9e7d4c-3f1a-4c55-9b7e-2d6f1a8c9e01' }),
      'Write a message first.',
    ],
  ])('answers 400 for %s', (body, message) => {
    expect(() => parseBody(authenticatedEvent(claims, { body }), sendMessageSchema)).toThrow(
      new HttpError(400, message),
    );
  });
});

describe('pathParameter', () => {
  it('reads a path parameter', () => {
    const event = authenticatedEvent(claims, { pathParameters: { userId: 'alex' } });

    expect(pathParameter(event, 'userId')).toBe('alex');
  });

  it('answers 400 when it is missing', () => {
    expect(() => pathParameter(authenticatedEvent(claims), 'userId')).toThrow(HttpError);
  });
});
