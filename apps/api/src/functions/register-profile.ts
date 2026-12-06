import { documentClient, tableName } from '../config';
import { DynamoDbUserRepository } from '../users/dynamodb-user-repository';
import { registerProfile } from '../users/register-profile';

export const handler = registerProfile({
  users: new DynamoDbUserRepository(documentClient, tableName()),
  now: () => new Date(),
});
