import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { getOutboxEvents, getEventsByEntityId } from '../services/outboxService';

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    const { processed, entityId, limit } = event.queryStringParameters || {};
    let parsedLimit = limit ? parseInt(limit, 10) : 50;

    // Cap the limit at a reasonable number
    if (parsedLimit > 100) parsedLimit = 100;

    let events;
    if (entityId) {
      // Get events for a specific entity
      events = await getEventsByEntityId(entityId, parsedLimit);
    } else {
      // Get all events, optionally filtered by processed status
      const processedFilter = processed !== undefined ? processed === 'true' : undefined;
      events = await getOutboxEvents(processedFilter, parsedLimit);
    }

    return {
      statusCode: 200,
      body: JSON.stringify(events)
    };
  } catch (error) {
    console.error('Error listing outbox events:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Internal server error' })
    };
  }
};
