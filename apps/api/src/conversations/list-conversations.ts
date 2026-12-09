import type { ConversationList } from '@realtime-chat/shared';
import { type AuthenticatedEvent, callerOf } from '../http/auth';
import { type HttpResponse, json, withErrorHandling } from '../http/responses';
import type { ConversationRepository } from './conversation-repository';

/** GET /conversations: the caller's conversations, most recent first. */
export function listConversations({ conversations }: { conversations: ConversationRepository }) {
  return withErrorHandling(async (event: AuthenticatedEvent): Promise<HttpResponse> => {
    const { userId } = callerOf(event);
    const list: ConversationList = { conversations: await conversations.listForUser(userId) };
    return json(200, list);
  });
}
