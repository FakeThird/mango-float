// File: server/routes/home.routes.js
// Purpose: Maps the /api/home endpoint to the home controller.

import { Router } from 'express';
import { homeItems } from '../controllers/home.controller.js';

const router = Router();

router.get('/', homeItems);

export default router;