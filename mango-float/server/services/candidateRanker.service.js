// File: server/services/candidateRanker.service.js
// Purpose: Orders candidate groups by how well they match a search title; a unique exact match skips the AI, otherwise AI ranks, with a similarity fallback that reports when the AI failed.

import { generateJson, AiUnavailableError } from './modelRotator.service.js';
import { bestSimilarity } from '../utils/titleMatch.js';

const MAX_GROUPS = 12;
const MAX_TITLES_SHOWN = 6;
const EXACT_CONFIDENCE = 0.95;
const FALLBACK_CAP = 0.9;
const OTHER_CAP = 0.5;

const PROMPT_HEADER = `You match a search title to catalogue candidates. Decide which candidates are the same series as the search title.

Rules:
- A different season, sequel, prequel, side story, spin-off, remake or novel version is a different series.
- Titles may be romanized, translated or abbreviated; compare all listed titles.
- Return only the candidates that plausibly are the same series, best match first.
- confidence is a number from 0 to 1.
- Return [] when no candidate matches.

Reply with only a JSON array: [{"i":1,"confidence":0.95}]`;

const titlesOf = (group) => group.members.flatMap((member) => [member.title, ...member.otherTitles]);

function describe(group, index) {
  const [main, ...others] = [...new Set(titlesOf(group))].slice(0, MAX_TITLES_SHOWN + 1);
  const type = group.members.find((member) => member.type !== 'other')?.type ?? 'other';
  const year = group.members.map((member) => member.startDate).find(Boolean)?.slice(0, 4) ?? 'unknown';

  return `${index + 1}. ${main} | other titles: ${others.join('; ') || 'none'} | ${type} | ${year}`;
}

function buildPrompt(query, groups) {
  return `${PROMPT_HEADER}\n\nSearch title: ${query}\n\nCandidates:\n${groups.map(describe).join('\n')}`;
}

function readRanking(data, size) {
  const seen = new Set();
  const result = [];

  for (const entry of data) {
    const index = Number(entry?.i) - 1;
    const confidence = Number(entry?.confidence);

    if (Number.isInteger(index) && index >= 0 && index < size && !seen.has(index)) {
      seen.add(index);
      result.push({
        index,
        confidence: Number.isFinite(confidence) ? Math.min(Math.max(confidence, 0), 1) : 0.5,
      });
    }
  }

  return result.sort((a, b) => b.confidence - a.confidence);
}

function applyOrder(shortlist, order) {
  const used = new Set(order.map((entry) => entry.index));

  const ranked = order.map((entry) => ({
    ...shortlist[entry.index].group,
    confidence: entry.confidence,
  }));
  const rest = shortlist
    .filter((_, index) => !used.has(index))
    .map((entry) => ({ ...entry.group, confidence: 0 }));

  return [...ranked, ...rest];
}

function bySimilarity(shortlist) {
  return shortlist.map((entry) => ({
    ...entry.group,
    confidence: Math.min(entry.score, FALLBACK_CAP),
  }));
}

export async function rankGroups(query, groups, { useAi = true } = {}) {
  if (groups.length === 0) return { groups: [], method: 'none', aiFailed: false };

  const shortlist = groups
    .map((group) => ({ group, score: bestSimilarity(query, titlesOf(group)) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_GROUPS);

  const exact = shortlist.filter((entry) => entry.score === 1);

  if (exact.length === 1) {
    return {
      method: 'exact',
      aiFailed: false,
      groups: shortlist.map((entry) => ({
        ...entry.group,
        confidence: entry === exact[0] ? EXACT_CONFIDENCE : Math.min(entry.score, OTHER_CAP),
      })),
    };
  }

  let aiFailed = false;

  if (useAi) {
    try {
      const { data } = await generateJson(
        buildPrompt(query, shortlist.map((entry) => entry.group)),
        { maxWaitMs: 0 }
      );

      if (Array.isArray(data)) {
        return {
          method: 'ai',
          aiFailed: false,
          groups: applyOrder(shortlist, readRanking(data, shortlist.length)),
        };
      }

      aiFailed = true;
    } catch (error) {
      if (!(error instanceof AiUnavailableError)) throw error;
      console.warn(`[rank] AI unavailable, using similarity: ${error.message}`);
      aiFailed = true;
    }
  }

  return { method: 'similarity', aiFailed, groups: bySimilarity(shortlist) };
}