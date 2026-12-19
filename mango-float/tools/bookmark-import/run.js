// File: tools/bookmark-import/run.js
// Purpose: Run-once entry point: reads the bookmarks file, trims titles with AI, groups series, serves the review page, and exits when finished.

import express from 'express';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readBookmarks } from './bookmarkReader.js';
import { backupOnce } from './bookmarkWriter.js';
import { createRemovalQueue } from './removalQueue.js';
import { loadCache } from './progressCache.js';
import { createImportRouter } from './importRoutes.js';
import { trimTitles } from '../../server/services/titleTrimmer.service.js';
import { groupBySeries } from '../../server/utils/seriesGrouper.js';
import { getAll } from '../../server/services/storage.service.js';

const PORT = 5055;
const EXIT_DELAY_MS = 300;

const here = path.dirname(fileURLToPath(import.meta.url));
const reviewDir = path.join(here, 'review-ui');
const stylesDir = path.join(here, '..', '..', 'client', 'src', 'styles');

function parseArgs(argv) {
  const options = { file: '', folder: '', limit: 0 };

  for (const arg of argv) {
    if (arg.startsWith('--folder=')) options.folder = arg.slice('--folder='.length);
    else if (arg.startsWith('--limit=')) options.limit = Math.max(0, parseInt(arg.slice('--limit='.length), 10) || 0);
    else if (!options.file) options.file = arg;
  }

  return options;
}

function openBrowser(url) {
  const commands = { win32: `start "" "${url}"`, darwin: `open "${url}"` };
  exec(commands[process.platform] ?? `xdg-open "${url}"`);
}

async function trimWithCache(entries, cache) {
  const resolved = new Map();
  const missing = [];

  for (const entry of entries) {
    const cached = cache.getTrim(entry.url);
    if (cached) resolved.set(entry.url, cached);
    else missing.push(entry);
  }

  if (missing.length > 0) {
    console.log(`Trimming ${missing.length} titles with AI...`);

    const results = await trimTitles(missing, (done, total) => console.log(`[trim] ${done}/${total}`));

    missing.forEach((entry, index) => {
      resolved.set(entry.url, results[index]);
      if (results[index].method === 'ai') cache.setTrim(entry.url, results[index]);
    });
  }

  return entries.map((entry) => resolved.get(entry.url));
}

async function main() {
  const { file, folder, limit } = parseArgs(process.argv.slice(2));

  if (!file) {
    console.error('Usage: node tools/bookmark-import/run.js <bookmarks.html> [--folder=Name] [--limit=N]');
    process.exit(1);
  }

  const { entries: allEntries, folders } = await readBookmarks(file, folder);

  if (folder && allEntries.length === 0) {
    console.error(`No bookmarks found in folder "${folder}". Folders in file:`);
    console.error(folders.map((name) => `- ${name}`).join('\n'));
    process.exit(1);
  }

  const library = await getAll();
  const libraryUrls = new Set(library.map((item) => item.bookmarkUrl).filter(Boolean));
  const alreadyImported = allEntries.filter((entry) => libraryUrls.has(entry.url));

  let entries = allEntries.filter((entry) => !libraryUrls.has(entry.url));
  if (limit > 0) entries = entries.slice(0, limit);

  if (await backupOnce(file)) console.log(`Backup saved: ${file}.bak`);

  const removal = createRemovalQueue(file);

  if (alreadyImported.length > 0) {
    removal.add(alreadyImported.map((entry) => entry.url));
    console.log(`${alreadyImported.length} bookmarks already in the library will be removed from the file.`);
  }

  if (entries.length === 0) {
    await removal.flush();
    console.log('Nothing to import.');
    return;
  }

  const cache = await loadCache();
  const trimmed = await trimWithCache(entries, cache);
  const series = groupBySeries(entries, trimmed).map((group, index) => ({
    index,
    ...group,
    status: 'pending',
  }));

  console.log(`${entries.length} bookmarks grouped into ${series.length} series.`);

  async function shutdown(summary) {
    await removal.flush();
    await cache.flush();

    if (summary) {
      console.log(
        `Import finished: ${summary.saved} imported, ${summary.dismissed} removed, ` +
          `${summary.skipped} skipped, ${removal.removedCount()} bookmarks removed from the file.`
      );
    }

    setTimeout(() => process.exit(0), EXIT_DELAY_MS);
  }

  process.on('SIGINT', () => {
    console.log('\nSaving progress...');
    shutdown(null);
  });

  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.get('/tokens.css', (req, res) => res.sendFile(path.join(stylesDir, 'tokens.css')));
  app.get('/global.css', (req, res) => res.sendFile(path.join(stylesDir, 'global.css')));
  app.use('/api', createImportRouter({ series, library, cache, removal, onFinish: shutdown }));
  app.use(express.static(reviewDir));
  app.use((error, req, res, next) => {
    console.error('[import]', error);
    res.status(500).json({ error: 'Internal error' });
  });

  app.listen(PORT, () => {
    const url = `http://localhost:${PORT}`;
    console.log(`Review page: ${url}`);
    openBrowser(url);
  });
}

main();