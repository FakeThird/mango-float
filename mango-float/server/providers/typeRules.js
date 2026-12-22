// File: server/providers/typeRules.js
// Purpose: Resolves the media type from base format, country of origin, and adult flag, and detects adult genre names; adult Korean or Chinese works become pornhwa.

const CHINESE_COUNTRIES = ['CN', 'TW', 'HK'];
const ADULT_GENRES = ['hentai', 'erotica', 'adult'];

export function hasAdultGenre(names = []) {
  return names.some((name) => ADULT_GENRES.includes(String(name).trim().toLowerCase()));
}

export function resolveType({ base = 'manga', country = '', adult = false }) {
  if (base === 'novel') return 'novel';

  const korean = country === 'KR' || base === 'manhwa';
  const chinese = CHINESE_COUNTRIES.includes(country) || base === 'manhua';

  if (korean || chinese) {
    if (adult) return 'pornhwa';
    return korean ? 'manhwa' : 'manhua';
  }

  return base;
}