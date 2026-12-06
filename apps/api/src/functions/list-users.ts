import { documentClient, tableName } from '../config';
import { DynamoDbUserRepository } from '../users/dynamodb-user-repository';
import { listUsers } from '../users/list-users';

export const handler = listUsers({
  users: new DynamoDbUserRepository(documentClient, tableName()),
});
