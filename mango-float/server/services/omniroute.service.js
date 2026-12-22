// File: server/services/omniroute.service.js
// Purpose: Sends one prompt to a local OmniRoute gateway (OpenAI-compatible chat completions) and returns the text; throws a classified AiError on failure.

import { env } from '../config/env.js';
import { AiError } from './gemini.service.js';

const TIMEOUT_MS = 90000;
const LABEL = 'omniroute';

export function canServe(search = false) {
  return Boolean(env.omnirouteApiKey) && (!search || Boolean(env.omnirouteSearchModel));
}

function classify(status) {
  if (status === 401 || status === 403) return 'auth';
  if (status === 429) return 'quota';
  if (status === 400 || status === 404) return 'bad_request';
  if (status >= 500) return 'unavailable';
  return 'unknown';
}

function readText(content) {
  const raw = Array.isArray(content) ? content.map((part) => part?.text ?? '').join('') : content;
  return typeof raw === 'string' ? raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim() : '';
}

export async function generateText(prompt, { search = false } = {}) {
  const model = search ? env.omnirouteSearchModel : env.omnirouteModel;
  let response;

  try {
    response = await fetch(`${env.omnirouteBaseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.omnirouteApiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0,
        stream: false,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new AiError('OmniRoute is not reachable', { kind: 'unavailable', model: LABEL });
  }

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = body?.error;
    const message = typeof detail === 'string' ? detail : (detail?.message ?? `HTTP ${response.status}`);
    const retryAfter = Number(response.headers.get('retry-after'));

    throw new AiError(message, {
      kind: classify(response.status),
      status: response.status,
      model: LABEL,
      retryAfterMs: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 0,
    });
  }

  const text = readText(body?.choices?.[0]?.message?.content);

  if (!text) throw new AiError('Empty response', { kind: 'empty', model: LABEL });

  return text;
}