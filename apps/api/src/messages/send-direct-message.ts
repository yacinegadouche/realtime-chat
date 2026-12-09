import { type Message, directConversationId, sendMessageSchema } from '@realtime-chat/shared';
import { type AuthenticatedEvent, callerOf } from '../http/auth';
import { parseBody, pathParameter } from '../http/request';
import { HttpError, type HttpResponse, json, withErrorHandling } from '../http/responses';
import type { Broadcaster } from '../realtime/broadcaster';
import type { ConnectionRepository } from '../realtime/connection-repository';
import type { UserRepository } from '../users/user-repository';
import type { MessageRepository } from './message-repository';

interface Dependencies {
  users: UserRepository;
  messages: MessageRepository;
  connections: ConnectionRepository;
  broadcaster: Broadcaster;
  now: () => Date;
  newId: () => string;
}

/**
 * POST /dm/{userId}/messages: stores a message to another user, then pushes it to every
 * open tab of both people, the sender's other tabs included.
 */
export function sendDirectMessage(dependencies: Dependencies) {
  const { users, messages, connections, broadcaster, now, newId } = dependencies;
  return withErrorHandling(async (event: AuthenticatedEvent): Promise<HttpResponse> => {
    const { userId, username } = callerOf(event);
    const recipientId = pathParameter(event, 'userId');
    if (recipientId === userId) {
      throw new HttpError(400, 'You cannot send a message to yourself.');
    }
    const { text, clientId, image } = parseBody(event, sendMessageSchema);
    if (image && !image.key.startsWith(`media/${userId}/`)) {
      throw new HttpError(400, 'You can only send photos you uploaded.');
    }
    const recipient = await users.get(recipientId);
    if (!recipient) {
      throw new HttpError(404, 'This user does not exist.');
    }

    const message: Message = {
      messageId: newId(),
      conversationId: directConversationId(userId, recipientId),
      senderId: userId,
      text,
      sentAt: now().toISOString(),
      clientId,
      ...(image && { image }),
    };
    await messages.save(message, {
      sender: { userId, username },
      recipient: { userId: recipient.userId, username: recipient.username },
    });

    const [senderConnections, recipientConnections] = await Promise.all([
      connections.listForUser(userId),
      connections.listForUser(recipientId),
    ]);
    await broadcaster.send([...senderConnections, ...recipientConnections], {
      type: 'message',
      message,
    });
    return json(201, message);
  });
}
