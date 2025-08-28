import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addTodo, selectTodosError } from './todosSlice';
import type { AppDispatch } from '../../store';

export default function NewTodoForm() {
  const dispatch = useDispatch<AppDispatch>();
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const error = useSelector(selectTodosError);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await dispatch(addTodo({ title: title.trim(), description: description.trim() || undefined })).unwrap();
      setTitle('');
      setDescription('');
    } catch (e) {
      // error handled via slice
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="row" style={{ marginBottom: 12 }}>
        <input
          type="text"
          placeholder="What needs to be done?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Title"
        />
        <button className="primary" type="submit" disabled={submitting || !title.trim()}>
          {submitting ? 'Adding…' : 'Add Todo'}
        </button>
      </div>
      <div>
        <input
          type="text"
          placeholder="Optional description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          aria-label="Description"
        />
      </div>
      {error && <div style={{ color: '#ff6b6b', marginTop: 8 }}>Error: {error}</div>}
    </form>
  );
}
