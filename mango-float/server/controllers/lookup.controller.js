// File: server/controllers/lookup.controller.js
// Purpose: Handles multi-provider lookup requests: ranked search results and merged full records.

import { PROVIDER_ORDER, PROVIDERS } from '../config/providers.js';
import { ProviderError } from '../providers/http.js';
import { searchAll } from '../services/candidateSearch.service.js';
import { rankGroups } from '../services/candidateRanker.service.js';
import { mergeCandidates } from '../services/recordMerger.service.js';
import { buildRecord } from '../services/recordBuilder.service.js';

const MIN_QUERY_LENGTH = 2;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;

function describeSource(member) {
  return {
    provider: member.provider,
    label: PROVIDERS[member.provider].label,
    providerId: member.providerId,
    url: member.url,
  };
}

function parseSources(body) {
  const list = Array.isArray(body?.sources) ? body.sources : [];

  const valid = list.every(
    (entry) =>
      PROVIDER_ORDER.includes(entry?.provider) &&
      typeof entry?.providerId === 'string' &&
      ID_PATTERN.test(entry.providerId)
  );

  return valid && list.length > 0 && list.length <= PROVIDER_ORDER.length ? list : null;
}

export async function lookup(req, res, next) {
  try {
    const query = String(req.query.q ?? '').trim();

    if (query.length < MIN_QUERY_LENGTH) {
      return res.status(400).json({ error: `Query "q" must be at least ${MIN_QUERY_LENGTH} characters` });
    }

    const { groups, errors } = await searchAll(query);
    const ranked = await rankGroups(query, groups, { useAi: req.query.ai !== 'false' });

    res.json({
      query,
      method: ranked.method,
      errors,
      results: ranked.groups.map((group) => ({
        id: group.id,
        confidence: group.confidence,
        preview: mergeCandidates(group.members).fields,
        sources: group.members.map(describeSource),
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function record(req, res, next) {
  const sources = parseSources(req.body);

  if (!sources) {
    return res
      .status(400)
      .json({ error: 'Body must contain a "sources" list of { provider, providerId }' });
  }

  try {
    res.json(await buildRecord(sources));
  } catch (error) {
    if (error instanceof ProviderError) {
      return res.status(502).json({ error: error.message });
    }
    next(error);
  }
}