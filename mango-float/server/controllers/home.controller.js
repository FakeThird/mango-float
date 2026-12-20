// File: server/controllers/home.controller.js
// Purpose: Handles the Home page request: returns every media entry in its slim form.

import * as storage from '../services/storage.service.js';
import { toHomeItem } from '../services/homeSummary.service.js';

export async function homeItems(req, res, next) {
  try {
    const items = await storage.getAll();
    res.json({ items: items.map(toHomeItem) });
  } catch (error) {
    next(error);
  }
}