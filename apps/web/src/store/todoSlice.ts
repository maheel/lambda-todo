import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import type { Todo } from '@acme/types';
import * as api from '../api/client';

type Status = 'idle' | 'loading' | 'succeeded' | 'failed';

interface TodosState {
  items: Todo[];
  status: Status;
  error: string | null;
}

const initialState: TodosState = {
  items: [],
  status: 'idle',
  error: null
};

export const fetchTodos = createAsyncThunk(
  'todos/fetchTodos',
  async () => {
    return await api.fetchTodos();
  }
);

export const addTodo = createAsyncThunk(
  'todos/addTodo',
  async (todo: { title: string; description?: string }) => {
    // Use type assertion to avoid TypeScript error
    return await api.createTodo({ 
      ...todo, 
      completed: false 
    } as any);
  }
);

export const updateTodo = createAsyncThunk(
  'todos/updateTodo',
  async ({ id, changes }: { id: string; changes: Partial<Todo> }) => {
    return await api.updateTodo(id, changes);
  }
);

export const deleteTodo = createAsyncThunk(
  'todos/deleteTodo',
  async (id: string) => {
    await api.deleteTodo(id);
    return id;
  }
);

const todosSlice = createSlice({
  name: 'todos',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Fetch todos
      .addCase(fetchTodos.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchTodos.fulfilled, (state, action: PayloadAction<Todo[]>) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchTodos.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message || 'Failed to fetch todos';
      })
      // Add todo
      .addCase(addTodo.fulfilled, (state, action: PayloadAction<Todo>) => {
        state.items.push(action.payload);
      })
      // Update todo
      .addCase(updateTodo.fulfilled, (state, action: PayloadAction<Todo>) => {
        const index = state.items.findIndex(todo => todo.id === action.payload.id);
        if (index !== -1) {
          state.items[index] = action.payload;
        }
      })
      // Delete todo
      .addCase(deleteTodo.fulfilled, (state, action: PayloadAction<string>) => {
        state.items = state.items.filter(todo => todo.id !== action.payload);
      });
  }
});

export default todosSlice.reducer;
