import { documentClient, tableName } from '../config';
import { DynamoDbMessageRepository } from '../messages/dynamodb-message-repository';
import { sendDirectMessage } from '../messages/send-direct-message';
import { realtimeDependencies } from '../realtime/realtime-dependencies';
import { DynamoDbUserRepository } from '../users/dynamodb-user-repository';

export const handler = sendDirectMessage({
  ...realtimeDependencies(),
  users: new DynamoDbUserRepository(documentClient, tableName()),
  messages: new DynamoDbMessageRepository(documentClient, tableName()),
  now: () => new Date(),
  newId: () => crypto.randomUUID(),
});
