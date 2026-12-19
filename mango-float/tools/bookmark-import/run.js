// File: tools/bookmark-import/run.js
// Purpose: Run-once entry point; reads the bookmarks file, serves the temporary review page, and exits when finished.

import express from 'express';
import path from 'node:path';
import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readBookmarks } from './bookmarkReader.js';
import { deriveQuery, extractChapter } from '../../server/utils/titleCleaner.js';
import { createImportRouter } from './importRoutes.js';
import { getAll } from '../../server/services/storage.service.js';

const PORT = 5055;
const EXIT_DELAY_MS = 300;

const here = path.dirname(fileURLToPath(import.meta.url));
const reviewDir = path.join(here, 'review-ui');
const stylesDir = path.join(here, '..', '..', 'client', 'src', 'styles');

const [filePath, folder] = process.argv.slice(2);

function openBrowser(url) {
  const commands = {
    win32: `start "" "${url}"`,
    darwin: `open "${url}"`,
  };
  exec(commands[process.platform] ?? `xdg-open "${url}"`);
}

async function main() {
  if (!filePath) {
    console.error('Usage: node tools/bookmark-import/run.js <bookmarks.html> [folder name]');
    process.exit(1);
  }

  const { entries, folders } = await readBookmarks(filePath, folder);

  if (folder && entries.length === 0) {
    console.error(`No bookmarks found in folder "${folder}". Folders in file:`);
    console.error(folders.map((name) => `- ${name}`).join('\n'));
    process.exit(1);
  }

  const library = await getAll();
  const imported = new Set(library.map((item) => item.bookmarkUrl).filter(Boolean));

  const items = entries
    .filter((entry) => !imported.has(entry.url))
    .map((entry, index) => ({
      index,
      title: entry.title,
      url: entry.url,
      folder: entry.folder,
      query: deriveQuery(entry.title, entry.url),
      currentChapter: extractChapter(entry.title, entry.url),
    }));

  if (items.length === 0) {
    console.log('Nothing to import: all bookmarks are already in the library.');
    return;
  }

  const onFinish = (summary) => {
    console.log(
      `Import finished: ${summary.added ?? 0} added ` +
        `(${summary.manual ?? 0} without a MAL match), ${summary.skipped ?? 0} skipped.`
    );
    setTimeout(() => {
      server.close();
      process.exit(0);
    }, EXIT_DELAY_MS);
  };

  const app = express();
  app.use(express.json());
  app.get('/tokens.css', (req, res) => res.sendFile(path.join(stylesDir, 'tokens.css')));
  app.get('/global.css', (req, res) => res.sendFile(path.join(stylesDir, 'global.css')));
  app.use('/api', createImportRouter({ items, onFinish }));
  app.use(express.static(reviewDir));

  const server = app.listen(PORT, () => {
    const url = `http://localhost:${PORT}`;
    console.log(`${items.length} bookmarks to review at ${url}`);
    openBrowser(url);
  });
}

main();