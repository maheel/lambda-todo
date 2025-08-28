import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, ScanCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { TodoEvent } from '../models/events';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const OUTBOX_TABLE = process.env.OUTBOX_TABLE || '';

export async function saveToOutbox(event: TodoEvent): Promise<void> {
  console.log('Saving event to outbox:', event);
  console.log('Outbox table:', OUTBOX_TABLE);

  // Initialize with processed status as false
  // Using processedFlag as a string for DynamoDB indexing (since BOOL can't be used for keys)
  const eventWithStatus = {
    ...event,
    processed: false,
    processedFlag: 'false'
  };

  const command = new PutCommand({
    TableName: OUTBOX_TABLE,
    Item: eventWithStatus
  });

  console.log('Sending command:', command);
  const response = await docClient.send(command);

  console.log('Command response:', response);
}

/**
 * Get events from the outbox table, optionally filtered by processed status
 */
export async function getOutboxEvents(processed?: boolean, limit = 50): Promise<TodoEvent[]> {
  if (processed !== undefined) {
    // Use the GSI with processedFlag
    const processedValue = processed ? 'true' : 'false';
    const command = new QueryCommand({
      TableName: OUTBOX_TABLE,
      IndexName: 'ProcessedIndex',
      KeyConditionExpression: 'processedFlag = :processedFlag',
      ExpressionAttributeValues: {
        ':processedFlag': processedValue
      },
      Limit: limit,
      ScanIndexForward: false // Get newest first
    });

    const response = await docClient.send(command);
    return response.Items as TodoEvent[];
  } else {
    // Get all events without filtering by processed status
    const command = new ScanCommand({
      TableName: OUTBOX_TABLE,
      Limit: limit
    });

    const response = await docClient.send(command);
    return response.Items as TodoEvent[];
  }
}

/**
 * Get events for a specific entity
 */
export async function getEventsByEntityId(entityId: string, limit = 50): Promise<TodoEvent[]> {
  const command = new ScanCommand({
    TableName: OUTBOX_TABLE,
    Limit: limit,
    FilterExpression: 'contains(payload.id, :entityId)',
    ExpressionAttributeValues: {
      ':entityId': entityId
    }
  });

  const response = await docClient.send(command);
  return response.Items as TodoEvent[];
}
