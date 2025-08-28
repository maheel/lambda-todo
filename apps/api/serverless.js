const serverlessConfiguration = {
  service: 'todo-api',
  frameworkVersion: '3',
  useDotenv: true,
  plugins: ['serverless-esbuild', 'serverless-offline', 'serverless-dynamodb-local'],
  provider: {
    name: 'aws',
    runtime: 'nodejs18.x',
    region: 'ap-southeast-2',
    stage: '${opt:stage, "dev"}',
    environment: {
      TODOS_TABLE: '${self:service}-${self:provider.stage}-todos',
      OUTBOX_TABLE: '${self:service}-${self:provider.stage}-outbox',
      EVENT_BUS_NAME: '${self:service}-${self:provider.stage}-event-bus',
      NOTIFICATIONS_TABLE: '${self:service}-${self:provider.stage}-notifications',
      CONNECTIONS_TABLE: '${self:service}-${self:provider.stage}-connections',
      WEBSOCKET_API_ID: { Ref: 'WebsocketsApi' },
      STAGE: '${self:provider.stage}',
      KINESIS_STREAM_NAME: '${self:service}-${self:provider.stage}-outbox-kinesis-stream',
      LOG_LEVEL: 'DEBUG',
      NODE_OPTIONS: '--enable-source-maps'
    },
    logs: {
      restApi: true
    },
    httpApi: {
      cors: {
        allowedOrigins: ['*'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        maxAge: 86400
      }
    },
    websocketsApiRouteSelectionExpression: "$request.body.action",
    iamRoleStatements: [
      {
        Effect: 'Allow',
        Action: [
          'dynamodb:PutItem',
          'dynamodb:GetItem',
          'dynamodb:UpdateItem',
          'dynamodb:DeleteItem',
          'dynamodb:Scan'
        ],
        Resource: [
          { 'Fn::GetAtt': ['TodosTable', 'Arn'] },
          { 'Fn::GetAtt': ['OutboxTable', 'Arn'] }
        ]
      },
      {
        Effect: 'Allow',
        Action: [
          'kinesis:GetRecords',
          'kinesis:GetShardIterator',
          'kinesis:DescribeStream',
          'kinesis:ListShards',
          'kinesis:SubscribeToShard',
          'kinesis:DescribeStreamSummary'
        ],
        Resource: [
          { 'Fn::GetAtt': ['OutboxEventStream', 'Arn'] }
        ]
      },
      {
        Effect: 'Allow',
        Action: [
          'events:PutEvents'
        ],
        Resource: [
          { 'Fn::GetAtt': ['EventBus', 'Arn'] }
        ]
      },
      {
        Effect: 'Allow',
        Action: [
          'dynamodb:PutItem',
          'dynamodb:Query',
          'dynamodb:Scan'
        ],
        Resource: [
          { 'Fn::GetAtt': ['NotificationsTable', 'Arn'] },
          { 'Fn::Join': ['', [{ 'Fn::GetAtt': ['NotificationsTable', 'Arn'] }, '/index/*']] }
        ]
      },
      {
        Effect: 'Allow',
        Action: [
          'dynamodb:PutItem',
          'dynamodb:GetItem',
          'dynamodb:DeleteItem',
          'dynamodb:Query',
          'dynamodb:Scan'
        ],
        Resource: [
          { 'Fn::GetAtt': ['ConnectionsTable', 'Arn'] }
        ]
      },
      {
        Effect: 'Allow',
        Action: [
          'execute-api:ManageConnections'
        ],
        Resource: [
          { 'Fn::Sub': 'arn:aws:execute-api:${AWS::Region}:${AWS::AccountId}:${WebsocketsApi}/*' }
        ]
      }
    ]
  },
  functions: {
    listTodos: {
      handler: 'src/handlers/listTodos.handler',
      events: [{ httpApi: { method: 'GET', path: '/todos' } }]
    },
    listNotifications: {
      handler: 'src/handlers/listNotifications.handler',
      events: [{ httpApi: { method: 'GET', path: '/todos/{id}/notifications' } }]
    },
    listOutboxEvents: {
      handler: 'src/handlers/listOutboxEvents.handler',
      events: [{ httpApi: { method: 'GET', path: '/outbox' } }]
    },
    getTodo: {
      handler: 'src/handlers/getTodo.handler',
      events: [{ httpApi: { method: 'GET', path: '/todos/{id}' } }]
    },
    createTodo: {
      handler: 'src/handlers/createTodo.handler',
      events: [{ httpApi: { method: 'POST', path: '/todos' } }]
    },
    updateTodo: {
      handler: 'src/handlers/updateTodo.handler',
      events: [{ httpApi: { method: 'PUT', path: '/todos/{id}' } }]
    },
    deleteTodo: {
      handler: 'src/handlers/deleteTodo.handler',
      events: [{ httpApi: { method: 'DELETE', path: '/todos/{id}' } }]
    },
    processOutbox: {
      handler: 'src/handlers/processOutbox.handler',
      events: [
        {
          stream: {
            type: 'kinesis',
            arn: { 'Fn::GetAtt': ['OutboxEventStream', 'Arn'] },
            startingPosition: 'LATEST',
            batchSize: 100,
            maximumRetryAttempts: 3,
            enabled: true
          }
        }
      ]
    },
    processNotification: {
      handler: 'src/handlers/processNotification.handler',
      events: [
        {
          eventBridge: {
            eventBus: { 'Fn::GetAtt': ['EventBus', 'Arn'] },
            pattern: {
              source: ['todo-service']
            }
          }
        }
      ]
    },
    wsConnect: {
      handler: 'src/handlers/websocket/connect.handler',
      events: [
        {
          websocket: {
            route: '$connect'
          }
        }
      ]
    },
    wsDisconnect: {
      handler: 'src/handlers/websocket/disconnect.handler',
      events: [
        {
          websocket: {
            route: '$disconnect'
          }
        }
      ]
    },
    wsDefault: {
      handler: 'src/handlers/websocket/default.handler',
      events: [
        {
          websocket: {
            route: '$default'
          }
        }
      ]
    },
    wsSubscribe: {
      handler: 'src/handlers/websocket/subscribe.handler',
      events: [
        {
          websocket: {
            route: 'subscribe'
          }
        }
      ]
    },
    broadcastNotification: {
      handler: 'src/handlers/broadcastNotification.handler',
      events: [
        {
          eventBridge: {
            eventBus: { 'Fn::GetAtt': ['EventBus', 'Arn'] },
            pattern: {
              source: ['todo-service'],
              'detail-type': [
                'NOTIFICATION_CREATED'
              ]
            }
          }
        }
      ]
    }
  },
  package: {
    individually: true
  },
  custom: {
    esbuild: {
      bundle: true,
      minify: false,
      sourcemap: true,
      target: 'node18',
      platform: 'node',
      external: [],
      define: { 'require.resolve': undefined }
    },
    dynamodb: {
      stages: ['dev'],
      start: {
        port: 8000,
        inMemory: true,
        migrate: true,
        heapInitial: '200m',
        heapMax: '1g'
      }
    }
  },
  resources: {
    Resources: {
      TodosTable: {
        Type: 'AWS::DynamoDB::Table',
        Properties: {
          TableName: '${self:provider.environment.TODOS_TABLE}',
          AttributeDefinitions: [{ AttributeName: 'id', AttributeType: 'S' }],
          KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
          BillingMode: 'PAY_PER_REQUEST'
        }
      },
      OutboxEventStream: {
        Type: 'AWS::Kinesis::Stream',
        Properties: {
          Name: '${self:service}-${self:provider.stage}-outbox-kinesis-stream',
          ShardCount: 1,
          RetentionPeriodHours: 24,
          StreamModeDetails: {
            StreamMode: 'PROVISIONED'
          }
        }
      },
      OutboxTable: {
        Type: 'AWS::DynamoDB::Table',
        Properties: {
          TableName: '${self:provider.environment.OUTBOX_TABLE}',
          AttributeDefinitions: [
            { AttributeName: 'id', AttributeType: 'S' },
            { AttributeName: 'timestamp', AttributeType: 'N' },
            { AttributeName: 'processedFlag', AttributeType: 'S' }
          ],
          KeySchema: [
            { AttributeName: 'id', KeyType: 'HASH' },
            { AttributeName: 'timestamp', KeyType: 'RANGE' }
          ],
          GlobalSecondaryIndexes: [
            {
              IndexName: 'ProcessedIndex',
              KeySchema: [
                { AttributeName: 'processedFlag', KeyType: 'HASH' },
                { AttributeName: 'timestamp', KeyType: 'RANGE' }
              ],
              Projection: {
                ProjectionType: 'ALL'
              }
            }
          ],
          BillingMode: 'PAY_PER_REQUEST',
          TimeToLiveSpecification: {
            AttributeName: 'expiresAt',
            Enabled: true
          },
          KinesisStreamSpecification: {
            StreamArn: { 'Fn::GetAtt': ['OutboxEventStream', 'Arn'] }
          }
        }
      },
      EventBus: {
        Type: 'AWS::Events::EventBus',
        Properties: {
          Name: '${self:provider.environment.EVENT_BUS_NAME}'
        }
      },
      NotificationsTable: {
        Type: 'AWS::DynamoDB::Table',
        Properties: {
          TableName: '${self:provider.environment.NOTIFICATIONS_TABLE}',
          AttributeDefinitions: [
            { AttributeName: 'id', AttributeType: 'S' },
            { AttributeName: 'timestamp', AttributeType: 'N' },
            { AttributeName: 'entityId', AttributeType: 'S' }
          ],
          KeySchema: [
            { AttributeName: 'id', KeyType: 'HASH' },
            { AttributeName: 'timestamp', KeyType: 'RANGE' }
          ],
          GlobalSecondaryIndexes: [
            {
              IndexName: 'EntityIdIndex',
              KeySchema: [
                { AttributeName: 'entityId', KeyType: 'HASH' },
                { AttributeName: 'timestamp', KeyType: 'RANGE' }
              ],
              Projection: {
                ProjectionType: 'ALL'
              }
            }
          ],
          BillingMode: 'PAY_PER_REQUEST',
          TimeToLiveSpecification: {
            AttributeName: 'expiresAt',
            Enabled: true
          }
        }
      },
      ConnectionsTable: {
        Type: 'AWS::DynamoDB::Table',
        Properties: {
          TableName: '${self:provider.environment.CONNECTIONS_TABLE}',
          AttributeDefinitions: [
            { AttributeName: 'connectionId', AttributeType: 'S' }
          ],
          KeySchema: [
            { AttributeName: 'connectionId', KeyType: 'HASH' }
          ],
          BillingMode: 'PAY_PER_REQUEST',
          TimeToLiveSpecification: {
            AttributeName: 'expiresAt',
            Enabled: true
          }
        }
      }
    }
  }
};

module.exports = serverlessConfiguration;
