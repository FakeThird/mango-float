// File: server/controllers/media.controller.js
// Purpose: Handles media CRUD requests; validates input, keeps the new-chapter flag in sync, and calls storage.

import * as storage from '../services/storage.service.js';
import { buildMedia, buildUpdate, computeNewChapter } from '../utils/mediaSchema.js';

export async function listMedia(req, res) {
  res.json(await storage.getAll());
}

export async function getMedia(req, res) {
  const media = await storage.getById(req.params.id);
  if (!media) return res.status(404).json({ error: 'Media not found' });
  res.json(media);
}

export async function createMedia(req, res) {
  const result = buildMedia(req.body ?? {});
  if (result.errors) return res.status(400).json({ errors: result.errors });
  res.status(201).json(await storage.insert(result.media));
}

export async function updateMedia(req, res) {
  const result = buildUpdate(req.body ?? {});
  if (result.errors) return res.status(400).json({ errors: result.errors });

  const existing = await storage.getById(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Media not found' });

  const fields = { ...result.fields };
  fields.hasNewChapter = computeNewChapter({ ...existing, ...fields });

  res.json(await storage.update(req.params.id, fields));
}

export async function deleteMedia(req, res) {
  const removed = await storage.remove(req.params.id);
  if (!removed) return res.status(404).json({ error: 'Media not found' });
  res.status(204).end();
}