// File: server/services/jikan.service.js
// Purpose: Calls the Jikan API and maps manga results to the media schema fields.

import { env } from '../config/env.js';
import { schedule } from './ratelimit.service.js';

const MAX_ATTEMPTS = 3;
const BACKOFF_MS = 1000;

const TYPE_MAP = {
  Manga: 'manga',
  'One-shot': 'manga',
  Doujinshi: 'manga',
  Manhwa: 'manhwa',
  Manhua: 'manhua',
  Novel: 'novel',
  'Light Novel': 'novel',
};

const PUBLISH_STATUS_MAP = {
  Finished: 'finished',
  Publishing: 'publishing',
  'On Hiatus': 'hiatus',
};

export class JikanError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'JikanError';
    this.status = status;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function shouldRetry(status) {
  return status === 429 || status >= 500;
}

async function request(path) {
  const url = `${env.jikanBaseUrl}${path}`;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const response = await schedule(() => fetch(url));

    if (response.ok) return response.json();

    if (shouldRetry(response.status) && attempt < MAX_ATTEMPTS) {
      await sleep(BACKOFF_MS * attempt);
      continue;
    }

    throw new JikanError(`Jikan request failed (${response.status})`, response.status);
  }

  throw new JikanError('Jikan request failed', 502);
}

function mapManga(item) {
  return {
    malId: item.mal_id,
    title: item.title_english || item.title,
    type: TYPE_MAP[item.type] ?? 'other',
    author: (item.authors ?? []).map((author) => author.name).join(', '),
    coverUrl: item.images?.jpg?.large_image_url || item.images?.jpg?.image_url || '',
    publishStatus: PUBLISH_STATUS_MAP[item.status] ?? 'unknown',
    totalChapters: item.chapters ?? 0,
    matched: true,
  };
}

export async function searchManga(query, limit = 10) {
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  const body = await request(`/manga?${params}`);
  return body.data.map(mapManga);
}

export async function getMangaById(malId) {
  const body = await request(`/manga/${malId}/full`);
  return mapManga(body.data);
}