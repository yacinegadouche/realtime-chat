import { type MessageHistory, directConversationId } from '@realtime-chat/shared';
import type { ConversationRepository } from '../conversations/conversation-repository';
import { type AuthenticatedEvent, callerOf } from '../http/auth';
import { pathParameter } from '../http/request';
import { type HttpResponse, json, withErrorHandling } from '../http/responses';
import type { MessageRepository } from './message-repository';

export const HISTORY_LIMIT = 50;

interface Dependencies {
  messages: MessageRepository;
  conversations: ConversationRepository;
}

/**
 * GET /dm/{userId}/messages: the latest messages between the caller and another user, and
 * when that user last read them. The conversation is derived from the caller's token, so
 * nobody can read someone else's.
 */
export function listDirectMessages({ messages, conversations }: Dependencies) {
  return withErrorHandling(async (event: AuthenticatedEvent): Promise<HttpResponse> => {
    const { userId } = callerOf(event);
    const peerId = pathParameter(event, 'userId');
    const conversationId = directConversationId(userId, peerId);
    const [recent, peerLastReadAt] = await Promise.all([
      messages.listRecent(conversationId, HISTORY_LIMIT),
      conversations.lastReadAt(peerId, conversationId),
    ]);
    const history: MessageHistory = { messages: recent, peerLastReadAt };
    return json(200, history);
  });
}
