import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Todo } from '@acme/types';
import * as api from '../../api/client';
import type { RootState } from '../../store';

type Status = 'idle' | 'loading' | 'succeeded' | 'failed';

interface TodosState {
  items: Todo[];
  status: Status;
  error?: string;
}

const initialState: TodosState = {
  items: [],
  status: 'idle'
};

export const fetchTodos = createAsyncThunk('todos/fetchAll', async () => {
  return await api.fetchTodos();
});

export const addTodo = createAsyncThunk('todos/add', async (payload: { title: string; description?: string }) => {
  return await api.createTodo(payload);
});

const todosSlice = createSlice({
  name: 'todos',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTodos.pending, (state) => {
        state.status = 'loading';
        state.error = undefined;
      })
      .addCase(fetchTodos.fulfilled, (state, action: PayloadAction<Todo[]>) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchTodos.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message;
      })
      .addCase(addTodo.pending, (state) => {
        state.error = undefined;
      })
      .addCase(addTodo.fulfilled, (state, action: PayloadAction<Todo>) => {
        state.items.unshift(action.payload);
      })
      .addCase(addTodo.rejected, (state, action) => {
        state.error = action.error.message;
      });
  }
});

export const selectTodos = (state: RootState) => state.todos.items;
export const selectTodosStatus = (state: RootState) => state.todos.status;
export const selectTodosError = (state: RootState) => state.todos.error;

export default todosSlice.reducer;
