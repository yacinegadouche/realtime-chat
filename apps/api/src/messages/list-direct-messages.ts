import { type MessageHistory, directConversationId } from '@realtime-chat/shared';
import { type AuthenticatedEvent, callerOf } from '../http/auth';
import { pathParameter } from '../http/request';
import { type HttpResponse, json, withErrorHandling } from '../http/responses';
import type { MessageRepository } from './message-repository';

export const HISTORY_LIMIT = 50;

/**
 * GET /dm/{userId}/messages: the latest messages between the caller and another user.
 * The conversation is derived from the caller's token, so nobody can read someone else's.
 */
export function listDirectMessages({ messages }: { messages: MessageRepository }) {
  return withErrorHandling(async (event: AuthenticatedEvent): Promise<HttpResponse> => {
    const { userId } = callerOf(event);
    const conversationId = directConversationId(userId, pathParameter(event, 'userId'));
    const history: MessageHistory = {
      messages: await messages.listRecent(conversationId, HISTORY_LIMIT),
    };
    return json(200, history);
  });
}
