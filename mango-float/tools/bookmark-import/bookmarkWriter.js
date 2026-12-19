// File: tools/bookmark-import/bookmarkWriter.js
// Purpose: Backs up the bookmarks HTML file once and removes bookmark entries from it by URL.

import { promises as fs, constants } from 'node:fs';

const ENTRY_PATTERN = /[ \t]*<DT><A\s[^>]*?HREF="([^"]*)"[^>]*>[\s\S]*?<\/A>[ \t]*\r?\n?/gi;

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };

const decode = (text) => text.replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity]);

export async function backupOnce(filePath) {
  try {
    await fs.copyFile(filePath, `${filePath}.bak`, constants.COPYFILE_EXCL);
    return true;
  } catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  }
}

export async function removeBookmarks(filePath, urls) {
  const targets = new Set(urls);
  const html = await fs.readFile(filePath, 'utf8');
  let removed = 0;

  const next = html.replace(ENTRY_PATTERN, (entry, href) => {
    if (!targets.has(decode(href))) return entry;
    removed += 1;
    return '';
  });

  if (removed === 0) return 0;

  const tempPath = `${filePath}.tmp`;
  await fs.writeFile(tempPath, next, 'utf8');
  await fs.rename(tempPath, filePath);

  return removed;
}