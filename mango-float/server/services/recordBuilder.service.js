// File: server/services/recordBuilder.service.js
// Purpose: Fetches full details from the chosen providers and merges them into one media record.

import { getProvider } from '../providers/index.js';
import { ProviderError } from '../providers/http.js';
import { mergeCandidates } from './recordMerger.service.js';

export async function buildRecord(sources) {
  const settled = await Promise.allSettled(
    sources.map(async ({ provider, providerId }) => {
      const adapter = getProvider(provider);

      if (!adapter || !adapter.enabled()) {
        throw new Error(`Provider "${provider}" is not available`);
      }

      return adapter.details(providerId);
    })
  );

  const candidates = [];
  const failed = [];

  settled.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      candidates.push(result.value);
    } else {
      failed.push({
        provider: sources[index].provider,
        message: result.reason?.message ?? 'Details failed',
      });
    }
  });

  if (candidates.length === 0) {
    throw new ProviderError('No provider returned details', 502);
  }

  return { ...mergeCandidates(candidates), failed };
}