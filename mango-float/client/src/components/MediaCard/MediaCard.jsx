// File: client/src/components/MediaCard/MediaCard.jsx
// Purpose: Displays one media entry with cover, details, track toggle, and edit/delete actions.

import StarToggle from '../StarToggle/StarToggle.jsx';
import {
  READING_STATUS_OPTIONS,
  TYPE_OPTIONS,
  labelFor,
} from '../../constants/mediaOptions.js';
import './MediaCard.css';

export default function MediaCard({ media, onToggleStar, onEdit, onDelete }) {
  const progress = media.totalChapters
    ? `Ch. ${media.currentChapter} / ${media.totalChapters}`
    : `Ch. ${media.currentChapter}`;

  return (
    <article className="media-card">
      <div className="media-card__cover">
        {media.coverUrl ? (
          <img src={media.coverUrl} alt={media.title} loading="lazy" />
        ) : (
          <div className="media-card__placeholder">No cover</div>
        )}
        {media.hasNewChapter && <span className="media-card__new">New chapter</span>}
      </div>

      <div className="media-card__body">
        <h3 className="media-card__title">{media.title}</h3>
        <p className="media-card__meta">
          {labelFor(TYPE_OPTIONS, media.type)}
          {media.author ? ` · ${media.author}` : ''}
        </p>
        <p className="media-card__meta">
          {labelFor(READING_STATUS_OPTIONS, media.readingStatus)} · {progress}
        </p>
        <p className="media-card__rating">
          {media.rating ? `★ ${media.rating}/10` : 'Unrated'}
        </p>

        <div className="media-card__actions">
          <StarToggle starred={media.starred} onToggle={() => onToggleStar(media)} />
          <button type="button" onClick={() => onEdit(media)}>
            Edit
          </button>
          <button type="button" onClick={() => onDelete(media)}>
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}