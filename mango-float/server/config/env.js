// File: server/config/env.js
// Purpose: Loads .env and exposes typed configuration values.

import 'dotenv/config';

export const env = {
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  jikanBaseUrl: process.env.JIKAN_BASE_URL || 'https://api.jikan.moe/v4',
  checkCron: process.env.CHECK_CRON || '0 8 * * *',
};