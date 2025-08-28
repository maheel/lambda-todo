import { APIGatewayProxyHandler } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const CONNECTIONS_TABLE = process.env.CONNECTIONS_TABLE || '';

interface SubscribeEvent {
  action: string;
  data: {
    userId?: string;
  };
}

export const handler: APIGatewayProxyHandler = async (event) => {
  const connectionId = event.requestContext.connectionId;

  try {
    const body: SubscribeEvent = JSON.parse(event.body || '{}');

    console.log('Received subscribe event:', JSON.stringify(body));

    if (!body.data?.userId) {
      return {
        statusCode: 400,
        body: JSON.stringify({
          message: 'userId is required'
        })
      };
    }

    const userId = body.data.userId;

    // Get current connection info
    const getResult = await docClient.send(new GetCommand({
      TableName: CONNECTIONS_TABLE,
      Key: {
        connectionId
      }
    }));

    const connection = getResult.Item;

    if (!connection) {
      return {
        statusCode: 404,
        body: JSON.stringify({
          message: 'Connection not found'
        })
      };
    }

    // Update subscriptions list
    await docClient.send(new UpdateCommand({
      TableName: CONNECTIONS_TABLE,
      Key: {
        connectionId
      },
      UpdateExpression: 'SET userId = :userId',
      ExpressionAttributeValues: {
        ':userId': userId
      }
    }));

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Subscribed successfully',
        userId
      })
    };
  } catch (error) {
    console.error('Error subscribing:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: 'Failed to subscribe'
      })
    };
  }
};
