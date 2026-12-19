// File: tools/bookmark-import/importRoutes.js
// Purpose: API routes for the review page: queue summary, series lookups, merged records, saving, dismissing, skipping, and finishing.

import { Router } from 'express';
import * as storage from '../../server/services/storage.service.js';
import { buildMedia } from '../../server/utils/mediaSchema.js';
import { buildRecord } from '../../server/services/recordBuilder.service.js';
import { ProviderError } from '../../server/providers/http.js';
import { parseSources } from '../../server/utils/sourceList.js';
import {
  addToLibraryKeys,
  buildLibraryKeys,
  isInLibrary,
  mediaKeys,
} from '../../server/utils/libraryKeys.js';
import { createSeriesLookup } from './seriesLookup.js';

const PREFETCH_COUNT = 3;
const MIN_QUERY_LENGTH = 2;

export function createImportRouter({ series, library, cache, removal, onFinish }) {
  const router = Router();
  const lookupSeries = createSeriesLookup(cache);

  let libraryKeys = buildLibraryKeys(library);
  const libraryUrls = new Set(library.map((item) => item.bookmarkUrl).filter(Boolean));

  const findSeries = (value) => series[Number(value)] ?? null;

  function summary() {
    const counts = { saved: 0, dismissed: 0, skipped: 0 };
    const pending = [];

    for (const item of series) {
      if (item.status === 'pending') pending.push(item.index);
      else counts[item.status] += 1;
    }

    return { total: series.length, ...counts, pending };
  }

  const describe = (item) => ({
    index: item.index,
    query: item.query,
    currentChapter: item.currentChapter,
    methods: item.methods,
    bookmarks: item.bookmarks,
  });

  const annotate = (lookup) => ({
    ...lookup,
    results: lookup.results.map((result) => ({
      ...result,
      inLibrary: isInLibrary(libraryKeys, result.sources),
    })),
  });

  function bestBookmark(item) {
    return [...item.bookmarks].sort((a, b) => b.chapter - a.chapter)[0];
  }

  function prefetch(index) {
    let queued = 0;

    for (let next = index + 1; next < series.length && queued < PREFETCH_COUNT; next += 1) {
      if (series[next].status === 'pending' && series[next].query.length >= MIN_QUERY_LENGTH) {
        lookupSeries(series[next].query).catch(() => {});
        queued += 1;
      }
    }
  }

  router.get('/summary', (req, res) => {
    res.json(summary());
  });

  router.get('/series/:index', async (req, res) => {
    const item = findSeries(req.params.index);
    if (!item) return res.status(404).json({ error: 'Series not found' });

    prefetch(item.index);

    if (item.query.length < MIN_QUERY_LENGTH) {
      return res.json({ ...describe(item), lookup: null, lookupError: 'Title too short to search.' });
    }

    try {
      res.json({ ...describe(item), lookup: annotate(await lookupSeries(item.query)) });
    } catch (error) {
      res.json({ ...describe(item), lookup: null, lookupError: error.message });
    }
  });

  router.get('/lookup', async (req, res, next) => {
    const query = String(req.query.q ?? '').trim();

    if (query.length < MIN_QUERY_LENGTH) {
      return res.status(400).json({ error: `Query must be at least ${MIN_QUERY_LENGTH} characters` });
    }

    try {
      res.json(annotate(await lookupSeries(query)));
    } catch (error) {
      next(error);
    }
  });

  router.post('/record', async (req, res, next) => {
    const sources = parseSources(req.body);
    if (!sources) return res.status(400).json({ error: 'Invalid sources' });

    try {
      res.json(await buildRecord(sources));
    } catch (error) {
      if (error instanceof ProviderError) return res.status(502).json({ error: error.message });
      next(error);
    }
  });

  router.post('/series/:index/save', async (req, res, next) => {
    const item = findSeries(req.params.index);
    if (!item) return res.status(404).json({ error: 'Series not found' });
    if (item.status !== 'pending') return res.status(409).json({ error: 'Series already handled' });

    const best = bestBookmark(item);
    const result = buildMedia({ ...(req.body?.fields ?? {}), source: 'bookmark', bookmarkUrl: best.url });

    if (result.errors) return res.status(400).json({ errors: result.errors });

    const duplicate =
      mediaKeys(result.media).some((key) => libraryKeys.has(key)) || libraryUrls.has(best.url);
    if (duplicate) return res.status(409).json({ error: 'Already in the library' });

    try {
      const saved = await storage.insert(result.media);

      libraryKeys = addToLibraryKeys(libraryKeys, saved);
      libraryUrls.add(best.url);
      item.status = 'saved';
      removal.add(item.bookmarks.map((bookmark) => bookmark.url));

      res.status(201).json({ id: saved.id });
    } catch (error) {
      next(error);
    }
  });

  router.post('/series/:index/dismiss', (req, res) => {
    const item = findSeries(req.params.index);
    if (!item || item.status !== 'pending') return res.status(404).json({ error: 'Series not found' });

    item.status = 'dismissed';
    removal.add(item.bookmarks.map((bookmark) => bookmark.url));
    res.json({ ok: true });
  });

  router.post('/series/:index/skip', (req, res) => {
    const item = findSeries(req.params.index);
    if (!item || item.status !== 'pending') return res.status(404).json({ error: 'Series not found' });

    item.status = 'skipped';
    res.json({ ok: true });
  });

  router.post('/finish', (req, res) => {
    res.json({ ok: true });
    onFinish(summary());
  });

  return router;
}