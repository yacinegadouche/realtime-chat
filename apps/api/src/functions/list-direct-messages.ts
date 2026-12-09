import { documentClient, tableName } from '../config';
import { DynamoDbConversationRepository } from '../conversations/dynamodb-conversation-repository';
import { DynamoDbMessageRepository } from '../messages/dynamodb-message-repository';
import { listDirectMessages } from '../messages/list-direct-messages';

export const handler = listDirectMessages({
  messages: new DynamoDbMessageRepository(documentClient, tableName()),
  conversations: new DynamoDbConversationRepository(documentClient, tableName()),
});
