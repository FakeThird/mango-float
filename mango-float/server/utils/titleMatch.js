// File: server/utils/titleMatch.js
// Purpose: Title normalization and similarity scoring for duplicate grouping and ranking fallback.

export const squash = (text) =>
  String(text ?? '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');

function bigrams(text) {
  const grams = new Map();

  for (let index = 0; index < text.length - 1; index += 1) {
    const gram = text.slice(index, index + 2);
    grams.set(gram, (grams.get(gram) ?? 0) + 1);
  }

  return grams;
}

export function similarity(a, b) {
  const left = squash(a);
  const right = squash(b);

  if (!left || !right) return 0;
  if (left === right) return 1;
  if (left.length < 2 || right.length < 2) return 0;

  const leftGrams = bigrams(left);
  const rightGrams = bigrams(right);
  let overlap = 0;

  for (const [gram, count] of leftGrams) {
    overlap += Math.min(count, rightGrams.get(gram) ?? 0);
  }

  return (2 * overlap) / (left.length - 1 + (right.length - 1));
}

export function bestSimilarity(query, titles) {
  return Math.max(0, ...titles.map((title) => similarity(query, title)));
}

const TRAILING_QUALIFIER = /\s*[([][^)\]]*[)\]]\s*$/;

export function titleKeys(candidate) {
  const keys = new Set();

  for (const title of [candidate.title, ...candidate.otherTitles]) {
    keys.add(squash(title));
    keys.add(squash(title.replace(TRAILING_QUALIFIER, '')));
  }

  return new Set([...keys].filter((key) => key.length >= 3));
}