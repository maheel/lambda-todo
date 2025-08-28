import React, { useState } from 'react';
import { 
  Card, 
  CardContent, 
  Typography, 
  CardActions, 
  IconButton, 
  Checkbox, 
  Box, 
  Collapse,
  Chip,
  Button
} from '@mui/material';
import { 
  Delete as DeleteIcon, 
  Edit as EditIcon, 
  ExpandMore as ExpandMoreIcon,
  Notifications as NotificationsIcon
} from '@mui/icons-material';
import type { Todo } from '@acme/types';
import { formatDistanceToNow } from 'date-fns';
import { useAppDispatch } from '../hooks/reduxHooks';
import { deleteTodo, updateTodo } from '../store/todoSlice';

interface TodoItemProps {
  todo: Todo;
  onEdit: (id: string) => void;
  onShowNotifications: (id: string) => void;
}

const TodoItem: React.FC<TodoItemProps> = ({ todo, onEdit, onShowNotifications }) => {
  const [expanded, setExpanded] = useState(false);
  const dispatch = useAppDispatch();

  const handleToggleComplete = () => {
    dispatch(updateTodo({
      id: todo.id,
      changes: { completed: !todo.completed }
    }));
  };

  const handleDelete = () => {
    dispatch(deleteTodo(todo.id));
  };

  const handleExpandClick = () => {
    setExpanded(!expanded);
  };

  return (
    <Card sx={{ 
      mb: 2, 
      borderLeft: todo.completed ? '4px solid #43a047' : '4px solid #e53935',
      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.08)',
      transition: 'all 0.3s ease',
      '&:hover': {
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.12)'
      }
    }}>
      <CardContent sx={{ pb: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Checkbox 
            checked={todo.completed} 
            onChange={handleToggleComplete} 
            color="primary"
            sx={{ '& .MuiSvgIcon-root': { fontSize: 24 } }}
          />
          <Typography 
            variant="h6" 
            component="div"
            sx={{ 
              textDecoration: todo.completed ? 'line-through' : 'none',
              color: todo.completed ? 'rgba(0, 0, 0, 0.6)' : '#212121',
              fontWeight: 500,
              fontSize: '1.1rem'
            }}
          >
            {todo.title}
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Created {formatDistanceToNow(todo.createdAt)} ago
          </Typography>
          <Chip 
            label={todo.completed ? "Completed" : "Active"} 
            color={todo.completed ? "success" : "error"} 
            size="small" 
          />
        </Box>
      </CardContent>

      <CardActions disableSpacing>
        <IconButton onClick={() => onEdit(todo.id)}>
          <EditIcon />
        </IconButton>
        <IconButton onClick={handleDelete}>
          <DeleteIcon />
        </IconButton>
        <IconButton onClick={() => onShowNotifications(todo.id)}>
          <NotificationsIcon />
        </IconButton>
        <IconButton
          onClick={handleExpandClick}
          aria-expanded={expanded}
          aria-label="show more"
          sx={{
            transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
            marginLeft: 'auto',
            transition: (theme) => theme.transitions.create('transform', {
              duration: theme.transitions.duration.shortest,
            }),
          }}
        >
          <ExpandMoreIcon />
        </IconButton>
      </CardActions>

      <Collapse in={expanded} timeout="auto" unmountOnExit>
        <CardContent>
          <Typography paragraph>Description:</Typography>
          <Typography paragraph>
            {todo.description || 'No description provided.'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Last updated: {formatDistanceToNow(todo.updatedAt)} ago
          </Typography>
        </CardContent>
      </Collapse>
    </Card>
  );
};

export default TodoItem;
