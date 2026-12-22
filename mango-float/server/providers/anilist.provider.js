// File: server/providers/anilist.provider.js
// Purpose: AniList GraphQL adapter; maps manga search results and full details (with staff) to the candidate shape.

import { PROVIDERS } from '../config/providers.js';
import { requestJson, ProviderError } from './http.js';
import { makeCandidate } from './candidate.js';
import { hasAdultGenre, resolveType } from './typeRules.js';

const KEY = 'anilist';

const MEDIA_FIELDS = `
  id siteUrl isAdult format countryOfOrigin status chapters source
  title { romaji english native }
  synonyms
  description(asHtml: false)
  startDate { year month day }
  endDate { year month day }
  genres
  tags { name isMediaSpoiler }
  averageScore popularity favourites
  coverImage { extraLarge large }
`;

const STAFF_FIELDS = `
  staff(sort: RELEVANCE, perPage: 12) { edges { role node { name { full } } } }
`;

const SEARCH_QUERY = `
  query ($search: String, $perPage: Int) {
    Page(page: 1, perPage: $perPage) {
      media(search: $search, type: MANGA, sort: SEARCH_MATCH) { ${MEDIA_FIELDS} }
    }
  }
`;

const DETAIL_QUERY = `
  query ($id: Int) {
    Media(id: $id, type: MANGA) { ${MEDIA_FIELDS} ${STAFF_FIELDS} }
  }
`;

const STATUSES = {
  FINISHED: 'finished',
  RELEASING: 'publishing',
  HIATUS: 'hiatus',
};

function humanize(value) {
  if (!value) return '';
  const text = value.toLowerCase().replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

async function graphql(query, variables) {
  const body = await requestJson(KEY, PROVIDERS.anilist.baseUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });

  if (body.errors?.length) {
    throw new ProviderError(`AniList error: ${body.errors[0].message}`, 502, KEY);
  }

  return body.data;
}

function mapMedia(media) {
  const staff = (media.staff?.edges ?? []).map((edge) => ({
    name: edge.node?.name?.full,
    role: edge.role ?? '',
  }));
  const creators = staff.filter((member) => /story|art/i.test(member.role)).map((member) => member.name);
  const title = media.title ?? {};
    const adult = Boolean(media.isAdult) || hasAdultGenre(media.genres ?? []);

  return makeCandidate(KEY, {
    providerId: media.id,
    url: media.siteUrl,
    title: title.english || title.romaji || title.native,
    otherTitles: [title.romaji, title.native, title.english, ...(media.synonyms ?? [])],
    type: resolveType({
      base: media.format === 'NOVEL' ? 'novel' : 'manga',
      country: media.countryOfOrigin,
      adult: adult,
    }),
    isAdult: adult,
    author: [...new Set(creators)].join(', '),
    staff,
    coverUrl: media.coverImage?.extraLarge || media.coverImage?.large,
    synopsis: media.description,
    startDate: media.startDate,
    endDate: media.endDate,
    genres: media.genres,
    tags: (media.tags ?? []).filter((tag) => !tag.isMediaSpoiler).map((tag) => tag.name),
        sourceMaterial: media.source === 'OTHER' ? '' : humanize(media.source),
    statistics: {
      score: media.averageScore ? media.averageScore / 10 : 0,
      members: media.popularity,
      favourites: media.favourites,
    },
    publishStatus: STATUSES[media.status],
    totalChapters: media.chapters,
  });
}

async function search(query, limit = 10) {
  const data = await graphql(SEARCH_QUERY, { search: query, perPage: limit });
  return (data?.Page?.media ?? []).map(mapMedia);
}

async function details(id) {
  const data = await graphql(DETAIL_QUERY, { id: Number(id) });

  if (!data?.Media) throw new ProviderError('AniList entry not found', 404, KEY);

  return mapMedia(data.Media);
}

export const anilist = {
  key: KEY,
  label: PROVIDERS.anilist.label,
  enabled: () => true,
  search,
  details,
};