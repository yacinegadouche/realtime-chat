/** An open WebSocket connection and the user who opened it. */
export interface Connection {
  connectionId: string;
  userId: string;
}

/** Persistence boundary for open connections, faked in handler tests. */
export interface ConnectionRepository {
  add(connection: Connection): Promise<void>;
  remove(connection: Connection): Promise<void>;
  /** How many connections the user has open, across tabs and devices. */
  countForUser(userId: string): Promise<number>;
  /** The open connections of one user: one per tab or device. */
  listForUser(userId: string): Promise<Connection[]>;
  listAll(): Promise<Connection[]>;
}
