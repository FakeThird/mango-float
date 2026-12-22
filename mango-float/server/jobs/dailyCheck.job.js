// File: server/jobs/dailyCheck.job.js
// Purpose: Schedules the daily update check from CHECK_CRON; no check runs at startup.

import cron from 'node-cron';
import { env } from '../config/env.js';
import { startUpdateCheck } from '../services/updateChecker.service.js';

export function startDailyCheck() {
  if (!cron.validate(env.checkCron)) {
    console.warn(`[updates] invalid CHECK_CRON "${env.checkCron}", the daily check is disabled`);
    return null;
  }

  console.log(`[updates] daily check scheduled (${env.checkCron})`);
  return cron.schedule(env.checkCron, () => startUpdateCheck('schedule'));
}