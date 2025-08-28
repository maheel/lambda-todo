import React, { useState } from 'react';
import TodoList from './features/todos/TodoList';
import NewTodoForm from './components/TodoForm';
import NotificationBell from './components/NotificationBell';
import {Button, Container} from '@mui/material';
// import NotificationDebugger from './components/NotificationDebugger';

export default function App() {
  const [todoFormOpen, setTodoFormOpen] = useState(false);

  const handleOpenTodoForm = () => {
    setTodoFormOpen(true);
  };

  const handleCloseTodoForm = () => {
    setTodoFormOpen(false);
  };
// After importing other components, import the debugger component

  return (
    <div className="container">
      <div style={{ margin: '24px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>TODOs</h1>
          <div className="muted">Create new todos and see them listed below.</div>
        </div>
        <NotificationBell />
      </div>
      <div className="card" style={{ marginBottom: 16 }}>
        <Button 
          variant="contained" 
          color="primary" 
          onClick={handleOpenTodoForm}
        >
          Add New Todo
        </Button>
        <NewTodoForm open={todoFormOpen} onClose={handleCloseTodoForm} />
      </div>
      <div className="card">
        <TodoList />
      </div>
    </div>
  );
}
