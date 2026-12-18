// File: server/routes/media.routes.js
// Purpose: Maps /api/media endpoints to media controller handlers.

import { Router } from 'express';
import {
  listMedia,
  getMedia,
  createMedia,
  updateMedia,
  deleteMedia,
} from '../controllers/media.controller.js';

const router = Router();

router.get('/', listMedia);
router.get('/:id', getMedia);
router.post('/', createMedia);
router.put('/:id', updateMedia);
router.delete('/:id', deleteMedia);

export default router;