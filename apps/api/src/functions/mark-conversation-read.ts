import { documentClient, tableName } from '../config';
import { DynamoDbConversationRepository } from '../conversations/dynamodb-conversation-repository';
import { markConversationRead } from '../conversations/mark-conversation-read';
import { realtimeDependencies } from '../realtime/realtime-dependencies';

export const handler = markConversationRead({
  ...realtimeDependencies(),
  conversations: new DynamoDbConversationRepository(documentClient, tableName()),
  now: () => new Date(),
});
