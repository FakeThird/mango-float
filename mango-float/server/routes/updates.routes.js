// File: server/routes/updates.routes.js
// Purpose: Maps /api/updates endpoints to updates controller handlers.

import { Router } from 'express';
import { listUpdates, runCheck, checkStatus } from '../controllers/updates.controller.js';

const router = Router();

router.get('/', listUpdates);
router.get('/status', checkStatus);
router.post('/run', runCheck);

export default router;