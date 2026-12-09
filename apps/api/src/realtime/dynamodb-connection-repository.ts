import {
  DeleteCommand,
  type DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';
import type { Connection, ConnectionRepository } from './connection-repository';

function toConnection(item: Record<string, unknown>): Connection {
  return { connectionId: String(item.connectionId), userId: String(item.userId) };
}

/** API Gateway closes WebSocket connections after 2 hours: keep items a little longer. */
const CONNECTION_TTL_SECONDS = 3 * 60 * 60;

/**
 * Single-table layout:
 * - PK `USER#<id>`, SK `CONN#<connectionId>`: the connections of one user.
 * - GSI1PK `CONN`, GSI1SK `<userId>#<connectionId>`: every open connection, for broadcasts.
 * `expiresAt` lets DynamoDB delete connections whose disconnect event was lost.
 */
export class DynamoDbConnectionRepository implements ConnectionRepository {
  constructor(
    private readonly client: DynamoDBDocumentClient,
    private readonly tableName: string,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async add({ connectionId, userId }: Connection): Promise<void> {
    await this.client.send(
      new PutCommand({
        TableName: this.tableName,
        Item: {
          PK: `USER#${userId}`,
          SK: `CONN#${connectionId}`,
          GSI1PK: 'CONN',
          GSI1SK: `${userId}#${connectionId}`,
          connectionId,
          userId,
          expiresAt: this.epochSeconds() + CONNECTION_TTL_SECONDS,
        },
      }),
    );
  }

  async remove({ connectionId, userId }: Connection): Promise<void> {
    await this.client.send(
      new DeleteCommand({
        TableName: this.tableName,
        Key: { PK: `USER#${userId}`, SK: `CONN#${connectionId}` },
      }),
    );
  }

  async countForUser(userId: string): Promise<number> {
    const { Count = 0 } = await this.client.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        // TTL deletion is not immediate: ignore connections that have already expired.
        FilterExpression: 'expiresAt > :now',
        ExpressionAttributeValues: {
          ':pk': `USER#${userId}`,
          ':prefix': 'CONN#',
          ':now': this.epochSeconds(),
        },
        Select: 'COUNT',
      }),
    );
    return Count;
  }

  async listForUser(userId: string): Promise<Connection[]> {
    const { Items = [] } = await this.client.send(
      new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
        FilterExpression: 'expiresAt > :now',
        ExpressionAttributeValues: {
          ':pk': `USER#${userId}`,
          ':prefix': 'CONN#',
          ':now': this.epochSeconds(),
        },
      }),
    );
    return Items.map(toConnection);
  }

  async listAll(): Promise<Connection[]> {
    const { Items = [] } = await this.client.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'GSI1',
        KeyConditionExpression: 'GSI1PK = :pk',
        FilterExpression: 'expiresAt > :now',
        ExpressionAttributeValues: { ':pk': 'CONN', ':now': this.epochSeconds() },
      }),
    );
    return Items.map(toConnection);
  }

  private epochSeconds(): number {
    return Math.floor(this.now().getTime() / 1000);
  }
}
