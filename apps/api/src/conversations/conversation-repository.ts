import type { ConversationSummary } from '@realtime-chat/shared';

/** Read side of the conversation lists, which the message repository keeps up to date. */
export interface ConversationRepository {
  /** The user's conversations, most recent first. */
  listForUser(userId: string): Promise<ConversationSummary[]>;
  /**
   * Resets the user's unread count and records when they read the conversation.
   * Returns false when the conversation has no message yet.
   */
  markRead(userId: string, conversationId: string, readAt: string): Promise<boolean>;
  /** When the user last read the conversation, or null if never. */
  lastReadAt(userId: string, conversationId: string): Promise<string | null>;
}
