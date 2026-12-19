// File: tools/bookmark-import/titleCleaner.js
// Purpose: Derives a MAL search query and a current chapter number from a bookmark title and url.

const CHAPTER_PATTERN = /\b(?:chapter|ch\.?|episode|ep\.?)\s*[-_#]?\s*(\d+)(?:\.\d+)?/i;
const CHAPTER_ONLY_PATTERN = /^(?:chapter|ch\.?|episode|ep\.?)\s*[-_#]?\s*\d/i;
const SEPARATOR_PATTERN = /\s[|\-–—•·]\s/;
const NOISE_PATTERN =
  /\b(?:read|online|free|manga|manhwa|manhua|webtoon|raw|scans?|chapter\s*\d+(?:\.\d+)?|ch\.?\s*\d+(?:\.\d+)?)\b/gi;

function safeDecode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

function slugFallback(url) {
  try {
    const segments = new URL(url).pathname
      .split('/')
      .filter(Boolean)
      .map(safeDecode)
      .filter((segment) => !CHAPTER_PATTERN.test(segment) && !/^\d+$/.test(segment));

    return (segments.at(-1) ?? '').replace(/[-_]+/g, ' ').trim();
  } catch {
    return '';
  }
}

export function extractChapter(title, url) {
  const match = CHAPTER_PATTERN.exec(title) ?? CHAPTER_PATTERN.exec(safeDecode(url));
  return match ? Number(match[1]) : 0;
}

export function deriveQuery(title, url) {
  const parts = title
    .split(SEPARATOR_PATTERN)
    .map((part) => part.trim())
    .filter((part) => part && !CHAPTER_ONLY_PATTERN.test(part));

  const query = (parts[0] ?? title).replace(NOISE_PATTERN, ' ').replace(/\s+/g, ' ').trim();

  return query.length >= 3 ? query : slugFallback(url);
}