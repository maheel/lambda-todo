import { v4 as uuid } from 'uuid';

export enum NotificationType {
  TODO_CREATED = 'TODO_CREATED',
  TODO_UPDATED = 'TODO_UPDATED',
  TODO_DELETED = 'TODO_DELETED'
}

export interface Notification {
  id: string;
  type: NotificationType;
  entityId: string;
  message: string;
  timestamp: number;
  read: boolean;
  metadata?: Record<string, any>;
  expiresAt?: number;
}

export function createNotification(
  type: NotificationType,
  entityId: string,
  message: string,
  metadata?: Record<string, any>
): Notification {
  const now = Date.now();
  // TTL in 90 days (in seconds)
  const expiresAt = Math.floor((now + 90 * 24 * 60 * 60 * 1000) / 1000);

  return {
    id: uuid(),
    type,
    entityId,
    message,
    timestamp: now,
    read: false,
    metadata,
    expiresAt
  };
}
