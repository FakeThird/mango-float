// File: tools/bookmark-import/progressCache.js
// Purpose: Disk cache for AI title trims and lookup results so a restarted import does not repeat work.

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CACHE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'cache');
const CACHE_FILE = path.join(CACHE_DIR, 'import-cache.json');
const LOOKUP_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SAVE_DELAY_MS = 3000;

export async function loadCache() {
  let data = { trims: {}, lookups: {} };

  try {
    data = { ...data, ...JSON.parse(await fs.readFile(CACHE_FILE, 'utf8')) };
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn(`[cache] ignoring unreadable cache: ${error.message}`);
  }

  let timer = null;
  let writing = Promise.resolve();

  function flush() {
    clearTimeout(timer);
    timer = null;

    writing = writing
      .then(async () => {
        await fs.mkdir(CACHE_DIR, { recursive: true });
        const tempFile = `${CACHE_FILE}.tmp`;
        await fs.writeFile(tempFile, JSON.stringify(data), 'utf8');
        await fs.rename(tempFile, CACHE_FILE);
      })
      .catch((error) => console.warn(`[cache] save failed: ${error.message}`));

    return writing;
  }

  function touch() {
    clearTimeout(timer);
    timer = setTimeout(flush, SAVE_DELAY_MS);
  }

  return {
    getTrim: (url) => data.trims[url] ?? null,
    setTrim(url, value) {
      data.trims[url] = value;
      touch();
    },
    getLookup(key) {
      const entry = data.lookups[key];
      return entry && Date.now() - entry.at < LOOKUP_TTL_MS ? entry.data : null;
    },
    setLookup(key, value) {
      data.lookups[key] = { at: Date.now(), data: value };
      touch();
    },
    flush,
  };
}