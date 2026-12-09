import { documentClient, tableName } from '../config';
import { DynamoDbConversationRepository } from '../conversations/dynamodb-conversation-repository';
import { markConversationRead } from '../conversations/mark-conversation-read';

export const handler = markConversationRead({
  conversations: new DynamoDbConversationRepository(documentClient, tableName()),
});
