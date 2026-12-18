// File: server/services/mal.service.js
// Purpose: Calls the official MAL API v2 and maps manga results to the media schema fields.

import { env } from '../config/env.js';
import { schedule } from './ratelimit.service.js';

const MAX_ATTEMPTS = 3;
const BACKOFF_MS = 1000;
const TIMEOUT_MS = 15000;
const FIELDS = 'alternative_titles,media_type,status,num_chapters,authors{first_name,last_name}';

const TYPE_MAP = {
  manga: 'manga',
  one_shot: 'manga',
  doujinshi: 'manga',
  oel: 'manga',
  manhwa: 'manhwa',
  manhua: 'manhua',
  novel: 'novel',
};

const PUBLISH_STATUS_MAP = {
  finished: 'finished',
  currently_publishing: 'publishing',
  on_hiatus: 'hiatus',
};

export class MalError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'MalError';
    this.status = status;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function shouldRetry(status) {
  return status === 429 || status >= 500;
}

async function request(path) {
  if (!env.malClientId) throw new MalError('MAL_CLIENT_ID is not set', 500);

  const url = `${env.malBaseUrl}${path}`;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    let response;

    try {
      response = await schedule(() =>
        fetch(url, {
          headers: { 'X-MAL-CLIENT-ID': env.malClientId },
          signal: AbortSignal.timeout(TIMEOUT_MS),
        })
      );
    } catch {
      if (attempt < MAX_ATTEMPTS) {
        await sleep(BACKOFF_MS * attempt);
        continue;
      }
      throw new MalError('MAL API unreachable', 502);
    }

    if (response.ok) return response.json();

    if (shouldRetry(response.status) && attempt < MAX_ATTEMPTS) {
      await sleep(BACKOFF_MS * attempt);
      continue;
    }

    throw new MalError(`MAL request failed (${response.status})`, response.status);
  }

  throw new MalError('MAL request failed', 502);
}

function formatAuthors(authors = []) {
  return authors
    .map((author) => `${author.node?.first_name ?? ''} ${author.node?.last_name ?? ''}`.trim())
    .filter(Boolean)
    .join(', ');
}

function mapManga(node) {
  return {
    malId: node.id,
    title: node.alternative_titles?.en || node.title,
    type: TYPE_MAP[node.media_type] ?? 'other',
    author: formatAuthors(node.authors),
    coverUrl: node.main_picture?.large || node.main_picture?.medium || '',
    publishStatus: PUBLISH_STATUS_MAP[node.status] ?? 'unknown',
    totalChapters: node.num_chapters ?? 0,
    matched: true,
  };
}

export async function searchManga(query, limit = 10) {
  const params = new URLSearchParams({ q: query, limit: String(limit), fields: FIELDS });
  const body = await request(`/manga?${params}`);
  return body.data.map((item) => mapManga(item.node));
}

export async function getMangaById(malId) {
  const params = new URLSearchParams({ fields: FIELDS });
  const body = await request(`/manga/${malId}?${params}`);
  return mapManga(body);
}