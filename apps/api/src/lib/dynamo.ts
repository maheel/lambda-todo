import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

const isOffline = process.env.IS_OFFLINE === 'true' || process.env.IS_OFFLINE === '1';

const ddbClient = new DynamoDBClient(
  isOffline
    ? { region: 'localhost', endpoint: 'http://localhost:8000' }
    : {}
);

export const docClient = DynamoDBDocumentClient.from(ddbClient);

export const TODOS_TABLE = process.env.TODOS_TABLE as string;
