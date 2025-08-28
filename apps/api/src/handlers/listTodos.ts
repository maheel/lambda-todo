import { APIGatewayProxyHandlerV2 } from 'aws-lambda';
import { ScanCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TODOS_TABLE } from '../lib/dynamo';

export const handler: APIGatewayProxyHandlerV2 = async () => {
  try {
    const res = await docClient.send(new ScanCommand({ TableName: TODOS_TABLE }));
    const items = (res.Items ?? []) as any[];
    items.sort((a, b) => (a.createdAt > b.createdAt ? -1 : 1));
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(items)
    };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ message: 'Internal server error' }) };
  }
};
