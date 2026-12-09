import type { ConversationSummary, Message } from '@realtime-chat/shared';
import type { ConversationRepository } from '../../conversations/conversation-repository';
import type { MessageRepository, Participant } from '../message-repository';

/**
 * In-memory stand-in for the messages and conversation summaries, which live in the same
 * table and are written together, for tests.
 */
export class InMemoryMessageRepository implements MessageRepository, ConversationRepository {
  readonly messages: Message[] = [];
  private readonly summaries = new Map<string, ConversationSummary>();
  private readonly readTimes = new Map<string, string>();

  save(message: Message, { sender, recipient }: { sender: Participant; recipient: Participant }) {
    this.messages.push(message);
    const lastMessage = {
      text: message.text,
      senderId: message.senderId,
      sentAt: message.sentAt,
      ...(message.image && { hasImage: true }),
    };
    for (const [owner, peer] of [
      [sender, recipient],
      [recipient, sender],
    ] as const) {
      const key = `${owner.userId}|${message.conversationId}`;
      const unread = this.summaries.get(key)?.unreadCount ?? 0;
      this.summaries.set(key, {
        conversationId: message.conversationId,
        peerId: peer.userId,
        peerUsername: peer.username,
        lastMessage,
        unreadCount: owner === recipient ? unread + 1 : unread,
      });
    }
    return Promise.resolve();
  }

  listRecent(conversationId: string, limit: number): Promise<Message[]> {
    return Promise.resolve(
      this.messages
        .filter((message) => message.conversationId === conversationId)
        .sort((a, b) => a.sentAt.localeCompare(b.sentAt))
        .slice(-limit),
    );
  }

  listForUser(userId: string): Promise<ConversationSummary[]> {
    return Promise.resolve(
      [...this.summaries.entries()]
        .filter(([key]) => key.startsWith(`${userId}|`))
        .map(([, summary]) => summary)
        .sort((a, b) => b.lastMessage.sentAt.localeCompare(a.lastMessage.sentAt)),
    );
  }

  markRead(userId: string, conversationId: string, readAt: string): Promise<boolean> {
    const key = `${userId}|${conversationId}`;
    const summary = this.summaries.get(key);
    if (!summary) {
      return Promise.resolve(false);
    }
    this.summaries.set(key, { ...summary, unreadCount: 0 });
    this.readTimes.set(key, readAt);
    return Promise.resolve(true);
  }

  lastReadAt(userId: string, conversationId: string): Promise<string | null> {
    return Promise.resolve(this.readTimes.get(`${userId}|${conversationId}`) ?? null);
  }
}
