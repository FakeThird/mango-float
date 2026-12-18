// File: server/utils/mediaSchema.js
// Purpose: Media field constants, defaults, and validation for create and update.

import { randomUUID } from 'node:crypto';

export const TYPES = ['manga', 'manhwa', 'manhua', 'webtoon', 'novel', 'other'];
export const PUBLISH_STATUSES = ['publishing', 'finished', 'hiatus', 'unknown'];
export const READING_STATUSES = ['continuing', 'dropped', 'finished', 'not_started'];
export const SOURCES = ['bookmark', 'manual'];

const EDITABLE_FIELDS = [
  'malId',
  'title',
  'type',
  'author',
  'coverUrl',
  'publishStatus',
  'totalChapters',
  'currentChapter',
  'readingStatus',
  'rating',
  'starred',
  'bookmarkUrl',
  'source',
  'matched',
  'latestKnownChapter',
  'latestSourceUrl',
  'hasNewChapter',
  'lastChecked',
];

const DEFAULTS = {
  malId: null,
  title: '',
  type: 'manga',
  author: '',
  coverUrl: '',
  publishStatus: 'unknown',
  totalChapters: 0,
  currentChapter: 0,
  readingStatus: 'not_started',
  rating: 0,
  starred: false,
  bookmarkUrl: null,
  source: 'manual',
  matched: false,
  latestKnownChapter: 0,
  latestSourceUrl: null,
  hasNewChapter: false,
  lastChecked: null,
};

const isNonNegativeInt = (value) => Number.isInteger(value) && value >= 0;

const RULES = {
  malId: (v) => v === null || isNonNegativeInt(v),
  title: (v) => typeof v === 'string' && v.trim().length > 0,
  type: (v) => TYPES.includes(v),
  author: (v) => typeof v === 'string',
  coverUrl: (v) => typeof v === 'string',
  publishStatus: (v) => PUBLISH_STATUSES.includes(v),
  totalChapters: isNonNegativeInt,
  currentChapter: isNonNegativeInt,
  readingStatus: (v) => READING_STATUSES.includes(v),
  rating: (v) => Number.isInteger(v) && v >= 0 && v <= 10,
  starred: (v) => typeof v === 'boolean',
  bookmarkUrl: (v) => v === null || typeof v === 'string',
  source: (v) => SOURCES.includes(v),
  matched: (v) => typeof v === 'boolean',
  latestKnownChapter: isNonNegativeInt,
  latestSourceUrl: (v) => v === null || typeof v === 'string',
  hasNewChapter: (v) => typeof v === 'boolean',
  lastChecked: (v) => v === null || typeof v === 'string',
};

function pickEditable(input) {
  const picked = {};
  for (const key of EDITABLE_FIELDS) {
    if (key in input) picked[key] = input[key];
  }
  return picked;
}

function findErrors(fields) {
  return Object.keys(fields)
    .filter((key) => !RULES[key](fields[key]))
    .map((key) => `Invalid value for "${key}"`);
}

export function buildMedia(input) {
  const fields = { ...DEFAULTS, ...pickEditable(input) };
  const errors = findErrors(fields);
  if (errors.length) return { errors };

  return {
    media: {
      id: randomUUID(),
      ...fields,
      addedAt: new Date().toISOString(),
    },
  };
}

export function buildUpdate(input) {
  const fields = pickEditable(input);
  const errors = findErrors(fields);
  if (errors.length) return { errors };
  return { fields };
}