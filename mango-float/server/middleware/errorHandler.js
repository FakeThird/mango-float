// File: server/middleware/errorHandler.js
// Purpose: Converts uncaught errors into JSON error responses.

export function errorHandler(error, req, res, next) {
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
}