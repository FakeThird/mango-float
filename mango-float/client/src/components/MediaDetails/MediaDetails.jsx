// File: client/src/components/MediaDetails/MediaDetails.jsx
// Purpose: Dialog profile of one media entry: cover and key facts, synopsis, chips, detail rows, and a footer with edit, delete, and open-bookmark actions.

import FactGrid from '../FactGrid/FactGrid.jsx';
import Icon from '../Icon/Icon.jsx';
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

function ChipSection({ title, items, chipClass }) {
  if (!items?.length) return null;

  return (
    <section>
      <h3>{title}</h3>
      <ul className="media-details__chips">
        {items.map((item) => (
          <li key={item} className={chipClass}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export default function MediaDetails({ media, showAdult = false, onClose, onEdit, onDelete }) {
  const coverHidden = media.isAdult && !showAdult;
  const chapter = media.totalChapters
    ? `${media.currentChapter} / ${media.totalChapters}`
    : String(media.currentChapter);

  const facts = [
    { label: 'Status', value: labelFor(READING_STATUS_OPTIONS, media.readingStatus) },
    { label: 'Chapter', value: chapter },
    {
      label: 'Rating',
      value: media.rating ? (
        <>
          <Icon name="star" filled />
          {media.rating}/10
        </>
      ) : (
        'Unrated'
      ),
    },
    { label: 'Tracking', value: media.starred ? 'On' : 'Off' },
  ];

  const hasActions = Boolean(onEdit || onDelete || media.bookmarkUrl);

  const footer = hasActions ? (
    <div className="media-details__actions">
      {onDelete ? (
        <button
          type="button"
          className="media-details__delete"
          onClick={() => onDelete(media)}
        >
          <Icon name="trash" /> Delete
        </button>
      ) : (
        <span />
      )}

      <div className="media-details__group">
        {media.bookmarkUrl && (
          <a
            className="btn-link"
            href={media.bookmarkUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Icon name="external" /> Open bookmark
          </a>
        )}
        {onEdit && (
          <button type="button" className="btn-primary" onClick={() => onEdit(media)}>
            <Icon name="pencil" /> Edit
          </button>
        )}
      </div>
    </div>
  ) : null;

  return (
    <Modal title={media.title} onClose={onClose} footer={footer}>
      <div className="media-details">
        <div className="media-details__summary">
          <div
            className={
              coverHidden
                ? 'media-details__cover media-details__cover--hidden'
                : 'media-details__cover'
            }
          >
            {media.coverUrl ? (
              <img src={media.coverUrl} alt={coverHidden ? 'Hidden cover' : media.title} />
            ) : (
              <span className="media-details__no-cover">No cover</span>
            )}
          </div>

          <div className="media-details__summary-info">
            <ul className="media-details__badges">
              <li className="media-details__badge">{labelFor(TYPE_OPTIONS, media.type)}</li>
              {media.isAdult && (
                <li className="media-details__badge media-details__badge--adult">18+</li>
              )}
            </ul>
            <FactGrid facts={facts} columns={2} />
          </div>
        </div>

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

        <ChipSection title="Genres" items={media.genres} chipClass="media-details__genre" />
        <ChipSection title="Tags" items={media.tags} chipClass="media-details__tag" />

        <dl className="media-details__list">
          <Row label="Author">{media.author}</Row>
          <Row label="Staff">{formatStaff(media.staff)}</Row>
          <Row label="Published">{formatDates(media.startDate, media.endDate)}</Row>
          <Row label="Serialization">{(media.serialization ?? []).join(', ')}</Row>
          <Row label="Source material">{media.sourceMaterial}</Row>
          <Row label="Statistics">{formatStatistics(media.statistics)}</Row>
          <Row label="Other titles">{(media.otherTitles ?? []).join(' · ')}</Row>
        </dl>
      </div>
    </Modal>
  );
}