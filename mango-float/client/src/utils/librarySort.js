// File: client/src/utils/librarySort.js
// Purpose: Library sort options and sorting: by date added, my rating, global rating, title or release date, in both directions; entries without a value always go last.

function toTime(value) {
  const time = Date.parse(value ?? '');
  return Number.isFinite(time) ? time : null;
}

export const SORT_OPTIONS = [
  {
    key: 'added',
    label: 'Date added',
    defaultDirection: 'desc',
    labels: { desc: 'Newest first', asc: 'Oldest first' },
    value: (item) => toTime(item.addedAt),
  },
  {
    key: 'myRating',
    label: 'My rating',
    defaultDirection: 'desc',
    labels: { desc: 'Highest first', asc: 'Lowest first' },
    value: (item) => (item.rating > 0 ? item.rating : null),
  },
  {
    key: 'globalRating',
    label: 'Global rating',
    defaultDirection: 'desc',
    labels: { desc: 'Highest first', asc: 'Lowest first' },
    value: (item) => (item.statistics?.score > 0 ? item.statistics.score : null),
  },
  {
    key: 'title',
    label: 'Alphabetical',
    defaultDirection: 'asc',
    labels: { asc: 'A to Z', desc: 'Z to A' },
    value: (item) => item.title?.trim().toLowerCase() || null,
  },
  {
    key: 'release',
    label: 'Release date',
    defaultDirection: 'desc',
    labels: { desc: 'Newest first', asc: 'Oldest first' },
    value: (item) => toTime(item.startDate),
  },
];

export const DEFAULT_SORT = { key: 'added', direction: 'desc' };

export const isDefaultSort = (sort) =>
  sort.key === DEFAULT_SORT.key && sort.direction === DEFAULT_SORT.direction;

const tieBreak = (a, b) => String(a.title ?? '').localeCompare(String(b.title ?? ''));

export function sortLibrary(items, sort) {
  const option = SORT_OPTIONS.find((entry) => entry.key === sort.key) ?? SORT_OPTIONS[0];
  const factor = sort.direction === 'asc' ? 1 : -1;

  return [...items].sort((a, b) => {
    const left = option.value(a);
    const right = option.value(b);

    if (left === null && right === null) return tieBreak(a, b);
    if (left === null) return 1;
    if (right === null) return -1;

    const order = typeof left === 'string' ? left.localeCompare(right) : left - right;
    return order !== 0 ? order * factor : tieBreak(a, b);
  });
}