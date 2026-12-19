// File: server/services/modelRotator.service.js
// Purpose: Runs prompts across the model list, pausing failed models and falling through to the next one.

import { MODELS } from '../config/models.js';
import { generateText, AiError } from './gemini.service.js';
import { extractJson } from '../utils/extractJson.js';

const PAUSE_MS = {
  quota: 60_000,
  quota_daily: 3_600_000,
  unavailable: 30_000,
  empty: 10_000,
  bad_request: 300_000,
  model_missing: 86_400_000,
  unknown: 30_000,
};

const MAX_WAIT_MS = 120_000;
const MAX_ROUNDS = MODELS.length * 2;

const pausedUntil = new Map();

export class AiUnavailableError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AiUnavailableError';
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function pause(model, kind, extraMs = 0) {
  const duration = Math.max(PAUSE_MS[kind] ?? PAUSE_MS.unknown, extraMs);
  pausedUntil.set(model, Date.now() + duration);
}

function firstAvailable() {
  const now = Date.now();
  return MODELS.find((model) => (pausedUntil.get(model) ?? 0) <= now) ?? null;
}

function msUntilAvailable() {
  const earliest = Math.min(...MODELS.map((model) => pausedUntil.get(model) ?? 0));
  return Math.max(0, earliest - Date.now());
}

export async function generateWithRotation(prompt) {
  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    const model = firstAvailable();

    if (!model) {
      const wait = msUntilAvailable();
      if (wait > MAX_WAIT_MS) {
        throw new AiUnavailableError(
          `All AI models are paused for another ${Math.ceil(wait / 1000)} seconds`
        );
      }
      await sleep(wait + 50);
      continue;
    }

    try {
      return { text: await generateText(model, prompt), model };
    } catch (error) {
      if (!(error instanceof AiError)) throw error;

      if (error.kind === 'auth') {
        throw new AiUnavailableError(`AI authentication failed: ${error.message}`);
      }

      pause(model, error.kind, error.retryAfterMs);
      console.warn(`[ai] ${model} paused (${error.kind}): ${error.message.slice(0, 140)}`);
    }
  }

  throw new AiUnavailableError('All AI models failed');
}

export async function generateJson(prompt) {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const { text, model } = await generateWithRotation(prompt);
    const data = extractJson(text);

    if (data !== null) return { data, model };

    pause(model, 'empty');
  }

  throw new AiUnavailableError('AI returned invalid JSON');
}

export function getModelStatus() {
  const now = Date.now();
  return MODELS.map((model) => ({
    model,
    pausedForMs: Math.max(0, (pausedUntil.get(model) ?? 0) - now),
  }));
}