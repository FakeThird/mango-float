// File: client/src/constants/mediaOptions.js
// Purpose: Option lists and labels for media types and reading statuses, matching the server schema.

export const READING_STATUS_OPTIONS = [
  { value: 'continuing', label: 'Continuing' },
  { value: 'dropped', label: 'Dropped' },
  { value: 'finished', label: 'Finished' },
  { value: 'not_started', label: "Haven't started" },
];

export const TYPE_OPTIONS = [
  { value: 'manga', label: 'Manga' },
  { value: 'manhwa', label: 'Manhwa' },
  { value: 'manhua', label: 'Manhua' },
  { value: 'webtoon', label: 'Webtoon' },
  { value: 'novel', label: 'Novel' },
  { value: 'other', label: 'Other' },
  { value: 'pornhwa', label: 'Pornhwa' },
];

export const PUBLISH_STATUS_OPTIONS = [
  { value: 'publishing', label: 'Publishing' },
  { value: 'finished', label: 'Finished' },
  { value: 'hiatus', label: 'On hiatus' },
  { value: 'unknown', label: 'Unknown' },
];

export function labelFor(options, value) {
  return options.find((option) => option.value === value)?.label ?? value;
}