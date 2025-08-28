import type { Todo } from '@acme/types';
import axios from 'axios';

const API_URL = (import.meta.env?.VITE_API_URL as string) || 'http://localhost:3000';

const api = axios.create({
  baseURL: API_URL
});

export const updateTodo = async (id: string, todo: Partial<Todo>): Promise<Todo> => {
  const response = await api.put(`/todos/${id}`, todo);
  return response.data;
};

export const deleteTodo = async (id: string): Promise<void> => {
  await api.delete(`/todos/${id}`);
};

export const fetchNotifications = async (todoId: string): Promise<any[]> => {
  const response = await api.get(`/todos/${todoId}/notifications`);
  return response.data;
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

export async function fetchTodos(): Promise<Todo[]> {
  const res = await fetch(`${API_BASE_URL}/todos`, { headers: { 'Content-Type': 'application/json' } });
  if (!res.ok) {
    throw new Error(`Failed to fetch todos: ${res.status}`);
  }
  return res.json();
}

export async function createTodo(data: { title: string; description?: string }): Promise<Todo> {
  const res = await fetch(`${API_BASE_URL}/todos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to create todo: ${res.status} ${text}`);
  }
  return res.json();
}
