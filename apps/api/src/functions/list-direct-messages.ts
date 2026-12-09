import { documentClient, tableName } from '../config';
import { DynamoDbMessageRepository } from '../messages/dynamodb-message-repository';
import { listDirectMessages } from '../messages/list-direct-messages';

export const handler = listDirectMessages({
  messages: new DynamoDbMessageRepository(documentClient, tableName()),
});
