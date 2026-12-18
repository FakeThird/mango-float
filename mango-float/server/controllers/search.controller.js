// File: server/controllers/search.controller.js
// Purpose: Handles MAL search and detail requests; maps MAL errors to HTTP responses.

import { searchManga, getMangaById, MalError } from '../services/mal.service.js';

const MIN_QUERY_LENGTH = 3;

function sendMalError(error, res) {
  if (!(error instanceof MalError)) throw error;
  const status = [404, 500].includes(error.status) ? error.status : 502;
  res.status(status).json({ error: error.message });
}

export async function search(req, res) {
  const query = String(req.query.q ?? '').trim();
  if (query.length < MIN_QUERY_LENGTH) {
    return res
      .status(400)
      .json({ error: `Query "q" must be at least ${MIN_QUERY_LENGTH} characters` });
  }

  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 25);

  try {
    res.json(await searchManga(query, limit));
  } catch (error) {
    sendMalError(error, res);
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
    sendMalError(error, res);
  }
}