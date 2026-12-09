import { ConditionalCheckFailedException, DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDbUserRepository } from './dynamodb-user-repository';

const profile = { userId: 'user-1', username: 'Sarah', createdAt: '2026-12-06T12:00:00.000Z' };

describe('DynamoDbUserRepository', () => {
  const dynamo = mockClient(DynamoDBDocumentClient);
  const repository = new DynamoDbUserRepository(
    DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'us-east-2' })),
    'chat',
  );

  beforeEach(() => {
    dynamo.reset();
  });

  it('writes a new profile with its directory index keys, only if absent', async () => {
    dynamo.on(PutCommand).resolves({});

    await expect(repository.saveIfAbsent(profile)).resolves.toEqual({ profile, created: true });

    expect(dynamo.commandCalls(PutCommand)[0]?.args[0].input).toEqual({
      TableName: 'chat',
      Item: { PK: 'USER#user-1', SK: 'PROFILE', GSI1PK: 'USER', GSI1SK: 'sarah', ...profile },
      ConditionExpression: 'attribute_not_exists(PK)',
    });
  });

  it('returns the stored profile when the user already has one', async () => {
    const stored = { ...profile, createdAt: '2026-01-01T00:00:00.000Z' };
    dynamo
      .on(PutCommand)
      .rejects(new ConditionalCheckFailedException({ message: 'exists', $metadata: {} }));
    dynamo.on(GetCommand).resolves({ Item: { PK: 'USER#user-1', SK: 'PROFILE', ...stored } });

    await expect(repository.saveIfAbsent(profile)).resolves.toEqual({
      profile: stored,
      created: false,
    });
  });

  it('reads one profile', async () => {
    dynamo.on(GetCommand).resolves({ Item: { PK: 'USER#user-1', SK: 'PROFILE', ...profile } });

    await expect(repository.get('user-1')).resolves.toEqual(profile);
  });

  it('returns null for a user without a profile', async () => {
    dynamo.on(GetCommand).resolves({});

    await expect(repository.get('nobody')).resolves.toBeNull();
  });

  it('lists profiles from the directory index without table keys', async () => {
    dynamo
      .on(QueryCommand)
      .resolves({ Items: [{ PK: 'USER#user-1', GSI1PK: 'USER', ...profile }] });

    await expect(repository.list()).resolves.toEqual([profile]);
  });
});
