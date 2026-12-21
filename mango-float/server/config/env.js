// File: server/config/env.js
// Purpose: Loads .env and exposes typed configuration values.

import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  malBaseUrl: process.env.MAL_BASE_URL || 'https://api.myanimelist.net/v2',
  malClientId: process.env.MAL_CLIENT_ID || '',
  pornhwadbApiKey: process.env.PORNHWADB_API_KEY || '',
  userAgent: process.env.APP_USER_AGENT || 'MangoFloat/1.0 (personal project)',
  checkCron: process.env.CHECK_CRON || '0 8 * * *',
  aiEnabled: process.env.AI_ENABLED !== 'false',
};