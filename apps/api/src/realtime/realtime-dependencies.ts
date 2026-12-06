import { documentClient, tableName, websocketClient } from '../config';
import { ApiGatewayBroadcaster } from './broadcaster';
import { DynamoDbConnectionRepository } from './dynamodb-connection-repository';

/** Wires the real connection store and broadcaster, shared by the WebSocket functions. */
export function realtimeDependencies() {
  const connections = new DynamoDbConnectionRepository(documentClient, tableName());
  const broadcaster = new ApiGatewayBroadcaster(websocketClient(), (connection) =>
    connections.remove(connection),
  );
  return { connections, broadcaster };
}
