import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { store } from './store/index';
import App from './App';
import './index.css';

// Display environment variables for debugging
console.log('Environment variables:');
console.log('VITE_WS_URL:', import.meta.env.VITE_WS_URL);
console.log('VITE_API_URL:', import.meta.env.VITE_API_URL);

ReactDOM.createRoot(document.getElementById('root')!).render(
  // Temporarily removing StrictMode which can cause double initialization issues with WebSockets
  // <React.StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  // </React.StrictMode>
);
