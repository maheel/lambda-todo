import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchTodos, selectTodos, selectTodosError, selectTodosStatus } from './todosSlice';
import type { AppDispatch } from '../../store';

export default function TodoList() {
  const dispatch = useDispatch<AppDispatch>();
  const todos = useSelector(selectTodos);
  const status = useSelector(selectTodosStatus);
  const error = useSelector(selectTodosError);

  React.useEffect(() => {
    dispatch(fetchTodos());
  }, [dispatch]);

  if (status === 'loading') {
    return <div>Loading todos…</div>;
  }
  if (status === 'failed') {
    return <div style={{ color: '#ff6b6b' }}>Error: {error}</div>;
  }
  if (todos.length === 0) {
    return <div className="muted">No todos yet. Create one above!</div>;
  }

  return (
    <ul>
      {todos.map((t) => (
        <li key={t.id}>
          <span className="badge">{t.completed ? 'Done' : 'Open'}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600 }}>{t.title}</div>
            {t.description && <div className="muted">{t.description}</div>}
          </div>
          <div className="muted" style={{ fontSize: 12 }}>{new Date(t.createdAt).toLocaleString()}</div>
        </li>
      ))}
    </ul>
  );
}
