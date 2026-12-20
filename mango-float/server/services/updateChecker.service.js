// File: server/services/updateChecker.service.js
// Purpose: Checks starred media for new chapters: provider chapter data first, web-search AI as fallback; stores results and the run summary.

import * as storage from './storage.service.js';
import { getProvider } from '../providers/index.js';
import { generateJson, AiUnavailableError } from './modelRotator.service.js';
import { searchAll, matchGroupsToMedia } from './candidateSearch.service.js';
import { saveState } from './updateState.service.js';
import { computeNewChapter } from '../utils/mediaSchema.js';
import { CHAPTER_SITE_HINTS } from '../config/sources.js';

const LIVE_PROVIDERS = ['mangadex', 'mangaupdates', 'pornhwadb'];
const RESOLVE_LIMIT = 4;
const MAX_OTHER_TITLES = 5;
const MAX_AI_JUMP = 50;

const progress = { running: false, trigger: '', done: 0, total: 0 };

export const getProgress = () => ({ ...progress });

function toChapter(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.floor(number) : 0;
}

async function resolveIds(media) {
  const { groups } = await searchAll(media.title, RESOLVE_LIMIT);
  const matches = matchGroupsToMedia(groups, media);

  if (matches.length !== 1) return null;

  const externalIds = {};
  let malId = null;

  for (const member of matches[0].members) {
    if (member.provider === 'mal') malId = Number(member.providerId);
    else externalIds[member.provider] = member.providerId;
  }

  return LIVE_PROVIDERS.some((key) => externalIds[key]) ? { externalIds, malId } : null;
}

async function liveChapter(externalIds) {
  const found = [];
  let attempted = 0;
  let failed = 0;

  for (const key of LIVE_PROVIDERS) {
    const id = externalIds[key];
    const provider = getProvider(key);

    if (!id || !provider?.enabled() || !provider.latestChapter) continue;

    attempted += 1;

    try {
      const result = await provider.latestChapter(String(id));
      if (result?.chapter > 0) found.push(result);
    } catch (error) {
      failed += 1;
      console.warn(`[updates] ${key} chapter lookup failed: ${error.message}`);
    }
  }

  found.sort((a, b) => b.chapter - a.chapter);

  return { best: found[0] ?? null, attempted, failed };
}

function buildPrompt(media) {
  const others = (media.otherTitles ?? []).slice(0, MAX_OTHER_TITLES).join('; ') || 'none';

  return `Find the latest released chapter number of the series below, using web search. Prefer reader sites such as ${CHAPTER_SITE_HINTS.join(', ')}.

Series: ${media.title}
Other titles: ${others}
Type: ${media.type}
Site the reader uses: ${media.bookmarkUrl ?? 'unknown'}
Chapters the reader has read: ${media.currentChapter}

Rules:
- Report the newest chapter that is actually published and readable, not announcements, volumes or extras.
- If you cannot find a reliable number, use null.

Reply with only a JSON object: {"chapter": 123, "url": "https://example.com/series"}`;
}

async function aiChapter(media) {
  let data;

  try {
    ({ data } = await generateJson(buildPrompt(media), { search: true }));
  } catch (error) {
    if (error instanceof AiUnavailableError) {
      console.warn(`[updates] AI unavailable for "${media.title}": ${error.message}`);
      return null;
    }
    throw error;
  }

  const chapter = toChapter(data?.chapter);
  if (!chapter) return null;

  const baseline = Math.max(media.latestKnownChapter, media.currentChapter);
  if (baseline > 0 && chapter > baseline + MAX_AI_JUMP) return null;

  const url = typeof data.url === 'string' && /^https?:\/\//i.test(data.url) ? data.url.slice(0, 2000) : null;

  return { chapter, url };
}

async function checkOne(media) {
  const patch = { lastChecked: new Date().toISOString() };
  let externalIds = { ...(media.externalIds ?? {}) };
  let resolved = false;
  let usedAi = false;

  if (!LIVE_PROVIDERS.some((key) => externalIds[key])) {
    const found = await resolveIds(media);

    if (found) {
      externalIds = { ...externalIds, ...found.externalIds };
      patch.externalIds = externalIds;
      if (!media.malId && found.malId) patch.malId = found.malId;
      resolved = true;
    }
  }

  const live = await liveChapter(externalIds);

  if (live.best) {
    patch.latestKnownChapter = live.best.chapter;
    patch.latestSourceUrl = live.best.url || media.latestSourceUrl;
  } else if (live.attempted > 0 && live.failed === live.attempted) {
    throw new Error('Chapter sources unavailable');
  } else {
    const found = await aiChapter(media);

    if (found) {
      usedAi = true;
      patch.latestKnownChapter = Math.max(media.latestKnownChapter, found.chapter);
      patch.latestSourceUrl = found.url ?? media.latestSourceUrl;
    }
  }

  patch.hasNewChapter = computeNewChapter({ ...media, ...patch });
  await storage.update(media.id, patch);

  return { resolved, usedAi, flagged: patch.hasNewChapter };
}

async function runUpdateCheck(trigger) {
  progress.running = true;
  progress.trigger = trigger;
  progress.done = 0;

  const summary = {
    at: new Date().toISOString(),
    trigger,
    checked: 0,
    flagged: 0,
    resolved: 0,
    usedAi: 0,
    failed: 0,
  };

  try {
    const items = (await storage.getAll()).filter((media) => media.starred);
    progress.total = items.length;

    for (const media of items) {
      try {
        const outcome = await checkOne(media);

        summary.checked += 1;
        if (outcome.flagged) summary.flagged += 1;
        if (outcome.resolved) summary.resolved += 1;
        if (outcome.usedAi) summary.usedAi += 1;
      } catch (error) {
        summary.failed += 1;
        console.warn(`[updates] "${media.title}": ${error.message}`);
      }

      progress.done += 1;
    }

    await saveState({ lastRun: summary });
    console.log(
      `[updates] ${trigger} check done: ${summary.checked} checked, ${summary.flagged} with new chapters, ` +
        `${summary.failed} failed`
    );

    return summary;
  } finally {
    progress.running = false;
  }
}

export function startUpdateCheck(trigger) {
  if (progress.running) return false;

  runUpdateCheck(trigger).catch((error) => console.error('[updates] check failed:', error));
  return true;
}