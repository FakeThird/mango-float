// File: server/services/gemini.service.js
// Purpose: Sends one prompt to one Gemini API model and returns the text; throws a classified AiError on failure.

import { env } from '../config/env.js';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const TIMEOUT_MS = 60000;

export class AiError extends Error {
  constructor(message, { kind = 'unknown', status = 0, model = '', retryAfterMs = 0 } = {}) {
    super(message);
    this.name = 'AiError';
    this.kind = kind;
    this.status = status;
    this.model = model;
    this.retryAfterMs = retryAfterMs;
  }
}

function classify(status, raw) {
  if (status === 401 || status === 403 || /API key not valid/i.test(raw)) return 'auth';
  if (status === 404) return 'model_missing';
  if (status === 429) return /PerDay/i.test(raw) ? 'quota_daily' : 'quota';
  if (status === 400) return 'bad_request';
  if (status >= 500) return 'unavailable';
  return 'unknown';
}

function retryDelayMs(response, body, message) {
  const header = Number(response.headers.get('retry-after'));
  if (Number.isFinite(header) && header > 0) return header * 1000;

  const info = (body?.error?.details ?? []).find((detail) => detail.retryDelay);
  const raw = info?.retryDelay ?? /retry in ([\d.]+)s/i.exec(message)?.[1];
  const seconds = parseFloat(raw);

  return Number.isFinite(seconds) ? Math.ceil(seconds * 1000) : 0;
}

export async function generateText(model, prompt, { search = false } = {}) {
  if (!env.geminiApiKey) {
    throw new AiError('GEMINI_API_KEY is not set', { kind: 'auth', status: 401, model });
  }

  let response;

  try {
    response = await fetch(`${API_BASE}/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.geminiApiKey },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        ...(search ? { tools: [{ google_search: {} }] } : {}),
        generationConfig: { temperature: 0 },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new AiError(`${model} unreachable`, { kind: 'unavailable', model });
  }

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const message = body?.error?.message ?? `HTTP ${response.status}`;
    throw new AiError(message, {
      kind: classify(response.status, JSON.stringify(body ?? {})),
      status: response.status,
      model,
      retryAfterMs: retryDelayMs(response, body, message),
    });
  }

  const parts = body?.candidates?.[0]?.content?.parts ?? [];
  const text = parts
    .filter((part) => !part.thought)
    .map((part) => part.text ?? '')
    .join('')
    .trim();

  if (!text) throw new AiError('Empty response', { kind: 'empty', model });

  return text;
}