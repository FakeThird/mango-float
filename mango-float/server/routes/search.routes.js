// File: server/routes/search.routes.js
// Purpose: Maps /api/search endpoints to search controller handlers.

import { Router } from 'express';
import { search, detail } from '../controllers/search.controller.js';

const router = Router();

router.get('/', search);
router.get('/:malId', detail);

export default router;