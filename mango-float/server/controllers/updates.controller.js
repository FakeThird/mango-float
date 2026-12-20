// File: server/controllers/updates.controller.js
// Purpose: Handles update requests: starred media with new chapters, starting a check, and check status.

import * as storage from '../services/storage.service.js';
import { getProgress, startUpdateCheck } from '../services/updateChecker.service.js';
import { getState } from '../services/updateState.service.js';

async function readStatus() {
  const { lastRun } = await getState();
  return { ...getProgress(), lastRun };
}

export async function listUpdates(req, res, next) {
  try {
    const items = (await storage.getAll()).filter((media) => media.starred && media.hasNewChapter);
    res.json({ items, status: await readStatus() });
  } catch (error) {
    next(error);
  }
}

export async function runCheck(req, res, next) {
  try {
    const started = startUpdateCheck('manual');
    res.status(202).json({ started, status: await readStatus() });
  } catch (error) {
    next(error);
  }
}

export async function checkStatus(req, res, next) {
  try {
    res.json(await readStatus());
  } catch (error) {
    next(error);
  }
}