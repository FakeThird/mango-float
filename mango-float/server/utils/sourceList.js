// File: server/utils/sourceList.js
// Purpose: Validates provider references from requests: { provider, providerId } source lists and provider key lists.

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

export function parseProviderKeys(value) {
  if (value == null || value === '') return { keys: undefined };

  const keys = String(value)
    .split(',')
    .map((key) => key.trim())
    .filter(Boolean);

  const valid = keys.length > 0 && keys.every((key) => PROVIDER_ORDER.includes(key));

  return valid ? { keys: [...new Set(keys)] } : { error: 'Invalid "providers" list' };
}