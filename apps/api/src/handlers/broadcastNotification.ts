import { EventBridgeEvent, Context } from 'aws-lambda';
import { broadcastMessage } from '../services/websocketService';
import { Notification } from '../models/notification';

// Function that can be called directly from other services
export const broadcastNotification = async (notification: Notification): Promise<void> => {
  try {
    if (!notification || !notification.id) {
      console.error('Invalid notification:', notification);
      return;
    }

    console.log('Broadcasting notification:', JSON.stringify(notification, null, 2));

    const apiId = process.env.WEBSOCKET_API_ID || '';
    const stage = process.env.STAGE || 'dev';
    const region = process.env.AWS_REGION || 'ap-southeast-2'; // Use default region from config

    // Log environment variables for debugging
    console.log('WebSocket API environment variables:');
    console.log('WEBSOCKET_API_ID:', apiId);
    console.log('STAGE:', stage);
    console.log('AWS_REGION:', region);

    if (!apiId) {
      console.error('WEBSOCKET_API_ID environment variable is not set!');
      return; // Don't throw to prevent notification saving failures
    }

    const domainName = `${apiId}.execute-api.${region}.amazonaws.com`;
    console.log('WebSocket API domain name:', domainName);

    // Determine if we should broadcast to a specific user or all users
    // const userId = notification.entityId; // Use entityId as userId for targeted notifications
    const userId = "user-1"; // Use entityId as userId for targeted notifications

    console.log(`Broadcasting to ${userId ? `specific user: ${userId}` : 'all users'}`);

    // Broadcast notification to specific user if entityId exists
    // or to all connected clients if no entityId
    await broadcastMessage(
      domainName,
      stage,
      {
        type: 'NOTIFICATION',
        payload: notification
      },
      userId // Pass the entityId as userId for targeted broadcasts
    );

    console.log(`Notification ${notification.id} broadcasted successfully`);
  } catch (error) {
    console.error('Error broadcasting notification:', error);
    console.error('Stack trace:', error instanceof Error ? error.stack : 'No stack trace');
    // Log the error but don't throw it to prevent notification saving failures
  }
};

// Lambda handler for direct invocation or EventBridge events
export const handler = async (
  event: EventBridgeEvent<string, any> | { notification: Notification },
  context?: Context
): Promise<void> => {
  try {
    console.log('Received event:', JSON.stringify(event, null, 2));

    let notification: Notification;

    // Handle different event types
    if ('notification' in event) {
      // Direct invocation with notification object
      notification = event.notification;
    } else if ('detail' in event) {
      // EventBridge event
      const { 'detail-type': detailType, detail } = event;

      if (detailType !== 'NOTIFICATION_CREATED' || !detail) {
        console.error('Invalid EventBridge event:', event);
        return;
      }

      notification = detail as Notification;
    } else {
      console.error('Unknown event format:', event);
      return;
    }

    await broadcastNotification(notification);
  } catch (error) {
    console.error('Error in broadcast handler:', error);
    throw error;
  }
};
