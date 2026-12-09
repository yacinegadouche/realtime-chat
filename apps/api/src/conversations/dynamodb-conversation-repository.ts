import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import {
  type DynamoDBDocumentClient,
  GetCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { type ConversationSummary, conversationSummarySchema } from '@realtime-chat/shared';
import type { ConversationRepository } from './conversation-repository';

/** Reads the PK `USER#<id>`, SK `CONV#<conversationId>` summaries written with each message. */
export class DynamoDbConversationRepository implements ConversationRepository {
  constructor(
    private readonly client: DynamoDBDocumentClient,
    private readonly tableName: string,
  ) {}

  async listForUser(userId: string): Promise<ConversationSummary[]> {
    const { Items = [] } = await this.client.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        ExpressionAttributeValues: { ':pk': `USER#${userId}`, ':prefix': 'CONV#' },
      }),
    );
    // A person has few conversations, so sorting them here is simpler than another index.
    return Items.map((item) => conversationSummarySchema.parse(item)).sort((a, b) =>
      b.lastMessage.sentAt.localeCompare(a.lastMessage.sentAt),
    );
  }

  async markRead(userId: string, conversationId: string, readAt: string): Promise<boolean> {
    try {
      await this.client.send(
        new UpdateCommand({
          TableName: this.tableName,
          Key: { PK: `USER#${userId}`, SK: `CONV#${conversationId}` },
          UpdateExpression: 'SET unreadCount = :zero, lastReadAt = :readAt',
          // Never create an empty summary for a conversation that has no message yet.
          ConditionExpression: 'attribute_exists(PK)',
          ExpressionAttributeValues: { ':zero': 0, ':readAt': readAt },
        }),
      );
      return true;
    } catch (error) {
      if (error instanceof ConditionalCheckFailedException) {
        return false;
      }
      throw error;
    }
  }

  async lastReadAt(userId: string, conversationId: string): Promise<string | null> {
    const { Item } = await this.client.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { PK: `USER#${userId}`, SK: `CONV#${conversationId}` },
        ProjectionExpression: 'lastReadAt',
      }),
    );
    return typeof Item?.lastReadAt === 'string' ? Item.lastReadAt : null;
  }
}
