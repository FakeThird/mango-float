// File: server/providers/pornhwadb.provider.js
// Purpose: Pornhwa DB adapter; maps adult series search results and details to the candidate shape (type pornhwa, adult).

import { env } from '../config/env.js';
import { PROVIDERS } from '../config/providers.js';
import { requestJson } from './http.js';
import { makeCandidate, toCount } from './candidate.js';

const KEY = 'pornhwadb';
const BASE_URL = PROVIDERS.pornhwadb.baseUrl;
const SITE_URL = 'https://pornhwadb.com';
const MAX_QUERY_LENGTH = 200;

const LIST_FIELDS = [
  'id',
  'title',
  'slug',
  'coverImage',
  'status',
  'orientation',
  'description',
  'artists',
  'authors',
  'creators',
  'releaseYear',
  'releaseMonth',
  'endYear',
  'endMonth',
  'genreTags',
  'averageRating',
  'totalRatings',
  'chapterCount',
  'totalChapters',
].join(',');

const DETAIL_FIELDS = `${LIST_FIELDS},alternativeTitles`;

const STATUSES = {
  'On Going': 'publishing',
  Completed: 'finished',
  Hiatus: 'hiatus',
};

const RATING_SCALE = 2;

const capitalize = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : '');
const authHeaders = () => ({ 'X-API-Key': env.pornhwadbApiKey });

function names(list) {
  return (Array.isArray(list) ? list : []).map((item) =>
    typeof item === 'string' ? item : (item?.name ?? item?.title ?? '')
  );
}

function mapSeries(series) {
  const authors = names(series.authors);
  const artists = names(series.artists);
  const creators = names(series.creators);

  const staff = [
    ...authors.map((name) => ({ name, role: 'Author' })),
    ...artists.map((name) => ({ name, role: 'Artist' })),
  ];

  if (staff.length === 0) {
    staff.push(...creators.map((name) => ({ name, role: 'Creator' })));
  }

  const averageRating = typeof series.averageRating === 'number' ? series.averageRating : 0;

  return makeCandidate(KEY, {
    providerId: series.id,
    url: SITE_URL,
    title: series.title,
    otherTitles: names(series.alternativeTitles),
    type: 'pornhwa',
    isAdult: true,
    author: (authors.length ? authors : creators).join(', '),
    staff,
    coverUrl: series.coverImage,
    synopsis: series.description,
    startDate: { year: series.releaseYear, month: series.releaseMonth },
    endDate: { year: series.endYear, month: series.endMonth },
    genres: names(series.genreTags),
    tags: [capitalize(series.orientation)],
    statistics: { score: averageRating * RATING_SCALE, scoredBy: series.totalRatings },
    publishStatus: STATUSES[series.status],
    totalChapters: series.status === 'Completed' ? series.totalChapters : 0,
    latestChapter: series.totalChapters,
  });
}

async function search(query, limit = 10) {
  const params = new URLSearchParams({
    search: query.slice(0, MAX_QUERY_LENGTH),
    limit: String(limit),
    fields: LIST_FIELDS,
  });

  const body = await requestJson(KEY, `${BASE_URL}/pornhwa?${params}`, { headers: authHeaders() });
  return (body.data ?? []).map(mapSeries);
}

async function details(id) {
  const params = new URLSearchParams({ fields: DETAIL_FIELDS });

  const body = await requestJson(KEY, `${BASE_URL}/pornhwa/${id}?${params}`, {
    headers: authHeaders(),
  });

  return mapSeries(body.data);
}

async function latestChapter(id) {
  const params = new URLSearchParams({ fields: 'id,totalChapters' });

  const body = await requestJson(KEY, `${BASE_URL}/pornhwa/${id}?${params}`, {
    headers: authHeaders(),
  });

  return { chapter: toCount(body.data?.totalChapters), url: SITE_URL };
}

export const pornhwadb = {
  key: KEY,
  label: PROVIDERS.pornhwadb.label,
  enabled: () => Boolean(env.pornhwadbApiKey),
  search,
  details,
  latestChapter,
};