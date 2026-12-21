// File: server/services/candidateSearch.service.js
// Purpose: Searches every enabled provider in parallel and groups matching results of different providers into one entry per work.

import { enabledProviders } from '../providers/index.js';
import { titleKeys } from '../utils/titleMatch.js';

const PER_PROVIDER_LIMIT = 6;
const MAX_YEAR_GAP = 1;

function yearOf(candidate) {
  const year = parseInt(candidate.startDate ?? '', 10);
  return Number.isFinite(year) ? year : null;
}

function sameWork(a, b) {
  if ((a.type === 'novel') !== (b.type === 'novel')) return false;

  const yearA = yearOf(a);
  const yearB = yearOf(b);
  if (yearA && yearB && Math.abs(yearA - yearB) > MAX_YEAR_GAP) return false;

  const keysB = titleKeys(b);
  return [...titleKeys(a)].some((key) => keysB.has(key));
}

function groupCandidates(candidates) {
  const groups = [];

  for (const candidate of candidates) {
    const group = groups.find(
      (entry) =>
        !entry.members.some((member) => member.provider === candidate.provider) &&
        entry.members.some((member) => sameWork(member, candidate))
    );

    if (group) group.members.push(candidate);
    else groups.push({ members: [candidate] });
  }

  return groups.map((group) => ({
    id: `${group.members[0].provider}:${group.members[0].providerId}`,
    members: group.members,
  }));
}

async function collect(query, limit, only) {
  const active = enabledProviders().filter((provider) => !only || only.includes(provider.key));
  const settled = await Promise.allSettled(active.map((provider) => provider.search(query, limit)));

  const candidates = [];
  const errors = [];

  settled.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      candidates.push(...result.value.slice(0, limit));
    } else {
      errors.push({
        provider: active[index].key,
        message: result.reason?.message ?? 'Search failed',
      });
    }
  });

  return { candidates, errors };
}

export async function searchRaw(query, limit = PER_PROVIDER_LIMIT, only) {
  return collect(query, limit, only);
}

export async function searchAll(query, limit = PER_PROVIDER_LIMIT, only) {
  const { candidates, errors } = await collect(query, limit, only);
  return { groups: groupCandidates(candidates), errors };
}

export function matchGroupsToMedia(groups, media) {
  const target = {
    title: media.title,
    otherTitles: media.otherTitles ?? [],
    type: media.type === 'novel' ? 'novel' : 'manga',
    startDate: media.startDate ?? null,
  };

  return groups.filter((group) => group.members.some((member) => sameWork(member, target)));
}