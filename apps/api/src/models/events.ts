import { v4 as uuid } from 'uuid';

export enum EventType {
  TODO_CREATED = 'TODO_CREATED',
  TODO_UPDATED = 'TODO_UPDATED',
  TODO_DELETED = 'TODO_DELETED'
}

export interface TodoEvent {
  id: string;
  type: EventType;
  timestamp: number;
  payload: any;
  expiresAt?: number;
  processed?: boolean;
  processedAt?: number;
}

export function createTodoEvent(type: EventType, payload: any): TodoEvent {
  const now = Date.now();
  // TTL in 30 days (in seconds)
  const expiresAt = Math.floor((now + 30 * 24 * 60 * 60 * 1000) / 1000);

  // Ensure the id is a string and not undefined
  const eventId = uuid();
  console.log(`Creating ${type} event with ID: ${eventId}`);

  // Create a clean payload without circular references
  const cleanPayload = JSON.parse(JSON.stringify(payload));

  return {
    id: eventId,
    type,
    timestamp: now,
    payload: cleanPayload,
    expiresAt
  };
}
