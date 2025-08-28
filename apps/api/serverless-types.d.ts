declare namespace NodeJS {
  interface ProcessEnv {
    TODOS_TABLE: string;
    OUTBOX_TABLE: string;
    EVENT_BUS_NAME: string;
    NOTIFICATIONS_TABLE: string;
    CONNECTIONS_TABLE: string;
    WEBSOCKET_API_ID: string;
    STAGE: string;
  }
}
