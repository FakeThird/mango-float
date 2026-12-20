// File: server/index.js
// Purpose: Server entry point; starts listening, starts the daily update check, and logs unexpected errors instead of exiting.

import app from './app.js';
import { env } from './config/env.js';
import { startDailyCheck } from './jobs/dailyCheck.job.js';

process.on('unhandledRejection', (reason) => {
  console.error('[server] unhandled rejection:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('[server] uncaught exception:', error);
});

app.listen(env.port, () => {
  console.log(`Mango Float API running on http://localhost:${env.port}`);

  startDailyCheck().catch((error) => {
    console.error('[updates] could not start the daily check:', error);
  });
});