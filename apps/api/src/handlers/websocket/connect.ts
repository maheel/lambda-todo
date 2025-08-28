import { APIGatewayProxyHandler } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const CONNECTIONS_TABLE = process.env.CONNECTIONS_TABLE || '';

export const handler: APIGatewayProxyHandler = async (event) => {
  const connectionId = event.requestContext.connectionId;
  console.log(`WebSocket connection established: ${connectionId}`);
  console.log('Connection event:', JSON.stringify(event, null, 2));

  // TTL: Connection expires after 2 hours (in seconds)
  const expiresAt = Math.floor(Date.now() / 1000) + 2 * 60 * 60;

  try {
    // Extract any query parameters from the event
    const queryParams = event.queryStringParameters || {};
    console.log('Connection query parameters:', queryParams);

    // Store userId from query parameters if available
    const userId = queryParams.userId;

    const connectionItem = {
      connectionId,
      timestamp: Date.now(),
      expiresAt,
      ...(userId ? { userId } : {})
    };

    console.log('Storing connection:', connectionItem);

    await docClient.send(new PutCommand({
      TableName: CONNECTIONS_TABLE,
      Item: connectionItem
    }));

    console.log(`Successfully stored connection ${connectionId} in DynamoDB`);

    return {
      statusCode: 200,
      body: 'Connected'
    };
  } catch (error) {
    console.error(`Error storing connection ${connectionId}:`, error);
    return {
      statusCode: 500,
      body: 'Failed to connect'
    };
  }
};
