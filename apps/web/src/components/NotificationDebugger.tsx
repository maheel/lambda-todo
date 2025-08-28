import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  Card, 
  CardContent, 
  Divider,
  List,
  ListItem,
  ListItemText
} from '@mui/material';
import { 
  initWebSocket, 
  closeWebSocket, 
  getWebSocketState, 
  sendWebSocketMessage 
} from '../services/websocketService';

const USER_ID = 'user-1';

const NotificationDebugger: React.FC = () => {
  const [status, setStatus] = useState('Not connected');
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    setLogs(prev => [`${new Date().toISOString().slice(11, 23)} - ${message}`, ...prev.slice(0, 9)]);
  };

  useEffect(() => {
    // Override console.log for WebSocket-related logs
    const originalConsoleLog = console.log;
    const originalConsoleError = console.error;

    console.log = (...args) => {
      originalConsoleLog(...args);
      if (args[0] && typeof args[0] === 'string' && 
          (args[0].includes('WebSocket') || args[0].includes('notification'))) {
        addLog(args.map(arg => 
          typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
        ).join(' '));
      }
    };

    console.error = (...args) => {
      originalConsoleError(...args);
      if (args[0] && typeof args[0] === 'string' && 
          (args[0].includes('WebSocket') || args[0].includes('notification'))) {
        addLog(`ERROR: ${args.map(arg => 
          typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
        ).join(' ')}`);
      }
    };

    return () => {
      console.log = originalConsoleLog;
      console.error = originalConsoleError;
    };
  }, []);

  const checkStatus = () => {
    const state = getWebSocketState();
    setStatus(state);
    addLog(`WebSocket state: ${state}`);
  };

  const connect = () => {
    try {
      addLog('Initializing WebSocket...');
      initWebSocket(USER_ID);
      checkStatus();
    } catch (error) {
      addLog(`Error initializing WebSocket: ${error}`);
    }
  };

  const disconnect = () => {
    addLog('Closing WebSocket...');
    closeWebSocket();
    checkStatus();
  };

  const testMessage = () => {
    addLog('Sending test message...');
    const success = sendWebSocketMessage('ping', { timestamp: Date.now() });
    addLog(`Message sent: ${success ? 'success' : 'failed'}`);
  };

  useEffect(() => {
    const interval = setInterval(checkStatus, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <Card variant="outlined" sx={{ mt: 3 }}>
      <CardContent>
        <Typography variant="h6" gutterBottom>WebSocket Debugger</Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Typography variant="body1" sx={{ mr: 2 }}>
            Status: 
          </Typography>
          <Box 
            component="span" 
            sx={{ 
              display: 'inline-block',
              px: 1.5,
              py: 0.5,
              borderRadius: 1,
              bgcolor: 
                status === 'OPEN' ? 'success.main' : 
                status === 'CONNECTING' ? 'warning.main' : 
                status === 'NOT_INITIALIZED' ? 'info.main' : 'error.main',
              color: 'white',
              fontSize: '0.875rem'
            }}
          >
            {status}
          </Box>
        </Box>

        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <Button variant="contained" size="small" onClick={connect}>
            Connect
          </Button>
          <Button variant="outlined" size="small" onClick={disconnect}>
            Disconnect
          </Button>
          <Button variant="outlined" size="small" onClick={testMessage}>
            Send Test Message
          </Button>
          <Button variant="outlined" size="small" onClick={checkStatus}>
            Check Status
          </Button>
        </Box>

        <Divider sx={{ my: 2 }} />

        <Typography variant="subtitle2" gutterBottom>Logs:</Typography>
        <Box sx={{ maxHeight: '200px', overflow: 'auto', bgcolor: '#f5f5f5', p: 1, borderRadius: 1 }}>
          <List dense>
            {logs.map((log, i) => (
              <ListItem key={i} disableGutters>
                <ListItemText 
                  primary={log} 
                  primaryTypographyProps={{ 
                    fontFamily: 'monospace', 
                    fontSize: '0.8rem',
                    color: log.includes('ERROR') ? 'error.main' : 'text.primary'
                  }} 
                />
              </ListItem>
            ))}
          </List>
        </Box>
      </CardContent>
    </Card>
  );
};

export default NotificationDebugger;
