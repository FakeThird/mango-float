// File: client/src/hooks/useAnimatedList.js
// Purpose: Keeps removed items in the list for a short exit time so they can animate out; new items appear at once and animate in with CSS.

import { useEffect, useState } from 'react';

// Rebuilds the list in the new order and re-inserts removed items where they used to be.
function merge(previous, items) {
  const nextIds = new Set(items.map((item) => item.id));
  const merged = items.map((item) => ({ item, leaving: false }));
  let cursor = -1;

  for (const row of previous) {
    if (nextIds.has(row.item.id)) {
      cursor = merged.findIndex((entry) => entry.item.id === row.item.id);
    } else {
      cursor += 1;
      merged.splice(cursor, 0, { item: row.item, leaving: true });
    }
  }

  return merged;
}

export function useAnimatedList(items, exitMs) {
  const [rows, setRows] = useState(() => items.map((item) => ({ item, leaving: false })));

  useEffect(() => {
    setRows((previous) => merge(previous, items));

    const timer = setTimeout(() => {
      setRows((current) => current.filter((row) => !row.leaving));
    }, exitMs);

    return () => clearTimeout(timer);
  }, [items, exitMs]);

  return rows;
}