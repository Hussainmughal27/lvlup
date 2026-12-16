import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './fonts';
import './index.css';
import { applyTheme, getTheme } from './utils/theme';

const theme = getTheme();
applyTheme(theme);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Fade the launch splash out once the first screen has painted.
const splash = document.getElementById('splash');
if (splash) {
  requestAnimationFrame(() =>
    setTimeout(() => {
      splash.classList.add('hide');
      setTimeout(() => splash.remove(), 400);
    }, 250)
  );
}
