// File: server/utils/seriesGrouper.js
// Purpose: Groups trimmed bookmarks by series title; keeps the highest chapter and every bookmark of the series.

const squash = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export function groupBySeries(entries, trimmed) {
  const groups = new Map();

  entries.forEach((entry, index) => {
    const { query, chapter, method } = trimmed[index];
    const key = squash(query) || `untitled-${index}`;

    if (!groups.has(key)) {
      groups.set(key, { query, currentChapter: 0, methods: new Set(), bookmarks: [] });
    }

    const group = groups.get(key);
    group.currentChapter = Math.max(group.currentChapter, chapter);
    group.methods.add(method);
    group.bookmarks.push({ title: entry.title, url: entry.url, folder: entry.folder, chapter });
  });

  return [...groups.values()].map((group) => ({ ...group, methods: [...group.methods] }));
}