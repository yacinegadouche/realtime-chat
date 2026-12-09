import { documentClient, tableName } from '../config';
import { DynamoDbConversationRepository } from '../conversations/dynamodb-conversation-repository';
import { listConversations } from '../conversations/list-conversations';

export const handler = listConversations({
  conversations: new DynamoDbConversationRepository(documentClient, tableName()),
});
