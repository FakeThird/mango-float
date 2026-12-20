// File: server/providers/mangaupdates.provider.js
// Purpose: MangaUpdates adapter; maps series search results and full details (with categories, authors, publications) to the candidate shape.

import { PROVIDERS } from '../config/providers.js';
import { requestJson } from './http.js';
import { makeCandidate, toCount } from './candidate.js';
import { resolveType } from './typeRules.js';

const KEY = 'mangaupdates';
const BASE_URL = PROVIDERS.mangaupdates.baseUrl;
const MAX_CATEGORIES = 30;
const ADULT_GENRES = ['adult', 'hentai'];

const BASE_TYPES = {
  Manga: 'manga',
  Manhwa: 'manhwa',
  Manhua: 'manhua',
  Novel: 'novel',
  Doujinshi: 'manga',
  OEL: 'manga',
};

function statusOf(record) {
  if (record.completed) return 'finished';

  const text = record.status ?? '';
  if (/hiatus/i.test(text)) return 'hiatus';
  if (/ongoing/i.test(text)) return 'publishing';

  return 'unknown';
}

function mapRecord(record) {
  const genres = (record.genres ?? []).map((entry) => entry.genre);
  const adult = genres.some((genre) => ADULT_GENRES.includes(genre.toLowerCase()));
  const authors = record.authors ?? [];
  const writers = authors.filter((entry) => entry.type === 'Author');
  const memberCount = Object.values(record.rank?.lists ?? {}).reduce(
    (sum, count) => sum + (Number(count) || 0),
    0
  );
  const categories = [...(record.categories ?? [])]
    .sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0))
    .slice(0, MAX_CATEGORIES)
    .map((entry) => entry.category);

  return makeCandidate(KEY, {
    providerId: record.series_id,
    url: record.url,
    title: record.title,
    otherTitles: (record.associated ?? []).map((entry) => entry.title),
    type: resolveType({ base: BASE_TYPES[record.type] ?? 'other', adult }),
    isAdult: adult,
    author: [...new Set((writers.length ? writers : authors).map((entry) => entry.name))].join(', '),
    staff: authors.map((entry) => ({ name: entry.name, role: entry.type })),
    coverUrl: record.image?.url?.original || record.image?.url?.thumb,
    synopsis: record.description,
    startDate: record.year,
    genres,
    tags: categories,
    serialization: (record.publications ?? []).map((entry) => entry.publication_name),
    statistics: {
      score: record.bayesian_rating,
      scoredBy: record.rating_votes,
      members: memberCount,
    },
    publishStatus: statusOf(record),
    totalChapters: record.completed ? record.latest_chapter : 0,
    latestChapter: record.latest_chapter,
  });
}

async function search(query, limit = 10) {
  const body = await requestJson(KEY, `${BASE_URL}/series/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ search: query, page: 1, perpage: limit }),
  });

    return (body.results ?? []).slice(0, limit).map((result) => mapRecord(result.record));
}

async function details(id) {
  const body = await requestJson(KEY, `${BASE_URL}/series/${id}`);
  return mapRecord(body);
}

async function latestChapter(id) {
  const body = await requestJson(KEY, `${BASE_URL}/series/${id}`);
  return { chapter: toCount(body.latest_chapter), url: body.url ?? '' };
}

export const mangaupdates = {
  key: KEY,
  label: PROVIDERS.mangaupdates.label,
  enabled: () => true,
  search,
  details,
  latestChapter,
};