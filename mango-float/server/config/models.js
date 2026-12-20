// File: server/config/models.js
// Purpose: Ordered AI model list used by the model rotator; the first entry is preferred.

export const MODELS = [
  'gemini-helium',
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3-flash-preview',
  'gemma-4-26B',
  'gemma-4-31B',
];

export const supportsSearch = (model) => model.startsWith('gemini-');