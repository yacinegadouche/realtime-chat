import type { ServerEvent } from '@realtime-chat/shared';
import type { Broadcaster } from '../broadcaster';
import type { Connection } from '../connection-repository';

/** Records what would have been pushed to which connections, for tests. */
export class RecordingBroadcaster implements Broadcaster {
  readonly sent: { connectionIds: string[]; event: ServerEvent }[] = [];

  send(connections: Connection[], event: ServerEvent): Promise<void> {
    this.sent.push({ connectionIds: connections.map(({ connectionId }) => connectionId), event });
    return Promise.resolve();
  }
}
