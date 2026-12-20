// File: server/providers/mangadex.provider.js
// Purpose: MangaDex adapter; maps manga search results and details (with author, artist, cover, statistics) to the candidate shape.

import { PROVIDERS } from '../config/providers.js';
import { requestJson, ProviderError } from './http.js';
import { makeCandidate, toCount } from './candidate.js';
import { resolveType } from './typeRules.js';

const KEY = 'mangadex';
const BASE_URL = PROVIDERS.mangadex.baseUrl;

const INCLUDES = ['cover_art', 'author', 'artist'];
const CONTENT_RATINGS = ['safe', 'suggestive', 'erotica', 'pornographic'];
const ADULT_RATINGS = ['erotica', 'pornographic'];
const TAG_GROUPS = ['theme', 'format', 'content'];

const LANGUAGE_COUNTRIES = { ja: 'JP', ko: 'KR', zh: 'CN', 'zh-hk': 'CN', 'zh-ro': 'CN' };

const STATUSES = {
  ongoing: 'publishing',
  completed: 'finished',
  hiatus: 'hiatus',
};

const capitalize = (text) => (text ? text.charAt(0).toUpperCase() + text.slice(1) : '');

function localized(map) {
  return map?.en ?? Object.values(map ?? {})[0] ?? '';
}

function allTitles(attributes) {
  const alternatives = (attributes.altTitles ?? []).flatMap((entry) => Object.values(entry));
  return [...Object.values(attributes.title ?? {}), ...alternatives];
}

function withIncludes(params) {
  INCLUDES.forEach((include) => params.append('includes[]', include));
  return params;
}

function mapManga(manga, statistics = {}) {
  const attributes = manga.attributes ?? {};
  const relationships = manga.relationships ?? [];
  const tags = attributes.tags ?? [];

  const people = relationships
    .filter((entry) => entry.type === 'author' || entry.type === 'artist')
    .map((entry) => ({
      name: entry.attributes?.name,
      role: entry.type === 'author' ? 'Author' : 'Artist',
    }));
  const authors = people.filter((member) => member.role === 'Author');
  const coverFile = relationships.find((entry) => entry.type === 'cover_art')?.attributes?.fileName;
  const adult = ADULT_RATINGS.includes(attributes.contentRating);
  const lastChapter = toCount(attributes.lastChapter);
  const tagNames = (groups) =>
    tags
      .filter((tag) => groups.includes(tag.attributes?.group))
      .map((tag) => localized(tag.attributes?.name));

  return makeCandidate(KEY, {
    providerId: manga.id,
    url: `https://mangadex.org/title/${manga.id}`,
    title: localized(attributes.title),
    otherTitles: allTitles(attributes),
    type: resolveType({
      base: 'manga',
      country: LANGUAGE_COUNTRIES[attributes.originalLanguage],
      adult,
    }),
    isAdult: adult,
    author: [...new Set((authors.length ? authors : people).map((member) => member.name))].join(', '),
    staff: people,
    coverUrl: coverFile ? `https://uploads.mangadex.org/covers/${manga.id}/${coverFile}.512.jpg` : '',
    synopsis: localized(attributes.description),
    startDate: attributes.year,
    genres: tagNames(['genre']),
    tags: [...tagNames(TAG_GROUPS), capitalize(attributes.publicationDemographic)],
    statistics,
    publishStatus: STATUSES[attributes.status],
    totalChapters: attributes.status === 'completed' ? lastChapter : 0,
    latestChapter: lastChapter,
  });
}

async function fetchStatistics(id) {
  try {
    const body = await requestJson(KEY, `${BASE_URL}/statistics/manga/${id}`);
    const stats = body.statistics?.[id] ?? {};
    const votes = Object.values(stats.rating?.distribution ?? {}).reduce(
      (sum, count) => sum + (Number(count) || 0),
      0
    );

    return {
      score: stats.rating?.average ?? stats.rating?.bayesian,
      scoredBy: votes,
      members: stats.follows,
    };
  } catch (error) {
    if (error instanceof ProviderError) return {};
    throw error;
  }
}

async function search(query, limit = 10) {
  const params = withIncludes(new URLSearchParams({ title: query, limit: String(limit) }));
  CONTENT_RATINGS.forEach((rating) => params.append('contentRating[]', rating));
  params.append('order[relevance]', 'desc');

  const body = await requestJson(KEY, `${BASE_URL}/manga?${params}`);
  return (body.data ?? []).map((manga) => mapManga(manga));
}

async function details(id) {
  const params = withIncludes(new URLSearchParams());
  const body = await requestJson(KEY, `${BASE_URL}/manga/${id}?${params}`);
  const statistics = await fetchStatistics(id);

  return mapManga(body.data, statistics);
}

async function latestChapter(id) {
  const params = new URLSearchParams({ limit: '1' });
  params.append('translatedLanguage[]', 'en');
  params.append('order[chapter]', 'desc');
  CONTENT_RATINGS.forEach((rating) => params.append('contentRating[]', rating));

  const body = await requestJson(KEY, `${BASE_URL}/manga/${id}/feed?${params}`);

  return {
    chapter: toCount(body.data?.[0]?.attributes?.chapter),
    url: `https://mangadex.org/title/${id}`,
  };
}

export const mangadex = {
  key: KEY,
  label: PROVIDERS.mangadex.label,
  enabled: () => true,
  search,
  details,
  latestChapter,
};