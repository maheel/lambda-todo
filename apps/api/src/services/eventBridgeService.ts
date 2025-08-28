import { EventBridgeClient, PutEventsCommand } from '@aws-sdk/client-eventbridge';
import { TodoEvent } from '../models/events';

const eventBridgeClient = new EventBridgeClient({});
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME || '';

export async function publishToEventBridge(event: TodoEvent): Promise<void> {
  // Log the event details to help with debugging
  console.log('Publishing event to EventBridge:', JSON.stringify(event, null, 2));

  // Ensure we have a valid payload
  const detail = event.payload ? 
    (typeof event.payload === 'string' ? JSON.parse(event.payload) : event.payload) : 
    event; // Use the entire event if payload is missing

  // Make sure we're sending a proper object, not just the default fallback
  if (!detail || Object.keys(detail).length === 0) {
    console.warn('Empty event detail, using the entire event object');
  }

  const command = new PutEventsCommand({
    Entries: [
      {
        EventBusName: EVENT_BUS_NAME,
        Source: 'todo-service',
        DetailType: event.type || 'UNKNOWN_EVENT', // Provide default if missing
        Detail: JSON.stringify(detail),
        // Only include Time if it's a valid date
        ...(event.timestamp && !isNaN(new Date(event.timestamp).getTime()) ? { Time: new Date(event.timestamp) } : {})
      }
    ]
  });

  const response = await eventBridgeClient.send(command);

  // Check for errors in the response
  if (response.FailedEntryCount && response.FailedEntryCount > 0) {
    console.error('Failed to publish EventBridge event:', JSON.stringify(response.Entries));
    throw new Error(`Failed to publish EventBridge event: ${response.Entries?.[0]?.ErrorMessage}`);
  } else {
    console.log('EventBridge Event published successfully:', JSON.stringify(response));
  }
}
