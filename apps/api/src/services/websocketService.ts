import { ApiGatewayManagementApiClient, PostToConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';

const ddbClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(ddbClient);

const CONNECTIONS_TABLE = process.env.CONNECTIONS_TABLE || '';

export interface WebSocketMessage {
  type: string;
  payload: any;
}

export const getApiGatewayClient = (domainName: string, stage: string): ApiGatewayManagementApiClient => {
  return new ApiGatewayManagementApiClient({
    endpoint: `https://${domainName}/${stage}`
  });
};

export const getAllConnections = async (): Promise<string[]> => {
  const result = await docClient.send(new ScanCommand({
    TableName: CONNECTIONS_TABLE,
    ProjectionExpression: 'connectionId'
  }));

  return (result.Items || []).map(item => item.connectionId as string);
};

export const getConnectionsByUserId = async (userId: string): Promise<string[]> => {
  const result = await docClient.send(new ScanCommand({
    TableName: CONNECTIONS_TABLE,
    FilterExpression: 'userId = :userId',
    ExpressionAttributeValues: {
      ':userId': userId
    },
    ProjectionExpression: 'connectionId'
  }));

  return (result.Items || []).map(item => item.connectionId as string);
};

export const sendMessageToConnection = async (
  client: ApiGatewayManagementApiClient,
  connectionId: string,
  message: WebSocketMessage
): Promise<void> => {
  try {
    await client.send(new PostToConnectionCommand({
      ConnectionId: connectionId,
      Data: Buffer.from(JSON.stringify(message))
    }));
  } catch (error: any) {
    if (error.name === 'GoneException') {
      // Connection is no longer valid, delete it from the database
      await docClient.send(new DeleteCommand({
        TableName: CONNECTIONS_TABLE,
        Key: { connectionId }
      }));
    } else {
      throw error;
    }
  }
};

export const broadcastMessage = async (
  domainName: string,
  stage: string,
  message: WebSocketMessage,
  userId?: string
): Promise<void> => {
  try {
    console.log(`Broadcasting message to ${userId ? `user ${userId}` : 'all users'}`);
    console.log('WebSocket endpoint:', `https://${domainName}/${stage}`);
    console.log('Message:', JSON.stringify(message));

    // Validate that we have a proper domain name and stage
    if (!domainName || domainName.includes('undefined')) {
      console.error('Invalid WebSocket domain name:', domainName);
      console.error('WEBSOCKET_API_ID env variable:', process.env.WEBSOCKET_API_ID);
      console.error('AWS_REGION env variable:', process.env.AWS_REGION);
      throw new Error('Invalid WebSocket domain name. Check WEBSOCKET_API_ID env variable.');
    }

    const client = getApiGatewayClient(domainName, stage);

    // Log all active connections for debugging
    const allConnections = await docClient.send(new ScanCommand({
      TableName: CONNECTIONS_TABLE
    }));
    console.log('All active connections:', JSON.stringify(allConnections.Items || [], null, 2));

    // Get connection IDs to send to
    const connectionIds = userId 
      ? await getConnectionsByUserId(userId)
      : await getAllConnections();

    console.log(`Found ${connectionIds.length} connections to send to:`, connectionIds);

    if (connectionIds.length === 0) {
      console.warn('No active connections found to broadcast message');
      return;
    }

    // Send message to each connection
    const sendPromises = connectionIds.map(connectionId => 
      sendMessageToConnection(client, connectionId, message)
        .then(() => console.log(`Successfully sent message to ${connectionId}`))
        .catch(error => {
          console.error(`Failed to send message to ${connectionId}:`, error);
          if (error.name === 'GoneException') {
            console.log(`Connection ${connectionId} is gone, will be removed from database`);
          } else if (error.name === 'NotFoundException') {
            console.log(`Connection ${connectionId} not found, may be invalid`);
          } else {
            console.error('Detailed error:', JSON.stringify(error, null, 2));
          }
        })
    );

    await Promise.all(sendPromises);
    console.log('Broadcast completed');
  } catch (error) {
    console.error('Error in broadcastMessage:', error);
    console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace');
    // Log the error but don't throw it to prevent notification saving failures
    // This way, even if broadcasting fails, the notification is still saved
  }
};
