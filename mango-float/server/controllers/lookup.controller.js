// File: server/controllers/lookup.controller.js
// Purpose: Handles multi-provider lookup requests: search results (smart or raw, optionally limited to chosen providers) and merged full records.

import { ProviderError } from '../providers/http.js';
import { runLookup } from '../services/lookup.service.js';
import { buildRecord } from '../services/recordBuilder.service.js';
import { parseProviderKeys, parseSources } from '../utils/sourceList.js';

const MIN_QUERY_LENGTH = 2;

export async function lookup(req, res, next) {
  try {
    const query = String(req.query.q ?? '').trim();

    if (query.length < MIN_QUERY_LENGTH) {
      return res.status(400).json({ error: `Query "q" must be at least ${MIN_QUERY_LENGTH} characters` });
    }

    const providers = parseProviderKeys(req.query.providers);
    if (providers.error) return res.status(400).json({ error: providers.error });

    res.json(
      await runLookup(query, {
        useAi: req.query.ai !== 'false',
        raw: req.query.mode === 'raw',
        providers: providers.keys,
      })
    );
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