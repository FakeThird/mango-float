// File: tools/bookmark-import/importRoutes.js
// Purpose: API routes for the review page: bookmark list, MAL matching, saving entries, and finishing.

import { Router } from 'express';
import { MalError } from '../../server/services/mal.service.js';
import * as storage from '../../server/services/storage.service.js';
import { buildMedia } from '../../server/utils/mediaSchema.js';
import { findCandidates } from './matcher.js';

const MIN_QUERY_LENGTH = 3;

export function createImportRouter({ items, onFinish }) {
  const router = Router();

  router.get('/items', (req, res) => {
    res.json(items);
  });

  router.get('/match', async (req, res) => {
    const query = String(req.query.q ?? '').trim();
    if (query.length < MIN_QUERY_LENGTH) {
      return res
        .status(400)
        .json({ error: `Query must be at least ${MIN_QUERY_LENGTH} characters` });
    }

    try {
      res.json(await findCandidates(query));
    } catch (error) {
      if (error instanceof MalError) return res.status(502).json({ error: error.message });
      throw error;
    }
  });

  router.post('/save', async (req, res) => {
    const result = buildMedia({ ...req.body, source: 'bookmark' });
    if (result.errors) return res.status(400).json({ errors: result.errors });

    const { malId, bookmarkUrl } = result.media;
    const library = await storage.getAll();
    const duplicate = library.some(
      (item) =>
        (malId && item.malId === malId) || (bookmarkUrl && item.bookmarkUrl === bookmarkUrl)
    );
    if (duplicate) return res.status(409).json({ error: 'Already in library' });

    res.status(201).json(await storage.insert(result.media));
  });

  router.post('/finish', (req, res) => {
    res.json({ ok: true });
    onFinish(req.body ?? {});
  });

  return router;
}