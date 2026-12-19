// File: client/src/components/MediaDetails/MediaDetails.jsx
// Purpose: Read-only dialog showing the full saved metadata of one media entry.

import Modal from '../Modal/Modal.jsx';
import {
  READING_STATUS_OPTIONS,
  TYPE_OPTIONS,
  labelFor,
} from '../../constants/mediaOptions.js';
import './MediaDetails.css';

const STATISTIC_LABELS = [
  ['score', 'Score'],
  ['rank', 'Rank'],
  ['popularity', 'Popularity'],
  ['members', 'Members'],
  ['favourites', 'Favourites'],
  ['scoredBy', 'Rated by'],
];

function formatDates(start, end) {
  if (start && end) return `${start} to ${end}`;
  if (start) return `Since ${start}`;
  if (end) return `Until ${end}`;
  return '';
}

function formatStatistics(statistics = {}) {
  return STATISTIC_LABELS.filter(([key]) => statistics[key] != null)
    .map(([key, label]) => `${label} ${statistics[key]}`)
    .join(' · ');
}

function formatStaff(staff = []) {
  return staff.map((member) => (member.role ? `${member.name} (${member.role})` : member.name)).join(', ');
}

function Row({ label, children }) {
  if (children == null || children === '') return null;

  return (
    <div className="media-details__row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default function MediaDetails({ media, onClose }) {
  const progress = media.totalChapters
    ? `${media.currentChapter} / ${media.totalChapters}`
    : String(media.currentChapter);

  return (
    <Modal title={media.title} onClose={onClose}>
      <div className="media-details">
        {media.synopsis && (
          <section>
            <h3>Synopsis</h3>
            <p className="media-details__text">{media.synopsis}</p>
          </section>
        )}

        {media.background && (
          <section>
            <h3>Background</h3>
            <p className="media-details__text">{media.background}</p>
          </section>
        )}

        <dl className="media-details__list">
          <Row label="Type">
            {labelFor(TYPE_OPTIONS, media.type)}
            {media.isAdult ? ' · 18+' : ''}
          </Row>
          <Row label="Reading">
            {`${labelFor(READING_STATUS_OPTIONS, media.readingStatus)} · chapter ${progress}`}
          </Row>
          <Row label="Author">{media.author}</Row>
          <Row label="Staff">{formatStaff(media.staff)}</Row>
          <Row label="Published">{formatDates(media.startDate, media.endDate)}</Row>
          <Row label="Genres">{(media.genres ?? []).join(', ')}</Row>
          <Row label="Tags">{(media.tags ?? []).join(', ')}</Row>
          <Row label="Serialization">{(media.serialization ?? []).join(', ')}</Row>
          <Row label="Source material">{media.sourceMaterial}</Row>
          <Row label="Statistics">{formatStatistics(media.statistics)}</Row>
          <Row label="Other titles">{(media.otherTitles ?? []).join(' · ')}</Row>
          <Row label="Bookmark">
            {media.bookmarkUrl ? (
              <a href={media.bookmarkUrl} target="_blank" rel="noopener noreferrer">
                Open bookmark
              </a>
            ) : null}
          </Row>
        </dl>
      </div>
    </Modal>
  );
}