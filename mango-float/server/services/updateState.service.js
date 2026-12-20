// File: server/services/updateState.service.js
// Purpose: Reads and writes the update-check run state (last run summary) in updates-state.json.

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STATE_FILE = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'data',
  'updates-state.json'
);

const DEFAULT_STATE = { lastRun: null };

export async function getState() {
  try {
    return { ...DEFAULT_STATE, ...JSON.parse(await fs.readFile(STATE_FILE, 'utf8')) };
  } catch (error) {
    if (error.code === 'ENOENT' || error instanceof SyntaxError) return { ...DEFAULT_STATE };
    throw error;
  }
}

export async function saveState(state) {
  const tempFile = `${STATE_FILE}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(state, null, 2), 'utf8');
  await fs.rename(tempFile, STATE_FILE);
}