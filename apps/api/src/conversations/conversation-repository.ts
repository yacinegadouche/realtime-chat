import type { ConversationSummary } from '@realtime-chat/shared';

/** Read side of the conversation lists, which the message repository keeps up to date. */
export interface ConversationRepository {
  /** The user's conversations, most recent first. */
  listForUser(userId: string): Promise<ConversationSummary[]>;
  /** Resets the user's unread count for one conversation. */
  markRead(userId: string, conversationId: string): Promise<void>;
}
