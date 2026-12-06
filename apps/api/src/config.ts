import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}`);
  }
  return value;
}

/** Created once per Lambda instance and reused across invocations. */
export const documentClient = DynamoDBDocumentClient.from(new DynamoDBClient());

export const tableName = (): string => requiredEnv('TABLE_NAME');
