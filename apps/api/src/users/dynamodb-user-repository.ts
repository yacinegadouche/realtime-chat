import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import {
  type DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';
import { type UserProfile, userProfileSchema } from '@realtime-chat/shared';
import type { SaveResult, UserRepository } from './user-repository';

/**
 * Single-table layout:
 * - PK `USER#<id>`, SK `PROFILE`: one item per user.
 * - GSI1PK `USER`, GSI1SK `<lowercase username>`: lists users sorted by username.
 */
export class DynamoDbUserRepository implements UserRepository {
  constructor(
    private readonly client: DynamoDBDocumentClient,
    private readonly tableName: string,
  ) {}

  async saveIfAbsent(profile: UserProfile): Promise<SaveResult> {
    const key = { PK: `USER#${profile.userId}`, SK: 'PROFILE' };
    try {
      await this.client.send(
        new PutCommand({
          TableName: this.tableName,
          Item: {
            ...key,
            GSI1PK: 'USER',
            GSI1SK: profile.username.toLowerCase(),
            ...profile,
          },
          ConditionExpression: 'attribute_not_exists(PK)',
        }),
      );
      return { profile, created: true };
    } catch (error) {
      if (!(error instanceof ConditionalCheckFailedException)) {
        throw error;
      }
      const { Item } = await this.client.send(
        new GetCommand({ TableName: this.tableName, Key: key }),
      );
      return { profile: userProfileSchema.parse(Item), created: false };
    }
  }

  async get(userId: string): Promise<UserProfile | null> {
    const { Item } = await this.client.send(
      new GetCommand({ TableName: this.tableName, Key: { PK: `USER#${userId}`, SK: 'PROFILE' } }),
    );
    return Item ? userProfileSchema.parse(Item) : null;
  }

  async list(): Promise<UserProfile[]> {
    const { Items = [] } = await this.client.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        ExpressionAttributeValues: { ':pk': 'USER' },
      }),
    );
    return Items.map((item) => userProfileSchema.parse(item));
  }
}
