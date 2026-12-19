// File: server/providers/candidate.js
// Purpose: Normalizes provider data into one candidate shape that respects the media schema limits; empty values mean no data.

import { TYPES, PUBLISH_STATUSES, STATISTIC_KEYS } from '../utils/mediaSchema.js';

const MAX_TEXT = 20000;
const MAX_ITEM = 300;
const MAX_ITEMS = 100;
const MAX_URL = 2000;
const DATE_PATTERN = /^\d{4}(-\d{2}(-\d{2})?)?$/;

const ENTITIES = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
  '&nbsp;': ' ',
};

function cleanLine(value, max = MAX_ITEM) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

export function cleanText(value) {
  if (typeof value !== 'string') return '';

  return value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(?:amp|lt|gt|quot|#39|#x27|nbsp);/g, (entity) => ENTITIES[entity])
    .replace(/\[Written by MAL Rewrite\]/gi, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, MAX_TEXT);
}

export function toCount(value) {
  const number = typeof value === 'string' ? parseInt(value, 10) : value;
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
}

export function uniqueList(list) {
  const seen = new Set();
  const result = [];

  for (const item of Array.isArray(list) ? list : []) {
    const text = cleanLine(item);
    const key = text.toLowerCase();

    if (text && !seen.has(key)) {
      seen.add(key);
      result.push(text);
    }

    if (result.length >= MAX_ITEMS) break;
  }

  return result;
}

export function normalizeDate(value) {
  if (value && typeof value === 'object') {
    const { year, month, day } = value;
    if (!Number.isInteger(year) || year <= 0) return null;

    const parts = [String(year).padStart(4, '0')];

    if (Number.isInteger(month) && month > 0) {
      parts.push(String(month).padStart(2, '0'));
      if (Number.isInteger(day) && day > 0) parts.push(String(day).padStart(2, '0'));
    }

    return parts.join('-');
  }

  const text = typeof value === 'number' ? String(value) : value;
  return typeof text === 'string' && DATE_PATTERN.test(text.trim()) ? text.trim() : null;
}

function normalizeStaff(list) {
  const seen = new Set();
  const result = [];

  for (const member of Array.isArray(list) ? list : []) {
    const name = cleanLine(member?.name);
    const role = cleanLine(member?.role);
    const key = `${name}|${role}`.toLowerCase();

    if (name && !seen.has(key)) {
      seen.add(key);
      result.push({ name, role });
    }

    if (result.length >= MAX_ITEMS) break;
  }

  return result;
}

function pickStatistics(statistics = {}) {
  const result = {};

  for (const key of STATISTIC_KEYS) {
    const value = statistics[key];

    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      result[key] = Math.round(value * 100) / 100;
    }
  }

  return result;
}

export function makeCandidate(provider, data) {
  const title = cleanLine(data.title);
  const type = TYPES.includes(data.type) ? data.type : 'other';

  return {
    provider,
    providerId: String(data.providerId),
    url: cleanLine(data.url, MAX_URL),
    title,
    otherTitles: uniqueList(data.otherTitles).filter(
      (other) => other.toLowerCase() !== title.toLowerCase()
    ),
    type,
    isAdult: Boolean(data.isAdult) || type === 'pornhwa',
    author: cleanLine(data.author, 500),
    staff: normalizeStaff(data.staff),
    coverUrl: cleanLine(data.coverUrl, MAX_URL),
    synopsis: cleanText(data.synopsis),
    background: cleanText(data.background),
    startDate: normalizeDate(data.startDate),
    endDate: normalizeDate(data.endDate),
    genres: uniqueList(data.genres),
    tags: uniqueList(data.tags),
    serialization: uniqueList(data.serialization),
    sourceMaterial: cleanLine(data.sourceMaterial, 100),
    statistics: pickStatistics(data.statistics),
    publishStatus: PUBLISH_STATUSES.includes(data.publishStatus) ? data.publishStatus : 'unknown',
    totalChapters: toCount(data.totalChapters),
    latestChapter: toCount(data.latestChapter),
  };
}