import type { Todo } from '@acme/types';

export type TodoItem = Todo;

export interface Notification {
  id: string;
  type: string;
  entityId: string;
  message: string;
  timestamp: number;
  read: boolean;
  metadata?: Record<string, any>;
}
