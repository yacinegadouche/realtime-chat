import { authenticatedEvent } from '../testing/events';
import { registerProfile } from './register-profile';
import { InMemoryUserRepository } from './testing/in-memory-user-repository';

const NOW = new Date('2026-12-06T12:00:00.000Z');

describe('registerProfile', () => {
  let users: InMemoryUserRepository;
  let handler: ReturnType<typeof registerProfile>;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    handler = registerProfile({ users, now: () => NOW });
  });

  it('creates the profile of a new user', async () => {
    const response = await handler(authenticatedEvent({ sub: 'user-1', username: 'sarah' }));

    expect(response.statusCode).toBe(201);
    expect(JSON.parse(response.body ?? '')).toEqual({
      userId: 'user-1',
      username: 'sarah',
      createdAt: NOW.toISOString(),
    });
  });

  it('keeps the existing profile on later sign-ins', async () => {
    await handler(authenticatedEvent({ sub: 'user-1', username: 'sarah' }));
    handler = registerProfile({ users, now: () => new Date('2027-01-01T00:00:00.000Z') });

    const response = await handler(authenticatedEvent({ sub: 'user-1', username: 'sarah' }));

    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body ?? '')).toMatchObject({ createdAt: NOW.toISOString() });
  });

  it('rejects a token without the expected claims', async () => {
    const response = await handler(authenticatedEvent({ sub: 'user-1' }));

    expect(response.statusCode).toBe(401);
  });
});
