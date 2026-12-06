import { documentClient, tableName } from '../config';
import { DynamoDbConnectionRepository } from '../realtime/dynamodb-connection-repository';
import { listOnline } from '../realtime/list-online';

export const handler = listOnline({
  connections: new DynamoDbConnectionRepository(documentClient, tableName()),
});
