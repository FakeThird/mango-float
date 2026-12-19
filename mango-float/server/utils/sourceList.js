// File: server/utils/sourceList.js
// Purpose: Validates a list of { provider, providerId } source references from a request body.

import { PROVIDER_ORDER } from '../config/providers.js';

const ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;

export function parseSources(body) {
  const list = Array.isArray(body?.sources) ? body.sources : [];

  const valid = list.every(
    (entry) =>
      PROVIDER_ORDER.includes(entry?.provider) &&
      typeof entry?.providerId === 'string' &&
      ID_PATTERN.test(entry.providerId)
  );

  return valid && list.length > 0 && list.length <= PROVIDER_ORDER.length ? list : null;
}