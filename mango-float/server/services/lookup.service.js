// File: server/services/lookup.service.js
// Purpose: Runs a ranked multi-provider lookup and shapes the response (merged previews and source references) for the API and tools.

import { PROVIDERS } from '../config/providers.js';
import { searchAll } from './candidateSearch.service.js';
import { rankGroups } from './candidateRanker.service.js';
import { mergeCandidates } from './recordMerger.service.js';

function describeSource(member) {
  return {
    provider: member.provider,
    label: PROVIDERS[member.provider].label,
    providerId: member.providerId,
    url: member.url,
  };
}

export async function runLookup(query, { useAi = true } = {}) {
  const { groups, errors } = await searchAll(query);
  const ranked = await rankGroups(query, groups, { useAi });

  return {
    query,
    method: ranked.method,
    errors,
    results: ranked.groups.map((group) => ({
      id: group.id,
      confidence: group.confidence,
      preview: mergeCandidates(group.members).fields,
      sources: group.members.map(describeSource),
    })),
  };
}