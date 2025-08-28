import { EventBridgeEvent, Context } from 'aws-lambda';
import { NotificationType, createNotification } from '../models/notification';
import { saveNotification } from '../services/notificationService';
import { TodoItem } from './createTodo';
import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';

const eventBridgeClient = new EventBridgeClient({});
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME || '';

export const handler = async (
  event: EventBridgeEvent<string, any>,
  context: Context
): Promise<void> => {
  try {
    const { 'detail-type': detailType, detail } = event;
    const todoItem = detail as TodoItem;

    if (!todoItem || !todoItem.id) {
      console.error('Invalid event detail:', detail);
      return;
    }

    let notificationType: NotificationType;
    let message: string;

    switch (detailType) {
      case 'TODO_CREATED':
        notificationType = NotificationType.TODO_CREATED;
        message = `New todo created: "${todoItem.title}"`;
        break;
      case 'TODO_UPDATED':
        notificationType = NotificationType.TODO_UPDATED;
        message = `Todo updated: "${todoItem.title}"`;
        break;
      case 'TODO_DELETED':
        notificationType = NotificationType.TODO_DELETED;
        message = `Todo deleted: "${todoItem.title}"`;
        break;
      default:
        console.error('Unknown event type:', detailType);
        return;
    }

    const notification = createNotification(
      notificationType,
      todoItem.id,
      message,
      { todoItem }
    );

    // Save notification to the database and broadcast to connected clients
    await saveNotification(notification);
    console.log(`Notification created: ${notification.id} for todo: ${todoItem.id}`);
    // The saveNotification function now directly calls broadcastNotification
  } catch (error) {
    console.error('Error processing notification:', error);
    throw error;
  }
};
