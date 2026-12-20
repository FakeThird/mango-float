// File: server/jobs/dailyCheck.job.js
// Purpose: Schedules the daily update check and runs one at startup when the last run is older than six hours.

import cron from 'node-cron';
import { env } from '../config/env.js';
import { startUpdateCheck } from '../services/updateChecker.service.js';
import { getState } from '../services/updateState.service.js';

const STARTUP_MIN_INTERVAL_MS = 6 * 60 * 60 * 1000;

export async function startDailyCheck() {
  if (cron.validate(env.checkCron)) {
    cron.schedule(env.checkCron, () => startUpdateCheck('schedule'));
  } else {
    console.warn(`[updates] invalid CHECK_CRON "${env.checkCron}", the daily check is disabled`);
  }

  const { lastRun } = await getState();
  const lastRunAt = lastRun ? Date.parse(lastRun.at) : 0;

  if (Date.now() - lastRunAt > STARTUP_MIN_INTERVAL_MS) {
    startUpdateCheck('startup');
  } else {
    console.log('[updates] a recent check exists, the startup check is skipped');
  }
}