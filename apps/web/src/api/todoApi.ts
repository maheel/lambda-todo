import axios from 'axios';
import { TodoItem } from '../types/Todo';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const todoApi = axios.create({
  baseURL: API_URL
});

export const fetchTodos = async (): Promise<TodoItem[]> => {
  const response = await todoApi.get('/todos');
  return response.data;
};

export const fetchTodo = async (id: string): Promise<TodoItem> => {
  const response = await todoApi.get(`/todos/${id}`);
  return response.data;
};

export const createTodo = async (todo: Omit<TodoItem, 'id' | 'createdAt' | 'updatedAt'>): Promise<TodoItem> => {
  const response = await todoApi.post('/todos', todo);
  return response.data;
};

export const updateTodo = async (id: string, todo: Partial<TodoItem>): Promise<TodoItem> => {
  const response = await todoApi.put(`/todos/${id}`, todo);
  return response.data;
};

export const deleteTodo = async (id: string): Promise<void> => {
  await todoApi.delete(`/todos/${id}`);
};

export const fetchNotifications = async (todoId: string): Promise<any[]> => {
  const response = await todoApi.get(`/todos/${todoId}/notifications`);
  return response.data;
};
