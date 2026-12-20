// File: server/services/homeSummary.service.js
// Purpose: Builds the slim item list for the Home page: only the fields its rails, stats, and insights use.

const SYNOPSIS_LIMIT = 240;

function shorten(text) {
  if (typeof text !== 'string') return '';
  if (text.length <= SYNOPSIS_LIMIT) return text;
  return `${text.slice(0, SYNOPSIS_LIMIT - 1).trimEnd()}…`;
}

export function toHomeItem(media) {
  return {
    id: media.id,
    title: media.title,
    type: media.type,
    isAdult: media.isAdult,
    coverUrl: media.coverUrl,
    synopsis: shorten(media.synopsis),
    genres: media.genres,
    readingStatus: media.readingStatus,
    rating: media.rating,
    starred: media.starred,
    hasNewChapter: media.hasNewChapter,
    currentChapter: media.currentChapter,
    latestKnownChapter: media.latestKnownChapter,
    latestSourceUrl: media.latestSourceUrl,
    bookmarkUrl: media.bookmarkUrl,
  };
}