// File: client/src/utils/libraryKeys.js
// Purpose: Builds provider:id keys for saved media so search results can be matched against the library.

export function mediaKeys(media) {
  const keys = [];

  if (media.malId) keys.push(`mal:${media.malId}`);

  for (const [provider, id] of Object.entries(media.externalIds ?? {})) {
    if (id != null) keys.push(`${provider}:${id}`);
  }

  return keys;
}

export function buildLibraryKeys(items) {
  return new Set(items.flatMap(mediaKeys));
}

export function addToLibraryKeys(keys, media) {
  return new Set([...keys, ...mediaKeys(media)]);
}

export function isInLibrary(keys, sources) {
  return sources.some((source) => keys.has(`${source.provider}:${source.providerId}`));
}