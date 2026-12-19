// File: tools/bookmark-import/seriesLookup.js
// Purpose: Runs lookups for the import with disk caching, slim previews, and shared in-flight requests.

import { runLookup } from '../../server/services/lookup.service.js';
import { squash } from '../../server/utils/titleMatch.js';

const MAX_PREVIEW_GENRES = 5;

function slim(response) {
  return {
    query: response.query,
    method: response.method,
    errors: response.errors,
    results: response.results.map((result) => ({
      id: result.id,
      confidence: result.confidence,
      sources: result.sources,
      preview: {
        title: result.preview.title,
        type: result.preview.type,
        isAdult: result.preview.isAdult,
        author: result.preview.author,
        coverUrl: result.preview.coverUrl,
        startDate: result.preview.startDate,
        publishStatus: result.preview.publishStatus,
        totalChapters: result.preview.totalChapters,
        genres: result.preview.genres.slice(0, MAX_PREVIEW_GENRES),
      },
    })),
  };
}

export function createSeriesLookup(cache) {
  const inflight = new Map();

  async function load(query, key) {
    const cached = cache.getLookup(key);
    if (cached) return cached;

    const response = slim(await runLookup(query));
    if (response.errors.length === 0) cache.setLookup(key, response);

    return response;
  }

  return function lookupSeries(query) {
    const key = squash(query);

    if (!inflight.has(key)) {
      const request = load(query, key).finally(() => inflight.delete(key));
      inflight.set(key, request);
    }

    return inflight.get(key);
  };
}