import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { getNotificationsByEntityId } from '../services/notificationService';

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    const todoId = event.pathParameters?.id;

    if (!todoId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: 'Todo ID is required' })
      };
    }

    const notifications = await getNotificationsByEntityId(todoId);

    return {
      statusCode: 200,
      body: JSON.stringify(notifications)
    };
  } catch (error) {
    console.error('Error listing notifications:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Internal server error' })
    };
  }
};
