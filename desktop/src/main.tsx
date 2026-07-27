import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { useThemeStore } from '@/store/themeStore';
import './styles/global.css';
import './styles/pearl.css';
import './styles/glass.css';
import './styles/themes.css';
import './styles/desktop.css';

useThemeStore.getState().initTheme();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
