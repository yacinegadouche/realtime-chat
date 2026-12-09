import type { Connection, ConnectionRepository } from '../connection-repository';

/** In-memory stand-in for the connection items, for tests. */
export class InMemoryConnectionRepository implements ConnectionRepository {
  readonly connections: Connection[] = [];

  add(connection: Connection): Promise<void> {
    this.connections.push(connection);
    return Promise.resolve();
  }

  remove({ connectionId }: Connection): Promise<void> {
    const index = this.connections.findIndex((other) => other.connectionId === connectionId);
    if (index >= 0) {
      this.connections.splice(index, 1);
    }
    return Promise.resolve();
  }

  countForUser(userId: string): Promise<number> {
    return Promise.resolve(this.connections.filter((other) => other.userId === userId).length);
  }

  listForUser(userId: string): Promise<Connection[]> {
    return Promise.resolve(this.connections.filter((other) => other.userId === userId));
  }

  listAll(): Promise<Connection[]> {
    return Promise.resolve([...this.connections]);
  }
}
