import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Typography,
  Divider,
  CircularProgress,
  Box,
  IconButton,
  DialogActions,
  Button,
  Chip
} from '@mui/material';
import {
  Close as CloseIcon,
  Notifications as NotificationsIcon,
  NotificationsActive as NotificationsActiveIcon,
  Check as CheckIcon,
  Delete as DeleteIcon,
  Edit as EditIcon
} from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns';
import { fetchNotifications } from '../api/todoApi';
import { Notification } from '../types/Todo';

interface NotificationsListProps {
  todoId: string | null;
  open: boolean;
  onClose: () => void;
}

const NotificationsList: React.FC<NotificationsListProps> = ({ todoId, open, onClose }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadNotifications = async () => {
      if (!todoId || !open) return;

      setLoading(true);
      setError(null);

      try {
        const data = await fetchNotifications(todoId);
        setNotifications(data);
      } catch (err) {
        setError('Failed to load notifications');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadNotifications();
  }, [todoId, open]);

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'TODO_CREATED':
        return <NotificationsActiveIcon color="primary" />;
      case 'TODO_UPDATED':
        return <EditIcon color="info" />;
      case 'TODO_DELETED':
        return <DeleteIcon color="error" />;
      default:
        return <NotificationsIcon />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'TODO_CREATED':
        return 'primary';
      case 'TODO_UPDATED':
        return 'info';
      case 'TODO_DELETED':
        return 'error';
      default:
        return 'default';
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Typography variant="h6">Notifications</Typography>
          <IconButton edge="end" onClick={onClose} aria-label="close">
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>
      <Divider />
      <DialogContent>
        {loading ? (
          <Box display="flex" justifyContent="center" my={3}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Typography color="error" align="center" my={2}>
            {error}
          </Typography>
        ) : notifications.length === 0 ? (
          <Typography color="textSecondary" align="center" my={2}>
            No notifications found for this todo
          </Typography>
        ) : (
          <List>
            {notifications.map((notification) => (
              <React.Fragment key={notification.id}>
                <ListItem alignItems="flex-start">
                  <ListItemIcon>
                    {getNotificationIcon(notification.type)}
                  </ListItemIcon>
                  <ListItemText
                    primary={
                      <Box display="flex" alignItems="center" gap={1}>
                        <Typography variant="subtitle1">{notification.message}</Typography>
                        <Chip 
                          label={notification.type.replace('TODO_', '')} 
                          size="small" 
                          color={getNotificationColor(notification.type) as any}
                        />
                      </Box>
                    }
                    secondary={
                      <Typography variant="body2" color="textSecondary">
                        {formatDistanceToNow(notification.timestamp)} ago
                      </Typography>
                    }
                  />
                </ListItem>
                <Divider variant="inset" component="li" />
              </React.Fragment>
            ))}
          </List>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="primary">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default NotificationsList;
