// File: server/services/titleTrimmer.service.js
// Purpose: Trims bookmark titles to bare series titles and reads chapter numbers with AI in batches; falls back to the regex cleaner.

import { generateJson, AiUnavailableError } from './modelRotator.service.js';
import { deriveQuery, extractChapter } from '../utils/titleCleaner.js';

const BATCH_SIZE = 40;
const MAX_TITLE_LENGTH = 200;

const PROMPT_HEADER = `You clean manga bookmark titles. For each numbered input, return the bare series title and the chapter number the bookmark points to.

Title rules:
- Remove chapter, volume and episode numbers, chapter subtitles, site names (for example Mangakakalot, Manganelo), bracketed edition tags such as (Serialization), and filler words such as Read, Online, Free, Raw, Manga, Manhwa, Manhua, Webtoon.
- Keep the series name exactly as written in the input. Do not translate, correct, reorder or add words.

Chapter rules:
- chapter is the number after Chapter, Ch or Episode in the title; when the title has none, take it from the url.
- Volume numbers are not chapters. In "Vol.2 Chapter 10" the chapter is 10.
- Use a decimal for half chapters (12.5).
- Use null when no chapter number exists.

Examples:
"Hiratsu Cute, Shizu Cute! Chapter 28: Shizuka And Hachiman - Mangakakalot.com" -> {"title":"Hiratsu Cute, Shizu Cute!","chapter":28}
"Kokohore Boketsu-chan Vol.2 Chapter 10: 10th Dig - Mangakakalot.com" -> {"title":"Kokohore Boketsu-chan","chapter":10}
"Maou-sama To Kekkonshitai (Serialization) Chapter 12.5: Maybell Wants To Be Noticed. - Mangakakalot.com" -> {"title":"Maou-sama To Kekkonshitai","chapter":12.5}
"Kyoukai Meikyuu To Ikai No Majutsushi - Mangakakalot.com" with url ending /chapter_24 -> {"title":"Kyoukai Meikyuu To Ikai No Majutsushi","chapter":24}

Reply with only a JSON array with one object per input, using the input numbers: [{"i":1,"title":"...","chapter":28}]`;

const squash = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

function buildPrompt(batch) {
  const lines = batch
    .map((item, index) => `${index + 1}. title: ${item.title} | url: ${item.url ?? ''}`)
    .join('\n');

  return `${PROMPT_HEADER}\n\nInputs:\n${lines}`;
}

function normalizeChapter(value) {
  const number = typeof value === 'string' ? parseFloat(value) : value;
  return Number.isFinite(number) && number >= 0 ? Math.floor(number) : null;
}

function readReplies(data, size) {
  const replies = new Map();
  if (!Array.isArray(data)) return replies;

  for (const entry of data) {
    const index = Number(entry?.i);
    const valid = Number.isInteger(index) && index >= 1 && index <= size;

    if (valid && typeof entry.title === 'string') {
      replies.set(index, {
        title: entry.title.trim(),
        chapter: normalizeChapter(entry.chapter),
      });
    }
  }

  return replies;
}

function isFaithfulTitle(trimmed, original) {
  if (!trimmed || trimmed.length > MAX_TITLE_LENGTH) return false;

  const core = squash(trimmed);
  return core.length >= 2 && squash(original).includes(core);
}

function chapterAppears(chapter, item) {
  const haystack = `${item.title} ${item.url ?? ''}`;
  return new RegExp(`(?<!\\d)${chapter}(?!\\d)`).test(haystack);
}

function resolveChapter(aiChapter, item) {
  const fromPattern = extractChapter(item.title, item.url ?? '');
  if (fromPattern > 0) return fromPattern;

  if (aiChapter !== null && aiChapter > 0 && chapterAppears(aiChapter, item)) {
    return aiChapter;
  }

  return 0;
}

async function trimBatch(batch) {
  let replies = new Map();

  try {
    const { data } = await generateJson(buildPrompt(batch));
    replies = readReplies(data, batch.length);
  } catch (error) {
    if (!(error instanceof AiUnavailableError)) throw error;
    console.warn(`[trim] AI unavailable, using fallback: ${error.message}`);
  }

  return batch.map((item, index) => {
    const reply = replies.get(index + 1);
    const chapter = resolveChapter(reply?.chapter ?? null, item);

    if (reply && isFaithfulTitle(reply.title, item.title)) {
      return { query: reply.title, chapter, method: 'ai' };
    }

    return { query: deriveQuery(item.title, item.url), chapter, method: 'fallback' };
  });
}

export async function trimTitles(items, onProgress = () => {}) {
  const results = [];

  for (let start = 0; start < items.length; start += BATCH_SIZE) {
    const batch = items.slice(start, start + BATCH_SIZE);
    results.push(...(await trimBatch(batch)));
    onProgress(Math.min(start + BATCH_SIZE, items.length), items.length);
  }

  return results;
}