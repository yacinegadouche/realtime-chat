import { ConditionalCheckFailedException, DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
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

  it('resets the unread count of an existing conversation only', async () => {
    dynamo.on(UpdateCommand).resolves({});

    await repository.markRead('sarah', 'DM#alex#sarah');

    expect(dynamo.commandCalls(UpdateCommand)[0]?.args[0].input).toMatchObject({
      Key: { PK: 'USER#sarah', SK: 'CONV#DM#alex#sarah' },
      UpdateExpression: 'SET unreadCount = :zero',
      ConditionExpression: 'attribute_exists(PK)',
    });
  });

  it('ignores a conversation that does not exist yet', async () => {
    dynamo
      .on(UpdateCommand)
      .rejects(new ConditionalCheckFailedException({ message: 'missing', $metadata: {} }));

    await expect(repository.markRead('sarah', 'DM#nobody#sarah')).resolves.toBeUndefined();
  });
});
