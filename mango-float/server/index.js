// File: server/index.js
// Purpose: Server entry point; starts listening, schedules the daily update check, and logs unexpected errors instead of exiting.

import app from './app.js';
import { env } from './config/env.js';
import { startDailyCheck } from './jobs/dailyCheck.job.js';

process.on('unhandledRejection', (reason) => {
  console.error('[server] unhandled rejection:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('[server] uncaught exception:', error);
});

const server = app.listen(env.port, () => {
  console.log(`Mango Float API running on http://localhost:${env.port}`);
  startDailyCheck();
});

server.on('error', (error) => {
  const reason =
    error.code === 'EADDRINUSE'
      ? `port ${env.port} is already in use; close the other instance and try again`
      : `could not start: ${error.message}`;

  console.error(`[server] ${reason}`);
  process.exit(1);
});