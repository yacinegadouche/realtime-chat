import type { UserProfile } from '@realtime-chat/shared';
import { authenticatedEvent } from '../testing/events';
import { listUsers } from './list-users';
import { InMemoryUserRepository } from './testing/in-memory-user-repository';

describe('listUsers', () => {
  it('lists users sorted by username', async () => {
    const users = new InMemoryUserRepository();
    await users.saveIfAbsent({ userId: '2', username: 'maya', createdAt: '2026-12-06T12:00:00Z' });
    await users.saveIfAbsent({ userId: '1', username: 'alex', createdAt: '2026-12-06T12:00:00Z' });

    const response = await listUsers({ users })(authenticatedEvent({ sub: '1', username: 'alex' }));
    const body = JSON.parse(response.body ?? '[]') as UserProfile[];

    expect(response.statusCode).toBe(200);
    expect(body.map((user) => user.username)).toEqual(['alex', 'maya']);
  });
});
