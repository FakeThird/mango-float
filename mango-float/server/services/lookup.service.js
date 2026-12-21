// File: server/services/lookup.service.js
// Purpose: Runs a lookup in smart mode (grouped, ranked, merged previews) or raw mode (each provider's results as they are) and shapes the response.

import { PROVIDERS } from '../config/providers.js';
import { searchAll, searchRaw } from './candidateSearch.service.js';
import { rankGroups } from './candidateRanker.service.js';
import { mergeCandidates } from './recordMerger.service.js';

const RAW_LIMIT = 10;

function describeSource(member) {
  return {
    provider: member.provider,
    label: PROVIDERS[member.provider].label,
    providerId: member.providerId,
    url: member.url,
  };
}

function toResult(id, confidence, members) {
  return {
    id,
    confidence,
    preview: mergeCandidates(members).fields,
    sources: members.map(describeSource),
  };
}

export async function runLookup(query, { useAi = true, providers, raw = false } = {}) {
  if (raw) {
    const { candidates, errors } = await searchRaw(query, RAW_LIMIT, providers);

    return {
      query,
      method: 'raw',
      aiFailed: false,
      errors,
      results: candidates.map((candidate) =>
        toResult(`${candidate.provider}:${candidate.providerId}`, 0, [candidate])
      ),
    };
  }

  const { groups, errors } = await searchAll(query, undefined, providers);
  const ranked = await rankGroups(query, groups, { useAi });

  return {
    query,
    method: ranked.method,
    aiFailed: ranked.aiFailed,
    errors,
    results: ranked.groups.map((group) => toResult(group.id, group.confidence, group.members)),
  };
}