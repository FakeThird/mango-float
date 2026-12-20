// File: client/src/utils/shelfStats.js
// Purpose: Summarizes the library into counts and an average rating for the Home page.

export function buildShelfStats(items) {
  const rated = items.filter((item) => item.rating > 0);
  const countStatus = (status) => items.filter((item) => item.readingStatus === status).length;
  const average = rated.length
    ? (rated.reduce((sum, item) => sum + item.rating, 0) / rated.length).toFixed(1)
    : '–';

  return [
    { label: 'In library', value: items.length },
    { label: 'Continuing', value: countStatus('continuing') },
    { label: 'Finished', value: countStatus('finished') },
    { label: 'Tracking', value: items.filter((item) => item.starred).length },
    { label: 'New chapters', value: items.filter((item) => item.hasNewChapter).length },
    { label: 'Avg. rating', value: average },
  ];
}

export function buildTopGenres(items, limit = 6) {
  const counts = new Map();

  for (const item of items) {
    for (const genre of item.genres ?? []) {
      counts.set(genre, (counts.get(genre) ?? 0) + 1);
    }
  }

  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name, count]) => ({ name, count }));
}

export function buildTopRated(items, limit = 3) {
  return items
    .filter((item) => item.rating > 0)
    .sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title))
    .slice(0, limit);
}