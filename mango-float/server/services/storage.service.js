// File: server/services/storage.service.js
// Purpose: Reads and writes media.json; the only module that touches the file.

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyDefaults } from '../utils/mediaSchema.js';

const DATA_FILE = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'data',
  'media.json'
);

let writeQueue = Promise.resolve();

async function readAll() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(raw).map(applyDefaults);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function writeAll(items) {
  const tempFile = `${DATA_FILE}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(items, null, 2), 'utf8');
  await fs.rename(tempFile, DATA_FILE);
}

function enqueue(task) {
  const run = writeQueue.then(task);
  writeQueue = run.catch(() => {});
  return run;
}

export async function getAll() {
  return readAll();
}

export async function getById(id) {
  const items = await readAll();
  return items.find((item) => item.id === id) ?? null;
}

export function insert(media) {
  return enqueue(async () => {
    const items = await readAll();
    items.push(media);
    await writeAll(items);
    return media;
  });
}

export function update(id, fields) {
  return enqueue(async () => {
    const items = await readAll();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return null;
    items[index] = { ...items[index], ...fields };
    await writeAll(items);
    return items[index];
  });
}

export function remove(id) {
  return enqueue(async () => {
    const items = await readAll();
    const next = items.filter((item) => item.id !== id);
    if (next.length === items.length) return false;
    await writeAll(next);
    return true;
  });
}