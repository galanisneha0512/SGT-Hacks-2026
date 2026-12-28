import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { applyThemeMode, getThemeMode } from './utils/clientStore.js';
import App from './App.jsx';
import './index.css';

// Apply saved Light/Dark theme before first render to avoid flash
applyThemeMode(getThemeMode());

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);
