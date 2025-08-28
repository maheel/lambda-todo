import React, { useEffect, useState } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  CircularProgress, 
  Alert, 
  Fab,
  TextField,
  InputAdornment,
  Paper
} from '@mui/material';
import { Add as AddIcon, Search as SearchIcon } from '@mui/icons-material';
import TodoItem from './TodoItem';
import TodoForm from './TodoForm';
import NotificationsList from './NotificationsList';
import { useAppDispatch, useAppSelector } from '../hooks/reduxHooks';
import { fetchTodos } from '../store/todoSlice';
import type { Todo } from '@acme/types';

const TodoList: React.FC = () => {
  const dispatch = useAppDispatch();
  const { items, status, error } = useAppSelector(state => state.todos);

  const [formOpen, setFormOpen] = useState(false);
  const [selectedTodo, setSelectedTodo] = useState<Todo | undefined>(undefined);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [selectedTodoId, setSelectedTodoId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (status === 'idle') {
      dispatch(fetchTodos());
    }
  }, [status, dispatch]);

  const handleAddTodo = () => {
    setSelectedTodo(undefined);
    setFormOpen(true);
  };

  const handleEditTodo = (id: string) => {
    const todo = items.find(t => t.id === id);
    if (todo) {
      setSelectedTodo(todo);
      setFormOpen(true);
    }
  };

  const handleShowNotifications = (id: string) => {
    setSelectedTodoId(id);
    setNotificationsOpen(true);
  };

  const filteredTodos = items.filter(todo => 
    todo.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (todo.description?.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          My Todos
        </Typography>
        <Button 
          variant="contained" 
          startIcon={<AddIcon />}
          onClick={handleAddTodo}
        >
          Add Todo
        </Button>
      </Box>

      <Paper elevation={0} sx={{ p: 2, mb: 3, backgroundColor: '#f5f5f5' }}>
        <TextField
          fullWidth
          variant="outlined"
          placeholder="Search todos..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
        />
      </Paper>

      {status === 'loading' && (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {status === 'failed' && (
        <Alert 
          severity="error" 
          sx={{ 
            mb: 2, 
            border: '1px solid rgba(211, 47, 47, 0.2)',
            borderRadius: 2,
            fontWeight: 500,
            '& .MuiAlert-icon': {
              color: '#d32f2f'
            }
          }}
        >
          Error: {error}
        </Alert>
      )}

      {status === 'succeeded' && filteredTodos.length === 0 && (
        <Alert 
          severity="info" 
          sx={{ 
            mb: 2,
            border: '1px solid rgba(2, 136, 209, 0.2)',
            borderRadius: 2,
            fontWeight: 500,
            '& .MuiAlert-icon': {
              color: '#0288d1'
            }
          }}
        >
          {searchTerm ? 'No todos match your search.' : 'No todos yet. Create your first one!'}
        </Alert>
      )}

      {filteredTodos.map(todo => (
        <TodoItem 
          key={todo.id} 
          todo={todo} 
          onEdit={handleEditTodo} 
          onShowNotifications={handleShowNotifications} 
        />
      ))}

      <TodoForm 
        todo={selectedTodo} 
        open={formOpen} 
        onClose={() => setFormOpen(false)} 
      />

      <NotificationsList
        todoId={selectedTodoId}
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
      />

      <Fab 
        color="primary" 
        aria-label="add" 
        onClick={handleAddTodo}
        sx={{ 
          position: 'fixed', 
          bottom: 16, 
          right: 16 
        }}
      >
        <AddIcon />
      </Fab>
    </Box>
  );
};

export default TodoList;
