import ReconnectingWebSocket from 'reconnecting-websocket';
import { store } from '../store/index';
import { addNotification } from '../store/notificationSlice';
import type { Notification } from '../types/Todo';

let wsInstance: ReconnectingWebSocket | null = null;

// Get WebSocket URL from environment variables
const getWebSocketUrl = (): string => {
  const envUrl = import.meta.env.VITE_WS_URL;
  if (!envUrl) {
    console.warn('VITE_WS_URL environment variable is not set! Falling back to localhost.');
    return 'wss://localhost:3001';
  }
  return envUrl as string;
};

export interface WebSocketMessage {
  type: string;
  payload: any;
}

export const getWebSocketState = (): string => {
  if (!wsInstance) return 'NOT_INITIALIZED';

  const stateMap: Record<number, string> = {
    0: 'CONNECTING',
    1: 'OPEN',
    2: 'CLOSING',
    3: 'CLOSED'
  };

  return stateMap[wsInstance.readyState] || 'UNKNOWN';
};

export const initWebSocket = (userId: string): ReconnectingWebSocket => {
  // Close existing connection if it exists
  if (wsInstance) {
    console.log('Closing existing WebSocket connection');
    wsInstance.close();
    wsInstance = null;
  }

  const wsUrl = getWebSocketUrl();
  console.log(`Initializing WebSocket connection to: ${wsUrl}`);

  // Configure WebSocket options
  const options = {
    connectionTimeout: 5000,
    maxRetries: 10,
    debug: true
  };

  try {
    const ws = new ReconnectingWebSocket(wsUrl, [], options);

    // Connection opened
    ws.addEventListener('open', (event) => {
      console.log('WebSocket connected successfully!', event);
      console.log('WebSocket readyState:', getWebSocketState());

      // Subscribe to notifications
      try {
        const subscribeMessage = JSON.stringify({
          action: 'subscribe',
          data: { userId }
        });

        console.log('Sending subscribe message:', subscribeMessage);
        ws.send(subscribeMessage);
      } catch (error) {
        console.error('Error sending subscribe message:', error);
      }
    });

    // Message received
    ws.addEventListener('message', (event) => {
      console.log('Raw WebSocket message received:', event.data);

      try {
        const message: WebSocketMessage = JSON.parse(event.data);
        console.log('Parsed WebSocket message:', message);

        switch (message.type) {
          case 'NOTIFICATION':
            const notification = message.payload as Notification;
            console.log('Received notification:', notification);

            // Add notification to Redux store
            store.dispatch(addNotification(notification));
            break;

          default:
            console.log('Received unknown message type:', message.type);
        }
      } catch (error) {
        console.error('Error processing WebSocket message:', error);
        console.error('Raw message content:', event.data);
      }
    });

    // Connection closed
    ws.addEventListener('close', (event) => {
      console.log('WebSocket connection closed:', event.code, event.reason);
      console.log('WebSocket will automatically attempt to reconnect');
    });

    // Connection error
    ws.addEventListener('error', (event) => {
      console.error('WebSocket connection error:', event);
      console.error('Current WebSocket state:', getWebSocketState());
    });

    wsInstance = ws;
    return ws;
  } catch (error) {
    console.error('Error creating WebSocket instance:', error);
    throw error;
  }
};

export const closeWebSocket = (): void => {
  if (wsInstance) {
    console.log('Manually closing WebSocket connection');
    wsInstance.close();
    wsInstance = null;
  } else {
    console.log('No active WebSocket connection to close');
  }
};

// Helper function to check if WebSocket is connected
export const isWebSocketConnected = (): boolean => {
  return wsInstance !== null && wsInstance.readyState === WebSocket.OPEN;
};

// Helper function to send a message if connected
export const sendWebSocketMessage = (action: string, data: any): boolean => {
  if (!isWebSocketConnected()) {
    console.error('Cannot send message - WebSocket is not connected');
    return false;
  }

  try {
    const message = JSON.stringify({ action, data });
    wsInstance?.send(message);
    console.log('Message sent:', message);
    return true;
  } catch (error) {
    console.error('Error sending WebSocket message:', error);
    return false;
  }
};
