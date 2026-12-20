// File: server/utils/mediaSchema.js
// Purpose: Media field constants, defaults, validation, and normalization for create, update, and stored entries.

import { randomUUID } from 'node:crypto';

export const TYPES = ['manga', 'manhwa', 'manhua', 'webtoon', 'novel', 'pornhwa', 'other'];
export const PUBLISH_STATUSES = ['publishing', 'finished', 'hiatus', 'unknown'];
export const READING_STATUSES = ['continuing', 'dropped', 'finished', 'not_started'];
export const SOURCES = ['bookmark', 'manual'];
export const PROVIDER_KEYS = ['anilist', 'mangadex', 'mangaupdates', 'pornhwadb'];
export const STATISTIC_KEYS = ['score', 'rank', 'popularity', 'members', 'favourites', 'scoredBy'];

const MAX_TEXT = 20000;
const MAX_URL = 2000;
const MAX_LIST_ITEMS = 100;
const MAX_ITEM_LENGTH = 300;
const DATE_PATTERN = /^\d{4}(-\d{2}(-\d{2})?)?$/;

const EDITABLE_FIELDS = [
  'malId',
  'externalIds',
  'title',
  'otherTitles',
  'type',
  'isAdult',
  'author',
  'staff',
  'coverUrl',
  'synopsis',
  'background',
  'startDate',
  'endDate',
  'genres',
  'tags',
  'serialization',
  'sourceMaterial',
  'statistics',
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

export function createDefaults() {
  return {
    malId: null,
    externalIds: {},
    title: '',
    otherTitles: [],
    type: 'manga',
    isAdult: false,
    author: '',
    staff: [],
    coverUrl: '',
    synopsis: '',
    background: '',
    startDate: null,
    endDate: null,
    genres: [],
    tags: [],
    serialization: [],
    sourceMaterial: '',
    statistics: {},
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
}

export function applyDefaults(item) {
  return { ...createDefaults(), ...item };
}

const isNonNegativeInt = (value) => Number.isInteger(value) && value >= 0;
const isText = (value, max = MAX_ITEM_LENGTH) => typeof value === 'string' && value.length <= max;
const isDate = (value) => value === null || (typeof value === 'string' && DATE_PATTERN.test(value));
const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isStringList = (value) =>
  Array.isArray(value) &&
  value.length <= MAX_LIST_ITEMS &&
  value.every((item) => isText(item) && item.trim().length > 0);

const isStaffList = (value) =>
  Array.isArray(value) &&
  value.length <= MAX_LIST_ITEMS &&
  value.every(
    (member) =>
      isPlainObject(member) &&
      isText(member.name) &&
      member.name.trim().length > 0 &&
      isText(member.role)
  );

const isStatistics = (value) =>
  isPlainObject(value) &&
  Object.entries(value).every(
    ([key, stat]) =>
      STATISTIC_KEYS.includes(key) && (stat === null || (typeof stat === 'number' && Number.isFinite(stat)))
  );

const isExternalIds = (value) =>
  isPlainObject(value) &&
  Object.entries(value).every(
    ([key, id]) =>
      PROVIDER_KEYS.includes(key) && (id === null || typeof id === 'string' || Number.isInteger(id))
  );

const RULES = {
  malId: (v) => v === null || isNonNegativeInt(v),
  externalIds: isExternalIds,
  title: (v) => isText(v) && v.trim().length > 0,
  otherTitles: isStringList,
  type: (v) => TYPES.includes(v),
  isAdult: (v) => typeof v === 'boolean',
  author: (v) => isText(v, 500),
  staff: isStaffList,
  coverUrl: (v) => isText(v, MAX_URL),
  synopsis: (v) => isText(v, MAX_TEXT),
  background: (v) => isText(v, MAX_TEXT),
  startDate: isDate,
  endDate: isDate,
  genres: isStringList,
  tags: isStringList,
  serialization: isStringList,
  sourceMaterial: (v) => isText(v, 100),
  statistics: isStatistics,
  publishStatus: (v) => PUBLISH_STATUSES.includes(v),
  totalChapters: isNonNegativeInt,
  currentChapter: isNonNegativeInt,
  readingStatus: (v) => READING_STATUSES.includes(v),
  rating: (v) => Number.isInteger(v) && v >= 0 && v <= 10,
  starred: (v) => typeof v === 'boolean',
  bookmarkUrl: (v) => v === null || isText(v, MAX_URL),
  source: (v) => SOURCES.includes(v),
  matched: (v) => typeof v === 'boolean',
  latestKnownChapter: isNonNegativeInt,
  latestSourceUrl: (v) => v === null || isText(v, MAX_URL),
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

function enforceAdult(fields) {
  if (fields.type === 'pornhwa') fields.isAdult = true;
  return fields;
}

export function computeNewChapter(media) {
  return Boolean(media.starred) && media.latestKnownChapter > media.currentChapter;
}

export function buildMedia(input) {
  const fields = enforceAdult({ ...createDefaults(), ...pickEditable(input) });
  const errors = findErrors(fields);
  if (errors.length) return { errors };

  const media = {
    id: randomUUID(),
    ...fields,
    addedAt: new Date().toISOString(),
  };
  media.hasNewChapter = computeNewChapter(media);

  return { media };
}

export function buildUpdate(input) {
  const fields = enforceAdult(pickEditable(input));
  const errors = findErrors(fields);
  if (errors.length) return { errors };
  return { fields };
}