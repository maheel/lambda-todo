import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { Notification } from '../models/notification';
import { broadcastNotification } from '../handlers/broadcastNotification';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const NOTIFICATIONS_TABLE = process.env.NOTIFICATIONS_TABLE || '';

export async function saveNotification(notification: Notification): Promise<void> {
  console.log('Saving notification:', JSON.stringify(notification));
  // Save notification to DynamoDB
  const command = new PutCommand({
    TableName: NOTIFICATIONS_TABLE,
    Item: notification
  });

  await docClient.send(command);

  try {
    // After successfully saving to the database, broadcast the notification
    await broadcastNotification(notification);
    console.log(`Notification ${notification.id} saved and broadcast initiated`);
  } catch (broadcastError) {
    // Log the error but don't fail the operation - we've already saved the notification
    console.error(`Error broadcasting notification ${notification.id}:`, broadcastError);
    // The notification is still saved in the database even if broadcasting fails
  }
}

export async function getNotificationsByEntityId(entityId: string): Promise<Notification[]> {
  const command = new QueryCommand({
    TableName: NOTIFICATIONS_TABLE,
    IndexName: 'EntityIdIndex',
    KeyConditionExpression: 'entityId = :entityId',
    ExpressionAttributeValues: {
      ':entityId': entityId
    },
    ScanIndexForward: false // descending order (newest first)
  });

  const response = await docClient.send(command);
  return (response.Items as Notification[]) || [];
}
