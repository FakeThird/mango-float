// File: tools/bookmark-import/removalQueue.js
// Purpose: Batches bookmark removals into one file rewrite every few seconds; retries failed writes.

import { removeBookmarks } from './bookmarkWriter.js';

const FLUSH_DELAY_MS = 2000;

export function createRemovalQueue(filePath) {
  const pending = new Set();
  let timer = null;
  let chain = Promise.resolve();
  let removedTotal = 0;

  function flush() {
    clearTimeout(timer);
    timer = null;

    if (pending.size === 0) return chain;

    const urls = [...pending];
    pending.clear();

    chain = chain
      .then(async () => {
        removedTotal += await removeBookmarks(filePath, urls);
      })
      .catch((error) => {
        console.error(`[import] could not update the bookmarks file: ${error.message}`);
        urls.forEach((url) => pending.add(url));
      });

    return chain;
  }

  function add(urls) {
    urls.forEach((url) => pending.add(url));
    clearTimeout(timer);
    timer = setTimeout(flush, FLUSH_DELAY_MS);
  }

  return { add, flush, removedCount: () => removedTotal };
}