// File: server/index.js
// Purpose: Server entry point; starts listening on the configured port.

import app from './app.js';
import { env } from './config/env.js';

app.listen(env.port, () => {
  console.log(`Mango Float API running on http://localhost:${env.port}`);
});