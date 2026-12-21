// File: client/src/utils/searchOptions.js
// Purpose: Default, normalization, and active-count helpers for the search filter options (providers and smart matching).

import { PROVIDER_OPTIONS } from '../constants/providers.js';

const ALL_KEYS = PROVIDER_OPTIONS.map((provider) => provider.key);

export const DEFAULT_SEARCH_OPTIONS = { providers: ALL_KEYS, smart: true };

export function normalizeSearchOptions(value) {
  const providers = Array.isArray(value?.providers)
    ? ALL_KEYS.filter((key) => value.providers.includes(key))
    : ALL_KEYS;

  return { providers, smart: value?.smart !== false };
}

export function countActiveSearchFilters(options) {
  return (options.providers.length < ALL_KEYS.length ? 1 : 0) + (options.smart ? 0 : 1);
}