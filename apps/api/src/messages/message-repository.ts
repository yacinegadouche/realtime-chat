import type { Message } from '@realtime-chat/shared';

export interface Participant {
  userId: string;
  username: string;
}

/** Persistence boundary for messages, faked in handler tests. */
export interface MessageRepository {
  /** Stores the message and updates both participants' conversation lists, atomically. */
  save(
    message: Message,
    participants: { sender: Participant; recipient: Participant },
  ): Promise<void>;
  /** The latest messages of a conversation, oldest first. */
  listRecent(conversationId: string, limit: number): Promise<Message[]>;
}
