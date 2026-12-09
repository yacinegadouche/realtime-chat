import type { Message } from '@realtime-chat/shared';
import type { MessageRepository } from '../message-repository';

/** In-memory stand-in for the message items, for tests. */
export class InMemoryMessageRepository implements MessageRepository {
  readonly messages: Message[] = [];

  save(message: Message): Promise<void> {
    this.messages.push(message);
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
}
