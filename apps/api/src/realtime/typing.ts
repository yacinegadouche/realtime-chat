import { directConversationId, typingActionSchema } from '@realtime-chat/shared';
import type { Broadcaster } from './broadcaster';
import type { ConnectionRepository } from './connection-repository';
import { type WebSocketEvent, type WebSocketResponse, connectionOf } from './websocket-event';

interface Dependencies {
  connections: ConnectionRepository;
  broadcaster: Broadcaster;
}

/**
 * `typing` route: relays "is typing" to every open tab of the other person. Nothing is stored,
 * and the sender comes from the authorizer context, so nobody can type in someone else's name.
 */
export function typing({ connections, broadcaster }: Dependencies) {
  return async (event: WebSocketEvent): Promise<WebSocketResponse> => {
    try {
      const { userId } = connectionOf(event);
      const action = typingActionSchema.safeParse(parseJson(event.body));
      if (!action.success || action.data.to === userId) {
        return { statusCode: 400 };
      }
      const { to } = action.data;
      await broadcaster.send(await connections.listForUser(to), {
        type: 'typing',
        conversationId: directConversationId(userId, to),
        userId,
      });
      return { statusCode: 200 };
    } catch (error) {
      console.error('Could not relay typing', error);
      return { statusCode: 500 };
    }
  };
}

function parseJson(body: string | null | undefined): unknown {
  try {
    return JSON.parse(body ?? '');
  } catch {
    return null;
  }
}
