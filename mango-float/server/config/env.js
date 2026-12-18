// File: server/config/env.js
// Purpose: Loads .env and exposes typed configuration values.

import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  malBaseUrl: process.env.MAL_BASE_URL || 'https://api.myanimelist.net/v2',
  malClientId: process.env.MAL_CLIENT_ID || '',
  checkCron: process.env.CHECK_CRON || '0 8 * * *',
};