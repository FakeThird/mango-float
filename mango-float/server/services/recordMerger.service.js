// File: server/services/recordMerger.service.js
// Purpose: Merges candidates from several providers into one media record; the highest-priority provider with data wins each field.

import { PROVIDER_ORDER } from '../config/providers.js';
import { STATISTIC_KEYS, createDefaults } from '../utils/mediaSchema.js';

const TEXT_FIELDS = [
  'title',
  'author',
  'coverUrl',
  'synopsis',
  'background',
  'sourceMaterial',
  'startDate',
  'endDate',
];

const LIST_FIELDS = ['otherTitles', 'staff', 'genres', 'tags', 'serialization'];

const priorityOf = (candidate) => PROVIDER_ORDER.indexOf(candidate.provider);
const isFilledText = (value) => typeof value === 'string' && value.length > 0;
const isFilledList = (value) => Array.isArray(value) && value.length > 0;
const isPositive = (value) => typeof value === 'number' && value > 0;
const isKnown = (unknownValue) => (value) => Boolean(value) && value !== unknownValue;

export function mergeCandidates(list) {
  const candidates = [...list].sort((a, b) => priorityOf(a) - priorityOf(b));
  const fields = {};
  const fieldSources = {};

  function take(field, test) {
    const hit = candidates.find((candidate) => test(candidate[field]));
    if (!hit) return;

    fields[field] = hit[field];
    fieldSources[field] = hit.provider;
  }

  TEXT_FIELDS.forEach((field) => take(field, isFilledText));
  LIST_FIELDS.forEach((field) => take(field, isFilledList));
  take('type', isKnown('other'));
  take('publishStatus', isKnown('unknown'));
  take('totalChapters', isPositive);

  const latest = candidates.find((candidate) => isPositive(candidate.latestChapter));
  fields.latestKnownChapter = latest ? latest.latestChapter : (fields.totalChapters ?? 0);

  fields.isAdult = candidates.some((candidate) => candidate.isAdult);

  const statistics = {};

  for (const key of STATISTIC_KEYS) {
    const hit = candidates.find((candidate) => isPositive(candidate.statistics?.[key]));

    if (hit) {
      statistics[key] = hit.statistics[key];
      fieldSources[`statistics.${key}`] = hit.provider;
    }
  }

  fields.statistics = statistics;

  const externalIds = {};

  for (const candidate of candidates) {
    if (candidate.provider === 'mal') fields.malId = Number(candidate.providerId);
    else externalIds[candidate.provider] = candidate.providerId;
  }

  fields.externalIds = externalIds;

  const mainTitle = (fields.title ?? '').toLowerCase();
  fields.otherTitles = (fields.otherTitles ?? []).filter((title) => title.toLowerCase() !== mainTitle);
  fields.matched = true;

  return { fields: { ...createDefaults(), ...fields }, fieldSources };
}