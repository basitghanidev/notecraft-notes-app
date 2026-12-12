import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

if (import.meta.env?.VITE_API_URL) {
  window.__APP_API_URL__ = import.meta.env.VITE_API_URL;
}
if (import.meta.env?.VITE_SOCKET_URL) {
  window.__APP_SOCKET_URL__ = import.meta.env.VITE_SOCKET_URL;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
