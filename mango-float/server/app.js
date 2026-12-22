// File: server/app.js
// Purpose: Builds the Express app; registers middleware and routes.

import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import mediaRoutes from './routes/media.routes.js';
import lookupRoutes from './routes/lookup.routes.js';
import updatesRoutes from './routes/updates.routes.js';
import homeRoutes from './routes/home.routes.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(cors({ origin: env.clientOrigin }));
app.use(express.json());
    
app.use('/api/home', homeRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/lookup', lookupRoutes);
app.use('/api/updates', updatesRoutes);

app.use(errorHandler);

export default app;