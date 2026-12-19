// File: server/config/providers.js
// Purpose: Provider order, labels, base URLs, and request limits; the order is the data priority (first wins).

import { env } from './env.js';

export const PROVIDER_ORDER = ['mal', 'anilist', 'mangadex', 'mangaupdates', 'pornhwadb'];

export const PROVIDERS = {
  mal: {
    label: 'MyAnimeList',
    baseUrl: env.malBaseUrl,
    limits: [
      { max: 3, windowMs: 1000 },
      { max: 60, windowMs: 60000 },
    ],
  },
  anilist: {
    label: 'AniList',
    baseUrl: 'https://graphql.anilist.co',
    limits: [
      { max: 2, windowMs: 1000 },
      { max: 30, windowMs: 60000 },
    ],
  },
  mangadex: {
    label: 'MangaDex',
    baseUrl: 'https://api.mangadex.org',
    limits: [{ max: 4, windowMs: 1000 }],
  },
  mangaupdates: {
    label: 'MangaUpdates',
    baseUrl: 'https://api.mangaupdates.com/v1',
    limits: [{ max: 2, windowMs: 1000 }],
  },
  pornhwadb: {
    label: 'Pornhwa DB',
    baseUrl: 'https://pornhwadb.com/api/v1',
    limits: [
      { max: 3, windowMs: 1000 },
      { max: 90, windowMs: 60000 },
    ],
  },
};