import { directConversationId } from '@realtime-chat/shared';
import { type AuthenticatedEvent, callerOf } from '../http/auth';
import { pathParameter } from '../http/request';
import { type HttpResponse, withErrorHandling } from '../http/responses';
import type { ConversationRepository } from './conversation-repository';

/** POST /dm/{userId}/read: the caller has seen the conversation, so its unread count resets. */
export function markConversationRead({ conversations }: { conversations: ConversationRepository }) {
  return withErrorHandling(async (event: AuthenticatedEvent): Promise<HttpResponse> => {
    const { userId } = callerOf(event);
    const conversationId = directConversationId(userId, pathParameter(event, 'userId'));
    await conversations.markRead(userId, conversationId);
    return { statusCode: 204 };
  });
}
