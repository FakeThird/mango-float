// File: tools/bookmark-import/bookmarkReader.js
// Purpose: Parses an exported Netscape bookmarks HTML file into entries with title, url, and folder path.

import { promises as fs } from 'node:fs';

const TOKEN_PATTERN =
  /<H3[^>]*>([\s\S]*?)<\/H3>|<DL[^>]*>|<\/DL>|<A\s[^>]*?HREF="([^"]*)"[^>]*>([\s\S]*?)<\/A>/gi;

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };

function cleanText(text) {
  return text
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;|&lt;|&gt;|&quot;|&#39;/g, (entity) => ENTITIES[entity])
    .trim();
}

export async function readBookmarks(filePath, folderFilter) {
  const html = await fs.readFile(filePath, 'utf8');
  const filter = folderFilter?.trim().toLowerCase();

  const entries = [];
  const folders = new Set();
  const seenUrls = new Set();
  const stack = [];
  let pendingFolder = null;

  for (const match of html.matchAll(TOKEN_PATTERN)) {
    const [token, folderName, href, anchorText] = match;

    if (folderName !== undefined) {
      pendingFolder = cleanText(folderName);
      folders.add(pendingFolder);
    } else if (href !== undefined) {
      const url = cleanText(href);
      const path = stack.filter(Boolean);
      const inFolder = !filter || path.some((name) => name.toLowerCase() === filter);

      if (/^https?:\/\//i.test(url) && inFolder && !seenUrls.has(url)) {
        seenUrls.add(url);
        entries.push({ title: cleanText(anchorText), url, folder: path.join(' / ') });
      }
    } else if (token.startsWith('</')) {
      stack.pop();
    } else {
      stack.push(pendingFolder);
      pendingFolder = null;
    }
  }

  return { entries, folders: [...folders] };
}