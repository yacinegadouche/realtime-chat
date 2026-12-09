import { ConditionalCheckFailedException, DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { mockClient } from 'aws-sdk-client-mock';
import { DynamoDbConversationRepository } from './dynamodb-conversation-repository';

function summary(peerId: string, sentAt: string) {
  return {
    conversationId: `DM#${peerId}#sarah`,
    peerId,
    peerUsername: peerId,
    lastMessage: { text: 'Hi', senderId: peerId, sentAt },
    unreadCount: 1,
  };
}

describe('DynamoDbConversationRepository', () => {
  const dynamo = mockClient(DynamoDBDocumentClient);
  const repository = new DynamoDbConversationRepository(
    DynamoDBDocumentClient.from(new DynamoDBClient({ region: 'us-east-2' })),
    'chat',
  );

  beforeEach(() => {
    dynamo.reset();
  });

  it('lists the conversations of a user, most recent first', async () => {
    const older = summary('alex', '2026-12-06T12:00:00.000Z');
    const newer = summary('maya', '2026-12-06T13:00:00.000Z');
    dynamo.on(QueryCommand).resolves({ Items: [{ PK: 'USER#sarah', ...older }, newer] });

    await expect(repository.listForUser('sarah')).resolves.toEqual([newer, older]);

    expect(dynamo.commandCalls(QueryCommand)[0]?.args[0].input.ExpressionAttributeValues).toEqual({
      ':pk': 'USER#sarah',
      ':prefix': 'CONV#',
    });
  });

  it('resets the unread count and records the read time of an existing conversation', async () => {
    dynamo.on(UpdateCommand).resolves({});

    await expect(
      repository.markRead('sarah', 'DM#alex#sarah', '2026-12-09T09:46:00.000Z'),
    ).resolves.toBe(true);

    expect(dynamo.commandCalls(UpdateCommand)[0]?.args[0].input).toMatchObject({
      Key: { PK: 'USER#sarah', SK: 'CONV#DM#alex#sarah' },
      UpdateExpression: 'SET unreadCount = :zero, lastReadAt = :readAt',
      ConditionExpression: 'attribute_exists(PK)',
      ExpressionAttributeValues: { ':zero': 0, ':readAt': '2026-12-09T09:46:00.000Z' },
    });
  });

  it('ignores a conversation that does not exist yet', async () => {
    dynamo
      .on(UpdateCommand)
      .rejects(new ConditionalCheckFailedException({ message: 'missing', $metadata: {} }));

    await expect(
      repository.markRead('sarah', 'DM#nobody#sarah', '2026-12-09T09:46:00.000Z'),
    ).resolves.toBe(false);
  });

  it('reads when a user last read a conversation', async () => {
    dynamo.on(GetCommand).resolves({ Item: { lastReadAt: '2026-12-09T09:46:00.000Z' } });

    await expect(repository.lastReadAt('alex', 'DM#alex#sarah')).resolves.toBe(
      '2026-12-09T09:46:00.000Z',
    );
  });

  it('returns null when the conversation was never read', async () => {
    dynamo.on(GetCommand).resolves({});

    await expect(repository.lastReadAt('alex', 'DM#alex#sarah')).resolves.toBeNull();
  });
});
