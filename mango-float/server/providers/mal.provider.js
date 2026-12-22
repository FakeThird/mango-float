// File: server/providers/mal.provider.js
// Purpose: MyAnimeList API v2 adapter; maps manga search results and full details to the candidate shape.

import { env } from '../config/env.js';
import { PROVIDERS } from '../config/providers.js';
import { requestJson } from './http.js';
import { makeCandidate } from './candidate.js';
import { hasAdultGenre, resolveType } from './typeRules.js';

const KEY = 'mal';
const MIN_QUERY_LENGTH = 3;

const SEARCH_FIELDS = [
  'alternative_titles',
  'start_date',
  'end_date',
  'synopsis',
  'mean',
  'rank',
  'popularity',
  'num_list_users',
  'num_scoring_users',
  'nsfw',
  'genres',
  'media_type',
  'status',
  'num_chapters',
  'authors{first_name,last_name}',
].join(',');

const DETAIL_FIELDS = `${SEARCH_FIELDS},background,serialization{name}`;

const BASE_TYPES = {
  manga: 'manga',
  one_shot: 'manga',
  doujinshi: 'manga',
  oel: 'manga',
  manhwa: 'manhwa',
  manhua: 'manhua',
  novel: 'novel',
  light_novel: 'novel',
};

const STATUSES = {
  finished: 'finished',
  currently_publishing: 'publishing',
  on_hiatus: 'hiatus',
};

const fullName = (person) => `${person?.first_name ?? ''} ${person?.last_name ?? ''}`.trim();
const authHeaders = () => ({ 'X-MAL-CLIENT-ID': env.malClientId });

function mapNode(node) {
  const staff = (node.authors ?? []).map((entry) => ({
    name: fullName(entry.node),
    role: entry.role ?? '',
  }));
  const alternatives = node.alternative_titles ?? {};
  const genreNames = (node.genres ?? []).map((genre) => genre.name);
  const adult = node.nsfw === 'black' || hasAdultGenre(genreNames);

  return makeCandidate(KEY, {
    providerId: node.id,
    url: `https://myanimelist.net/manga/${node.id}`,
    title: alternatives.en || node.title,
    otherTitles: [node.title, ...(alternatives.synonyms ?? []), alternatives.ja],
    type: resolveType({ base: BASE_TYPES[node.media_type] ?? 'other', adult }),
    isAdult: adult,
    author: [...new Set(staff.map((member) => member.name))].join(', '),
    staff,
    coverUrl: node.main_picture?.large || node.main_picture?.medium,
    synopsis: node.synopsis,
    background: node.background,
    startDate: node.start_date,
    endDate: node.end_date,
    genres: genreNames,
    serialization: (node.serialization ?? []).map((entry) => entry.node?.name),
    statistics: {
      score: node.mean,
      rank: node.rank,
      popularity: node.popularity,
      members: node.num_list_users,
      scoredBy: node.num_scoring_users,
    },
    publishStatus: STATUSES[node.status],
    totalChapters: node.num_chapters,
  });
}

async function search(query, limit = 10) {
  if (query.trim().length < MIN_QUERY_LENGTH) return [];

  const params = new URLSearchParams({
    q: query.trim(),
    limit: String(limit),
    nsfw: 'true',
    fields: SEARCH_FIELDS,
  });

  const body = await requestJson(KEY, `${PROVIDERS.mal.baseUrl}/manga?${params}`, {
    headers: authHeaders(),
  });

  return (body.data ?? []).map((item) => mapNode(item.node));
}

async function details(id) {
  const params = new URLSearchParams({ fields: DETAIL_FIELDS });

  const body = await requestJson(KEY, `${PROVIDERS.mal.baseUrl}/manga/${id}?${params}`, {
    headers: authHeaders(),
  });

  return mapNode(body);
}

export const mal = {
  key: KEY,
  label: PROVIDERS.mal.label,
  enabled: () => Boolean(env.malClientId),
  search,
  details,
};