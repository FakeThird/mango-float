// File: server/routes/lookup.routes.js
// Purpose: Maps /api/lookup endpoints to lookup controller handlers.

import { Router } from 'express';
import { lookup, record } from '../controllers/lookup.controller.js';

const router = Router();

router.get('/', lookup);
router.post('/record', record);

export default router;