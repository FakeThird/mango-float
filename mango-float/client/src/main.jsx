// File: client/src/main.jsx
// Purpose: React entry point; loads global styles and mounts App.

import React from 'react';
import ReactDOM from 'react-dom/client';
import './styles/tokens.css';
import './styles/global.css';
import './styles/motion.css';
import App from './App.jsx';
import '@fontsource-variable/fredoka';
import '@fontsource-variable/nunito';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);