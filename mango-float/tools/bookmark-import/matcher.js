// File: tools/bookmark-import/matcher.js
// Purpose: Finds MAL candidates for a search query and flags those already in the library.

import { searchManga } from '../../server/services/mal.service.js';
import { getAll } from '../../server/services/storage.service.js';

const CANDIDATE_LIMIT = 6;

export async function findCandidates(query) {
  const [results, library] = await Promise.all([
    searchManga(query, CANDIDATE_LIMIT),
    getAll(),
  ]);

  const owned = new Set(library.map((item) => item.malId).filter(Boolean));

  return results.map((result) => ({ ...result, inLibrary: owned.has(result.malId) }));
}