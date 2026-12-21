// File: client/src/api/client.js
// Purpose: Fetch wrapper for the Mango Float API; the only module that calls the server.

const BASE_URL = '/api';

async function request(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (response.status === 204) return null;

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const message = body?.error ?? body?.errors?.join(', ') ?? `Request failed (${response.status})`;
    throw new Error(message);
  }

  return body;
} 

export const api = {
  listMedia: () => request('/media'),
  getMedia: (id) => request(`/media/${id}`),
  createMedia: (data) => request('/media', { method: 'POST', body: JSON.stringify(data) }),
  updateMedia: (id, data) => request(`/media/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteMedia: (id) => request(`/media/${id}`, { method: 'DELETE' }),
  lookup: (query, { providers, raw = false } = {}) => {
    const params = new URLSearchParams({ q: query });
    if (providers?.length) params.set('providers', providers.join(','));
    if (raw) params.set('mode', 'raw');
    return request(`/lookup?${params}`);
  },
  lookupRecord: (sources) =>
    request('/lookup/record', { method: 'POST', body: JSON.stringify({ sources }) }),
  home: () => request('/home'),
  runUpdateCheck: () => request('/updates/run', { method: 'POST', body: '{}' }),
  updateStatus: () => request('/updates/status'),
};