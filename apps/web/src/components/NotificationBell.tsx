import React, { useState, useEffect, useRef } from 'react';
import {
  Badge,
  IconButton,
  Popover,
  List,
  ListItem,
  ListItemText,
  Typography,
  Divider,
  Box,
  Button,
  ListItemIcon,
  Paper
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  NotificationsActive as NotificationsActiveIcon,
  Check as CheckIcon,
  Delete as DeleteIcon,
  Edit as EditIcon,
  Add as AddIcon,
  MoreVert as MoreVertIcon
} from '@mui/icons-material';
import { formatDistanceToNow } from 'date-fns';
import { useAppDispatch, useAppSelector } from '../hooks/reduxHooks';
import { markAllAsRead, clearNotifications } from '../store/notificationSlice';
import { initWebSocket } from '../services/websocketService';
import { Notification } from '../types/Todo';

// Mock user ID - in a real app, this would come from auth
const USER_ID = 'user-1';

const NotificationBell: React.FC = () => {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const dispatch = useAppDispatch();
  const { items: notifications, unreadCount } = useAppSelector((state) => state.notifications);
  const bellRef = useRef<HTMLButtonElement>(null);
  const [bellAnimation, setBellAnimation] = useState(false);

  // Initialize WebSocket connection and provide connection status display
  const [connectionStatus, setConnectionStatus] = useState<string>('initializing');

  useEffect(() => {
    console.log('Initializing WebSocket in NotificationBell component');

    try {
      const ws = initWebSocket(USER_ID);

      // Update connection status when it changes
      const checkConnectionStatus = () => {
        const readyState = ws.readyState;
        let status = 'unknown';

        switch (readyState) {
          case 0: status = 'connecting'; break;
          case 1: status = 'connected'; break;
          case 2: status = 'closing'; break;
          case 3: status = 'disconnected'; break;
        }

        setConnectionStatus(status);
      };

      // Initial check
      checkConnectionStatus();

      // Check when connection opens or closes
      ws.addEventListener('open', checkConnectionStatus);
      ws.addEventListener('close', checkConnectionStatus);
      ws.addEventListener('error', () => setConnectionStatus('error'));

      // Set up interval to check connection status
      const interval = setInterval(checkConnectionStatus, 5000);

      return () => {
        console.log('Cleaning up WebSocket connection');
        clearInterval(interval);
        ws.removeEventListener('open', checkConnectionStatus);
        ws.removeEventListener('close', checkConnectionStatus);
        ws.close();
      };
    } catch (error) {
      console.error('Error initializing WebSocket:', error);
      setConnectionStatus('error');
      return () => {}; // Empty cleanup if initialization failed
    }
  }, []);

  // Animate bell when new notifications arrive
  useEffect(() => {
    if (unreadCount > 0) {
      setBellAnimation(true);
      const timeout = setTimeout(() => {
        setBellAnimation(false);
      }, 2000);

      return () => clearTimeout(timeout);
    }
  }, [unreadCount]);

  const handleBellClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleMarkAllAsRead = () => {
    dispatch(markAllAsRead());
  };

  const handleClearAll = () => {
    dispatch(clearNotifications());
    handleClose();
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'TODO_CREATED':
        return <AddIcon color="primary" />;
      case 'TODO_UPDATED':
        return <EditIcon color="info" />;
      case 'TODO_DELETED':
        return <DeleteIcon color="error" />;
      default:
        return <MoreVertIcon />;
    }
  };

  const open = Boolean(anchorEl);
  const id = open ? 'notification-popover' : undefined;

  // Get status color for WebSocket connection indicator
  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'connected': return 'green';
      case 'connecting': return 'orange';
      case 'error': return 'red';
      case 'disconnected': return 'grey';
      default: return 'grey';
    }
  };

  return (
    <>
      <Box sx={{ position: 'relative' }}>
        <Box 
          sx={{ 
            position: 'absolute', 
            top: -5, 
            left: -5, 
            width: 10, 
            height: 10, 
            borderRadius: '50%', 
            backgroundColor: getStatusColor(connectionStatus),
            border: '1px solid white',
            zIndex: 1
          }} 
          title={`WebSocket: ${connectionStatus}`}
        />
        <IconButton
          ref={bellRef}
          color="primary"
          onClick={handleBellClick}
          sx={{
            animation: bellAnimation
              ? 'ring 1s ease-in-out'
              : 'none',
            backgroundColor: 'rgba(25, 118, 210, 0.08)',
            '&:hover': {
              backgroundColor: 'rgba(25, 118, 210, 0.16)'
            },
            width: 48,
            height: 48,
          '@keyframes ring': {
            '0%': { transform: 'rotate(0)' },
            '5%': { transform: 'rotate(15deg)' },
            '10%': { transform: 'rotate(-15deg)' },
            '15%': { transform: 'rotate(15deg)' },
            '20%': { transform: 'rotate(-15deg)' },
            '25%': { transform: 'rotate(0)' },
            '100%': { transform: 'rotate(0)' }
          }
        }}
      >
        <Badge badgeContent={unreadCount} color="error">
          {unreadCount > 0 ? (
            <NotificationsActiveIcon />
          ) : (
            <NotificationsIcon />
          )}
        </Badge>
      </IconButton>

      <Popover
        id={id}
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        PaperProps={{
          sx: { width: 360, maxHeight: 500 }
        }}
      >
        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">Notifications</Typography>
          <Box>
            <Button size="small" onClick={handleMarkAllAsRead} startIcon={<CheckIcon />}>
              Mark all read
            </Button>
            <Button size="small" onClick={handleClearAll} startIcon={<DeleteIcon />} color="error">
              Clear
            </Button>
          </Box>
        </Box>

        <Divider />

        {notifications.length === 0 ? (
          <Box sx={{ p: 4, textAlign: 'center' }}>
            <Typography color="textSecondary">No notifications</Typography>
          </Box>
        ) : (
          <List sx={{ maxHeight: 400, overflow: 'auto' }}>
            {notifications.map((notification: Notification) => (
              <React.Fragment key={notification.id}>
                <ListItem
                  alignItems="flex-start"
                  sx={{
                    backgroundColor: notification.read ? 'inherit' : 'rgba(25, 118, 210, 0.08)',
                  }}
                >
                  <ListItemIcon>
                    {getNotificationIcon(notification.type)}
                  </ListItemIcon>
                  <ListItemText
                    primary={notification.message}
                    secondary={
                      <Typography variant="body2" color="text.secondary">
                        {formatDistanceToNow(notification.timestamp)} ago
                      </Typography>
                    }
                  />
                </ListItem>
                <Divider component="li" />
              </React.Fragment>
            ))}
          </List>
        )}
      </Popover>
      </Box>
    </>
  );
};

export default NotificationBell;
