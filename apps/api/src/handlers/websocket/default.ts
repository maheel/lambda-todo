import { APIGatewayProxyHandler } from 'aws-lambda';

export const handler: APIGatewayProxyHandler = async (event) => {
  return {
    statusCode: 400,
    body: JSON.stringify({
      message: 'Unsupported route'
    })
  };
};
