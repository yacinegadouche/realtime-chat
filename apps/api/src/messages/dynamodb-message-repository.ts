import { type DynamoDBDocumentClient, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { type Message, messageSchema } from '@realtime-chat/shared';
import type { MessageRepository } from './message-repository';

/**
 * Single-table layout: PK `CONV#<conversationId>`, SK `MSG#<sentAt>#<messageId>`.
 * ISO 8601 timestamps sort like text, so the sort key orders messages by time.
 */
export class DynamoDbMessageRepository implements MessageRepository {
  constructor(
    private readonly client: DynamoDBDocumentClient,
    private readonly tableName: string,
  ) {}

  async save(message: Message): Promise<void> {
    await this.client.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          PK: `CONV#${message.conversationId}`,
          SK: `MSG#${message.sentAt}#${message.messageId}`,
          ...message,
        },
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
