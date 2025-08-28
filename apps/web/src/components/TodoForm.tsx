import React, { useState, useEffect } from 'react';
import { 
  Box, 
  TextField, 
  Button, 
  Paper, 
  Typography,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControlLabel,
  Checkbox
} from '@mui/material';
import type { Todo } from '@acme/types';
import { useAppDispatch } from '../hooks/reduxHooks';
import { addTodo, updateTodo } from '../store/todoSlice';

interface TodoFormProps {
  todo?: Todo;
  open: boolean;
  onClose: () => void;
}

const TodoForm: React.FC<TodoFormProps> = ({ todo, open, onClose }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [completed, setCompleted] = useState(false);
  const [titleError, setTitleError] = useState('');

  const dispatch = useAppDispatch();
  const isEditing = !!todo;

  useEffect(() => {
    if (todo) {
      setTitle(todo.title);
      setDescription(todo.description || '');
      setCompleted(todo.completed);
    } else {
      resetForm();
    }
  }, [todo]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCompleted(false);
    setTitleError('');
  };

  const validateForm = () => {
    let isValid = true;

    if (!title.trim()) {
      setTitleError('Title is required');
      isValid = false;
    } else {
      setTitleError('');
    }

    return isValid;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    if (isEditing && todo) {
      dispatch(updateTodo({
        id: todo.id,
        changes: {
          title,
          description: description || undefined,
          completed
        }
      }));
    } else {
      dispatch(addTodo({
        title,
        description: description || undefined
      }));
    }

    resetForm();
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit}>
        <DialogTitle>{isEditing ? 'Edit Todo' : 'Add New Todo'}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Title"
            type="text"
            fullWidth
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={!!titleError}
            helperText={titleError}
            required
            variant="outlined"
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="Description"
            type="text"
            fullWidth
            multiline
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            variant="outlined"
            sx={{ mb: 2 }}
          />
          {isEditing && (
            <FormControlLabel
              control={
                <Checkbox
                  checked={completed}
                  onChange={(e) => setCompleted(e.target.checked)}
                  color="primary"
                />
              }
              label="Mark as completed"
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} color="inherit">
            Cancel
          </Button>
          <Button type="submit" color="primary" variant="contained">
            {isEditing ? 'Update' : 'Add'} Todo
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default TodoForm;
