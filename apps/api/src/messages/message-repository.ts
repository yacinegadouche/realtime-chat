import type { Message } from '@realtime-chat/shared';

/** Persistence boundary for messages, faked in handler tests. */
export interface MessageRepository {
  save(message: Message): Promise<void>;
  /** The latest messages of a conversation, oldest first. */
  listRecent(conversationId: string, limit: number): Promise<Message[]>;
}
