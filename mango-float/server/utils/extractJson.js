// File: server/utils/extractJson.js
// Purpose: Extracts and parses the first JSON object or array from AI text output; returns null when invalid.

export function extractJson(text) {
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  const start = cleaned.search(/[[{]/);
  if (start === -1) return null;

  const closing = cleaned[start] === '[' ? ']' : '}';
  const end = cleaned.lastIndexOf(closing);
  if (end <= start) return null;

  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}