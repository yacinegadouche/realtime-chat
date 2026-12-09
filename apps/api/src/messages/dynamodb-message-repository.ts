import {
  type DynamoDBDocumentClient,
  QueryCommand,
  TransactWriteCommand,
} from '@aws-sdk/lib-dynamodb';
import { type Message, messageSchema } from '@realtime-chat/shared';
import type { MessageRepository, Participant } from './message-repository';

/**
 * Single-table layout:
 * - PK `CONV#<conversationId>`, SK `MSG#<sentAt>#<messageId>`: the messages, sorted by time
 *   (ISO 8601 timestamps sort like text).
 * - PK `USER#<id>`, SK `CONV#<conversationId>`: one summary per conversation in each
 *   participant's list, with the last message and the unread count.
 */
export class DynamoDbMessageRepository implements MessageRepository {
  constructor(
    private readonly client: DynamoDBDocumentClient,
    private readonly tableName: string,
  ) {}

  async save(
    message: Message,
    { sender, recipient }: { sender: Participant; recipient: Participant },
  ): Promise<void> {
    const lastMessage = {
      text: message.text,
      senderId: message.senderId,
      sentAt: message.sentAt,
      ...(message.image && { hasImage: true }),
    };
    const summary = (owner: Participant, peer: Participant) => ({
      TableName: this.tableName,
      Key: { PK: `USER#${owner.userId}`, SK: `CONV#${message.conversationId}` },
      ExpressionAttributeValues: {
        ':conversationId': message.conversationId,
        ':peerId': peer.userId,
        ':peerUsername': peer.username,
        ':lastMessage': lastMessage,
      },
    });
    const fields =
      'conversationId = :conversationId, peerId = :peerId, peerUsername = :peerUsername, ' +
      'lastMessage = :lastMessage';
    const senderSummary = summary(sender, recipient);
    const recipientSummary = summary(recipient, sender);

    // All or nothing: a message never exists without both conversation lists being updated.
    await this.client.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: this.tableName,
              Item: {
                PK: `CONV#${message.conversationId}`,
                SK: `MSG#${message.sentAt}#${message.messageId}`,
                ...message,
              },
            },
          },
          {
            Update: {
              ...senderSummary,
              UpdateExpression: `SET ${fields}, unreadCount = if_not_exists(unreadCount, :zero)`,
              ExpressionAttributeValues: { ...senderSummary.ExpressionAttributeValues, ':zero': 0 },
            },
          },
          {
            Update: {
              ...recipientSummary,
              UpdateExpression: `SET ${fields} ADD unreadCount :one`,
              ExpressionAttributeValues: {
                ...recipientSummary.ExpressionAttributeValues,
                ':one': 1,
              },
            },
          },
        ],
      }),
    );
  }

  async listRecent(conversationId: string, limit: number): Promise<Message[]> {
    const { Items = [] } = await this.client.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: { ':pk': `CONV#${conversationId}`, ':prefix': 'MSG#' },
        // Newest first, so Limit keeps the latest messages; reversed below for display.
        ScanIndexForward: false,
        Limit: limit,
      }),
    );
    return Items.map((item) => messageSchema.parse(item)).reverse();
  }
}
