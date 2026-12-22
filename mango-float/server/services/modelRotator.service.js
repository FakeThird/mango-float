// File: server/services/modelRotator.service.js
// Purpose: Runs prompts through the AI tiers: Gemini API models first, then OmniRoute, then gives up so callers use their no-AI fallback.

import { env } from '../config/env.js';
import { MODELS, supportsSearch } from '../config/models.js';
import { generateText as generateGemini, AiError } from './gemini.service.js';
import { canServe, generateText as generateOmniroute } from './omniroute.service.js';
import { extractJson } from '../utils/extractJson.js';

const PAUSE_MS = {
  auth: 3_600_000,
  quota: 60_000,
  quota_daily: 3_600_000,
  unavailable: 30_000,
  empty: 10_000,
  bad_request: 300_000,
  model_missing: 86_400_000,
  unknown: 30_000,
};

const OMNIROUTE = 'omniroute';
const MAX_WAIT_MS = 120_000;

const pausedUntil = new Map();
let lastTier = '';

export class AiUnavailableError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AiUnavailableError';
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const poolFor = (search) => (search ? MODELS.filter(supportsSearch) : MODELS);

function pause(name, kind, extraMs = 0) {
  const duration = Math.max(PAUSE_MS[kind] ?? PAUSE_MS.unknown, extraMs);
  pausedUntil.set(name, Date.now() + duration);
}

function firstAvailable(pool) {
  const now = Date.now();
  return pool.find((model) => (pausedUntil.get(model) ?? 0) <= now) ?? null;
}

function msUntilAvailable(pool) {
  const earliest = Math.min(...pool.map((model) => pausedUntil.get(model) ?? 0));
  return Math.max(0, earliest - Date.now());
}

function noteTier(tier) {
  if (tier === lastTier) return;

  lastTier = tier;
  console.log(`[ai] now using ${tier === OMNIROUTE ? 'OmniRoute' : 'the Gemini API'}`);
}

async function tryOmniroute(prompt, search) {
  const ready = canServe(search) && (pausedUntil.get(OMNIROUTE) ?? 0) <= Date.now();
  if (!ready) return null;

  try {
    const text = await generateOmniroute(prompt, { search });
    noteTier(OMNIROUTE);
    return { text, model: OMNIROUTE };
  } catch (error) {
    if (!(error instanceof AiError)) throw error;

    pause(OMNIROUTE, error.kind, error.retryAfterMs);
    console.warn(`[ai] OmniRoute paused (${error.kind}): ${error.message.slice(0, 140)}`);
    return null;
  }
}

export async function generateWithRotation(
  prompt,
  { search = false, maxWaitMs = MAX_WAIT_MS } = {}
) {
  if (!env.aiEnabled) throw new AiUnavailableError('AI is turned off (AI_ENABLED=false)');

  const pool = poolFor(search);

  for (let round = 0; round <= pool.length * 2; round += 1) {
    const model = firstAvailable(pool);

    if (!model) {
      const backup = await tryOmniroute(prompt, search);
      if (backup) return backup;

      const wait = pool.length > 0 ? msUntilAvailable(pool) : Infinity;

      if (wait > maxWaitMs) {
        throw new AiUnavailableError(
          pool.length === 0
            ? 'No AI backend can serve this request'
            : `All AI models are paused for another ${Math.ceil(wait / 1000)} seconds`
        );
      }

      await sleep(wait + 50);
      continue;
    }

    try {
      const text = await generateGemini(model, prompt, { search });
      noteTier('gemini');
      return { text, model };
    } catch (error) {
      if (!(error instanceof AiError)) throw error;

      if (error.kind === 'auth') MODELS.forEach((entry) => pause(entry, 'auth'));
      else pause(model, error.kind, error.retryAfterMs);

      console.warn(`[ai] ${model} paused (${error.kind}): ${error.message.slice(0, 140)}`);
    }
  }

  throw new AiUnavailableError('All AI tiers failed');
}

export async function generateJson(prompt, options = {}) {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const { text, model } = await generateWithRotation(prompt, options);
    const data = extractJson(text);

    if (data !== null) return { data, model };

    pause(model, 'empty');
  }

  throw new AiUnavailableError('AI returned invalid JSON');
}

export function getModelStatus() {
  const now = Date.now();
  const status = (name) => ({ model: name, pausedForMs: Math.max(0, (pausedUntil.get(name) ?? 0) - now) });

  const entries = MODELS.map(status);
  if (canServe(false)) entries.push(status(OMNIROUTE));

  return entries;
}