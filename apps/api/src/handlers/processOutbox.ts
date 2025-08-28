import { KinesisStreamEvent, Context } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { TodoEvent } from '../models/events';
import { publishToEventBridge } from '../services/eventBridgeService';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const OUTBOX_TABLE = process.env.OUTBOX_TABLE || '';

/**
 * Convert a DynamoDB attribute to its JavaScript value
 */
function convertDynamoDBAttributeToValue(attribute: any): any {
  if (!attribute) return null;

  if (attribute.S !== undefined) return attribute.S;
  if (attribute.N !== undefined) return Number(attribute.N);
  if (attribute.BOOL !== undefined) return attribute.BOOL;
  if (attribute.NULL !== undefined) return null;
  if (attribute.M !== undefined) return convertDynamoDBMapToObject(attribute.M);
  if (attribute.L !== undefined) return attribute.L.map(convertDynamoDBAttributeToValue);

  // For any other format or if the attribute is already a regular value
  return attribute;
}

/**
 * Convert a DynamoDB map to a regular JavaScript object
 */
function convertDynamoDBMapToObject(map: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {};

  for (const key in map) {
    result[key] = convertDynamoDBAttributeToValue(map[key]);
  }

  return result;
}

export const handler = async (event: KinesisStreamEvent, context: Context): Promise<void> => {
  console.log(`Processing ${event.Records.length} Kinesis records`);

  try {
    const processPromises = event.Records.map(async (record) => {
      try {
        // Decode and parse the Kinesis record
        const payload = Buffer.from(record.kinesis.data, 'base64').toString('utf-8');
        console.log('Kinesis record payload:', payload);

        // Parse the payload
        let todoEvent: TodoEvent;

        try {
          // Parse as DynamoDB Stream record
          const dynamoDbRecord = JSON.parse(payload);

          // Check if this is a valid INSERT event
          if (dynamoDbRecord.eventName !== 'INSERT') {
            console.log(`Skipping non-INSERT event: ${dynamoDbRecord.eventName}`);
            return;
          }

          // Extract the actual TodoEvent from the payload field in NewImage
          if (!dynamoDbRecord.dynamodb?.NewImage?.payload) {
            console.log('No payload field found in DynamoDB record NewImage');
            console.log('Record content:', JSON.stringify(dynamoDbRecord, null, 2));
            return;
          }

          // Convert DynamoDB attribute values to regular JavaScript object
          const payloadValue = dynamoDbRecord.dynamodb.NewImage.payload;

          // Handle different DynamoDB attribute formats
          let eventData;
          if (payloadValue.S) {
            // If payload is stored as a string (S), parse it
            eventData = JSON.parse(payloadValue.S);
          } else if (payloadValue.M) {
            // If payload is stored as a map (M), convert it to a regular object
            eventData = convertDynamoDBMapToObject(payloadValue.M);
          } else {
            // If payload is already a parsed object
            eventData = payloadValue;
          }

          todoEvent = eventData as TodoEvent;

          // If todoEvent doesn't have an id, try to get it from the DynamoDB record
          if (!todoEvent.id && dynamoDbRecord.dynamodb.NewImage.id) {
            todoEvent.id = convertDynamoDBAttributeToValue(dynamoDbRecord.dynamodb.NewImage.id);
          }

          // If todoEvent doesn't have a timestamp, try to get it from the DynamoDB record
          if (!todoEvent.timestamp && dynamoDbRecord.dynamodb.NewImage.timestamp) {
            todoEvent.timestamp = convertDynamoDBAttributeToValue(dynamoDbRecord.dynamodb.NewImage.timestamp);
          }

          // If todoEvent doesn't have a type, try to get it from the DynamoDB record
          if (!todoEvent.type && dynamoDbRecord.dynamodb.NewImage.type) {
            todoEvent.type = convertDynamoDBAttributeToValue(dynamoDbRecord.dynamodb.NewImage.type);
          }

          console.log('Extracted todo event:', JSON.stringify(todoEvent, null, 2));
        } catch (error) {
          console.error('Failed to parse record:', error);
          console.log('Raw payload:', payload);
          return;
        }

        // Validate the TodoEvent
        if (!todoEvent || !todoEvent.id) {
          console.log('Invalid TodoEvent structure:', JSON.stringify(todoEvent, null, 2));
          return;
        }

        // Ensure todoEvent has a valid payload object
        if (!todoEvent.payload || typeof todoEvent.payload === 'undefined') {
          console.log('TodoEvent missing payload, attempting to use the event itself as payload');

          // Clone the event without circular references
          const eventCopy = JSON.parse(JSON.stringify(todoEvent));

          // Use a copy of the event itself as the payload if no payload exists
          todoEvent.payload = {
            id: eventCopy.id,
            type: eventCopy.type,
            // Include any other relevant fields from the record
            data: eventCopy,
            timestamp: eventCopy.timestamp
          };
        }

        console.log(`Processing todo event: ${todoEvent.id}, type: ${todoEvent.type}`);
        console.log(`Event payload: ${JSON.stringify(todoEvent.payload, null, 2)}`);

        // Publish event to EventBridge
        await publishToEventBridge(todoEvent);
        console.log(`Successfully published event ${todoEvent.id} to EventBridge`);

        // Mark the event as processed instead of deleting it
        const updateCommand = new UpdateCommand({
          TableName: OUTBOX_TABLE,
          Key: {
            id: todoEvent.id,
            timestamp: todoEvent.timestamp
          },
          UpdateExpression: 'SET #proc = :processed, processedFlag = :processedFlag, processedAt = :processedAt',
          ExpressionAttributeNames: {
            '#proc': 'processed'  // Using expression attribute name to avoid reserved keyword
          },
          ExpressionAttributeValues: {
            ':processed': true,
            ':processedFlag': 'true',
            ':processedAt': Date.now()
          },
          ReturnValues: 'UPDATED_NEW'
        });

        await docClient.send(updateCommand);
        console.log(`Successfully marked event ${todoEvent.id} as processed in outbox`);
      } catch (error) {
        console.error(`Error processing Kinesis record:`, error);
        console.error(`Record data:`, JSON.stringify({
          partitionKey: record.kinesis.partitionKey,
          sequenceNumber: record.kinesis.sequenceNumber,
          approximateArrivalTimestamp: record.kinesis.approximateArrivalTimestamp,
          dataLength: record.kinesis.data.length
        }));

        try {
          const rawData = Buffer.from(record.kinesis.data, 'base64').toString('utf-8');
          console.error('Raw record data (first 500 chars):', rawData.substring(0, 500));
        } catch (logError) {
          console.error('Failed to log raw data:', logError);
        }

        throw error; // Rethrowing to trigger Lambda retry
      }
    });

    await Promise.all(processPromises);
    console.log('Successfully processed all Kinesis records');
  } catch (error) {
    console.error('Error processing Kinesis stream events:', error);
    throw error;
  }
};
