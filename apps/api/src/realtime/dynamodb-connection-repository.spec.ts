import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDbConnectionRepository } from './dynamodb-connection-repository';

const NOW = new Date('2026-12-06T12:00:00.000Z');
const NOW_SECONDS = NOW.getTime() / 1000;

describe('DynamoDbConnectionRepository', () => {
  const dynamo = mockClient(DynamoDBDocumentClient);
  const repository = new DynamoDbConnectionRepository(
    DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'us-east-2' })),
    'chat',
    () => NOW,
  );

  beforeEach(() => {
    dynamo.reset();
  });

  it('stores a connection under its user, with an expiry', async () => {
    dynamo.on(PutCommand).resolves({});

    await repository.add({ connectionId: 'abc', userId: 'sarah' });

    expect(dynamo.commandCalls(PutCommand)[0]?.args[0].input.Item).toEqual({
      PK: 'USER#sarah',
      SK: 'CONN#abc',
      GSI1PK: 'CONN',
      GSI1SK: 'sarah#abc',
      connectionId: 'abc',
      userId: 'sarah',
      expiresAt: NOW_SECONDS + 3 * 60 * 60,
    });
  });

  it('counts the open connections of a user, ignoring expired ones', async () => {
    dynamo.on(QueryCommand).resolves({ Count: 2 });

    await expect(repository.countForUser('sarah')).resolves.toBe(2);

    expect(dynamo.commandCalls(QueryCommand)[0]?.args[0].input).toMatchObject({
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
      FilterExpression: 'expiresAt > :now',
      ExpressionAttributeValues: { ':pk': 'USER#sarah', ':prefix': 'CONN#', ':now': NOW_SECONDS },
    });
  });

  it('lists the open connections of one user', async () => {
    dynamo.on(QueryCommand).resolves({
      Items: [{ PK: 'USER#sarah', SK: 'CONN#abc', connectionId: 'abc', userId: 'sarah' }],
    });

    await expect(repository.listForUser('sarah')).resolves.toEqual([
      { connectionId: 'abc', userId: 'sarah' },
    ]);
    expect(dynamo.commandCalls(QueryCommand)[0]?.args[0].input.ExpressionAttributeValues).toEqual({
      ':pk': 'USER#sarah',
      ':prefix': 'CONN#',
      ':now': NOW_SECONDS,
    });
  });

  it('lists every open connection from the index', async () => {
    dynamo.on(QueryCommand).resolves({
      Items: [{ PK: 'USER#sarah', connectionId: 'abc', userId: 'sarah', expiresAt: 1 }],
    });

    await expect(repository.listAll()).resolves.toEqual([{ connectionId: 'abc', userId: 'sarah' }]);
  });
});
