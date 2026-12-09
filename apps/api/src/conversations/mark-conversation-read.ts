import { directConversationId } from '@realtime-chat/shared';
import { type AuthenticatedEvent, callerOf } from '../http/auth';
import { pathParameter } from '../http/request';
import { type HttpResponse, withErrorHandling } from '../http/responses';
import type { Broadcaster } from '../realtime/broadcaster';
import type { ConnectionRepository } from '../realtime/connection-repository';
import type { ConversationRepository } from './conversation-repository';

interface Dependencies {
  conversations: ConversationRepository;
  connections: ConnectionRepository;
  broadcaster: Broadcaster;
  now: () => Date;
}

/**
 * POST /dm/{userId}/read: the caller has seen the conversation. Its unread count resets, and
 * a read event goes to the other person (read receipt) and to the caller's other tabs, so
 * their unread badges clear too.
 */
export function markConversationRead({
  conversations,
  connections,
  broadcaster,
  now,
}: Dependencies) {
  return withErrorHandling(async (event: AuthenticatedEvent): Promise<HttpResponse> => {
    const { userId } = callerOf(event);
    const peerId = pathParameter(event, 'userId');
    const conversationId = directConversationId(userId, peerId);
    const readAt = now().toISOString();
    if (await conversations.markRead(userId, conversationId, readAt)) {
      const [own, peer] = await Promise.all([
        connections.listForUser(userId),
        connections.listForUser(peerId),
      ]);
      await broadcaster.send([...own, ...peer], { type: 'read', conversationId, userId, readAt });
    }
    return { statusCode: 204 };
  });
}
