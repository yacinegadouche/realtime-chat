import type { OnlineUsers } from '@realtime-chat/shared';
import { authenticatedEvent } from '../testing/events';
import { listOnline } from './list-online';
import { InMemoryConnectionRepository } from './testing/in-memory-connection-repository';

describe('listOnline', () => {
  it('lists each online user once, whatever their number of connections', async () => {
    const connections = new InMemoryConnectionRepository();
    await connections.add({ connectionId: 'a', userId: 'sarah' });
    await connections.add({ connectionId: 'b', userId: 'sarah' });
    await connections.add({ connectionId: 'c', userId: 'alex' });

    const response = await listOnline({ connections })(
      authenticatedEvent({ sub: 'alex', username: 'alex' }),
    );

    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body ?? '') as OnlineUsers).toEqual({ userIds: ['sarah', 'alex'] });
  });
});
