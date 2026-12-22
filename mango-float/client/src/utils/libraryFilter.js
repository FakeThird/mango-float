// File: client/src/utils/libraryFilter.js
// Purpose: Library search and filter logic: text search across titles, author, genres and tags, plus reading status, type and starred filters.

import { DEFAULT_SORT } from './librarySort.js';

export const DEFAULT_LIBRARY_FILTER = {
  types: [],
  statuses: [],
  starred: 'any',
  sort: DEFAULT_SORT,
};

export function countActiveLibraryFilters(filter) {
  return (
    (filter.types.length > 0 ? 1 : 0) +
    (filter.statuses.length > 0 ? 1 : 0) +
    (filter.starred !== 'any' ? 1 : 0)
  );
}

const normalize = (text) => String(text ?? '').toLowerCase();

function searchText(item) {
  return normalize(
    [
      item.title,
      ...(item.otherTitles ?? []),
      item.author,
      ...(item.genres ?? []),
      ...(item.tags ?? []),
    ].join(' ')
  );
}

export function filterLibrary(items, { query, filter }) {
  const words = normalize(query).split(/\s+/).filter(Boolean);

  return items.filter((item) => {
    if (filter.types.length > 0 && !filter.types.includes(item.type)) return false;
    if (filter.statuses.length > 0 && !filter.statuses.includes(item.readingStatus)) return false;
    if (filter.starred === 'starred' && !item.starred) return false;
    if (filter.starred === 'unstarred' && item.starred) return false;
    if (words.length === 0) return true;

    const text = searchText(item);
    return words.every((word) => text.includes(word));
  });
}