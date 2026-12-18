// File: client/vite.config.js
// Purpose: Vite config; enables React and proxies /api requests to the Express server.

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});