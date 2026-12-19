// File: server/providers/http.js
// Purpose: Shared JSON request helper for providers: per-provider throttling, timeout, retry with backoff, identifying User-Agent.

import { env } from '../config/env.js';
import { PROVIDERS } from '../config/providers.js';
import { createLimiter } from '../services/ratelimit.service.js';

const MAX_ATTEMPTS = 3;
const BACKOFF_MS = 1000;
const TIMEOUT_MS = 20000;
const MAX_RETRY_WAIT_MS = 30000;

const limiters = new Map();

export class ProviderError extends Error {
  constructor(message, status = 502, provider = '') {
    super(message);
    this.name = 'ProviderError';
    this.status = status;
    this.provider = provider;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function getLimiter(provider) {
  if (!limiters.has(provider)) {
    limiters.set(provider, createLimiter(PROVIDERS[provider].limits));
  }
  return limiters.get(provider);
}

function shouldRetry(status) {
  return status === 429 || status >= 500;
}

function retryWaitMs(response, attempt) {
  const seconds = Number(response.headers.get('retry-after'));
  const fromHeader = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 0;
  return Math.min(Math.max(fromHeader, BACKOFF_MS * attempt), MAX_RETRY_WAIT_MS);
}

async function discardBody(response) {
  try {
    await response.body?.cancel();
  } catch {
    /* body already closed */
  }
}

export async function requestJson(provider, url, { method = 'GET', headers = {}, body } = {}) {
  const label = PROVIDERS[provider].label;
  const limiter = getLimiter(provider);

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    let response;

    try {
      response = await limiter(() =>
        fetch(url, {
          method,
          body,
          headers: { Accept: 'application/json', 'User-Agent': env.userAgent, ...headers },
          signal: AbortSignal.timeout(TIMEOUT_MS),
        })
      );
    } catch {
      if (attempt < MAX_ATTEMPTS) {
        await sleep(BACKOFF_MS * attempt);
        continue;
      }
      throw new ProviderError(`${label} unreachable`, 502, provider);
    }

    if (response.ok) return response.json();

    await discardBody(response);

    if (shouldRetry(response.status) && attempt < MAX_ATTEMPTS) {
      await sleep(retryWaitMs(response, attempt));
      continue;
    }

    if (shouldRetry(response.status) && attempt < MAX_ATTEMPTS) {
      await sleep(retryWaitMs(response, attempt));
      continue;
    }

    throw new ProviderError(`${label} request failed (${response.status})`, response.status, provider);
  }

  throw new ProviderError(`${label} request failed`, 502, provider);
}