// File: server/controllers/search.controller.js
// Purpose: Handles Jikan search and detail requests; maps Jikan errors to HTTP responses.

import { searchManga, getMangaById, JikanError } from '../services/jikan.service.js';

function sendJikanError(error, res) {
  if (!(error instanceof JikanError)) throw error;
  const status = error.status === 404 ? 404 : 502;
  res.status(status).json({ error: error.message });
}

export async function search(req, res) {
  const query = String(req.query.q ?? '').trim();
  if (!query) return res.status(400).json({ error: 'Query "q" is required' });

  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 25);

  try {
    res.json(await searchManga(query, limit));
  } catch (error) {
    sendJikanError(error, res);
  }
}

export async function detail(req, res) {
  const malId = Number(req.params.malId);
  if (!Number.isInteger(malId) || malId <= 0) {
    return res.status(400).json({ error: 'Invalid MAL id' });
  }

  try {
    res.json(await getMangaById(malId));
  } catch (error) {
    sendJikanError(error, res);
  }
}