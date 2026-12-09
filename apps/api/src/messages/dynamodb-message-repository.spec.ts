import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDbMessageRepository } from './dynamodb-message-repository';

function message(messageId: string, sentAt: string) {
  return {
    messageId,
    conversationId: 'DM#alex#sarah',
    senderId: 'sarah',
    text: 'Hi!',
    sentAt,
    clientId: 'c1',
  };
}

describe('DynamoDbMessageRepository', () => {
  const dynamo = mockClient(DynamoDBDocumentClient);
  const repository = new DynamoDbMessageRepository(
    DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'us-east-2' })),
    'chat',
  );

  beforeEach(() => {
    dynamo.reset();
  });

  it('stores the message and both conversation summaries in one transaction', async () => {
    dynamo.on(TransactWriteCommand).resolves({});
    const sent = message('m1', '2026-12-06T12:00:00.000Z');

    await repository.save(sent, {
      sender: { userId: 'sarah', username: 'sarah' },
      recipient: { userId: 'alex', username: 'alex' },
    });

    const items = dynamo.commandCalls(TransactWriteCommand)[0]?.args[0].input.TransactItems ?? [];
    expect(items.map((item) => String(item.Put?.Item?.SK ?? item.Update?.Key?.PK))).toEqual([
      'MSG#2026-12-06T12:00:00.000Z#m1',
      'USER#sarah',
      'USER#alex',
    ]);
    expect(items[1]?.Update?.UpdateExpression).toContain('if_not_exists(unreadCount, :zero)');
    expect(items[2]?.Update?.UpdateExpression).toContain('ADD unreadCount :one');
    expect(items[2]?.Update?.ExpressionAttributeValues?.[':peerUsername']).toBe('sarah');
  });

  it('reads the latest messages and returns them oldest first', async () => {
    const newer = message('m2', '2026-12-06T12:01:00.000Z');
    const older = message('m1', '2026-12-06T12:00:00.000Z');
    dynamo.on(QueryCommand).resolves({ Items: [newer, older] });

    await expect(repository.listRecent('DM#alex#sarah', 50)).resolves.toEqual([older, newer]);

    expect(dynamo.commandCalls(QueryCommand)[0]?.args[0].input).toMatchObject({
      ExpressionAttributeValues: { ':pk': 'CONV#DM#alex#sarah', ':prefix': 'MSG#' },
      ScanIndexForward: false,
      Limit: 50,
    });
  });
});
