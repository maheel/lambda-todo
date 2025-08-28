import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
import { v4 as uuid } from 'uuid';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { createTodoEvent, EventType } from '../models/events';
import { saveToOutbox } from '../services/outboxService';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const TODOS_TABLE = process.env.TODOS_TABLE || '';

export interface TodoItem {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  createdAt: number;
  updatedAt: number;
}

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    if (!event.body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: 'Missing request body' })
      };
    }

    const { title, description } = JSON.parse(event.body);

    if (!title) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: 'Title is required' })
      };
    }

    const timestamp = Date.now();
    const todoId = uuid();

    const todo: TodoItem = {
      id: todoId,
      title,
      description: description || '',
      completed: false,
      createdAt: timestamp,
      updatedAt: timestamp
    };

    const command = new PutCommand({
      TableName: TODOS_TABLE,
      Item: todo
    });

    await docClient.send(command);

    // Create and save the event to outbox
    const todoEvent = createTodoEvent(EventType.TODO_CREATED, todo);

    console.log('ToDO Event:', todoEvent);
    await saveToOutbox(todoEvent);

    return {
      statusCode: 201,
      body: JSON.stringify(todo)
    };
  } catch (error) {
    console.error('Error creating todo:', error);

    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Internal server error' })
    };
  }
};