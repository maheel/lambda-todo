import { APIGatewayProxyHandlerV2 } from 'aws-lambda';
import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TODOS_TABLE } from '../lib/dynamo';

export const handler: APIGatewayProxyHandlerV2 = async (event) => {
  try {
    const id = event.pathParameters?.id;
    if (!id) {
      return { statusCode: 400, body: JSON.stringify({ message: 'Missing id' }) };
    }
    if (!event.body) {
      return { statusCode: 400, body: JSON.stringify({ message: 'Missing body' }) };
    }
    const input = JSON.parse(event.body) as {
      title?: string;
      description?: string;
      completed?: boolean;
    };

    const expressions: string[] = [];
    const values: Record<string, any> = {};
    const names: Record<string, string> = {};
    const now = new Date().toISOString();

    if (typeof input.title === 'string') {
      names['#title'] = 'title';
      values[':title'] = input.title.trim();
      expressions.push('#title = :title');
    }
    if (typeof input.description === 'string') {
      names['#description'] = 'description';
      values[':description'] = input.description.trim();
      expressions.push('#description = :description');
    }
    if (typeof input.completed === 'boolean') {
      names['#completed'] = 'completed';
      values[':completed'] = input.completed;
      expressions.push('#completed = :completed');
    }
    names['#updatedAt'] = 'updatedAt';
    values[':updatedAt'] = now;
    expressions.push('#updatedAt = :updatedAt');

    if (expressions.length === 0) {
      return { statusCode: 400, body: JSON.stringify({ message: 'No valid fields supplied' }) };
    }

    const res = await docClient.send(
      new UpdateCommand({
        TableName: TODOS_TABLE,
        Key: { id },
        UpdateExpression: 'SET ' + expressions.join(', '),
        ExpressionAttributeValues: values,
        ExpressionAttributeNames: names,
        ReturnValues: 'ALL_NEW'
      })
    );

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(res.Attributes)
    };
  } catch (err) {
    console.error(err);
    return { statusCode: 500, body: JSON.stringify({ message: 'Internal server error' }) };
  }
};
