// File: client/src/components/MediaCard/MediaCard.jsx
// Purpose: One media entry as a graham-cracker card. Card mode shows the cover with chapter band, title, author and facts; review mode is a horizontal row with a small cover at the start, the same details, and a delete button outside.

import FactGrid from '../FactGrid/FactGrid.jsx';
import Icon from '../Icon/Icon.jsx';
import ProgressBar from '../ProgressBar/ProgressBar.jsx';
import StarToggle from '../StarToggle/StarToggle.jsx';
import {
  READING_STATUS_OPTIONS,
  TYPE_OPTIONS,
  labelFor,
} from '../../constants/mediaOptions.js';
import './MediaCard.css';

export default function MediaCard({
  media,
  mode = 'cards',
  showAdult,
  onToggleStar,
  onDetails,
  onDelete,
}) {
  const coverHidden = media.isAdult && !showAdult;
  const coverClass = coverHidden ? 'media-card__cover media-card__cover--hidden' : 'media-card__cover';
  const sourceUrl = media.bookmarkUrl || media.latestSourceUrl;
  const total = media.totalChapters;
  const progressMax = total || media.latestKnownChapter;
  const chapterLabel = total
    ? `Ch. ${media.currentChapter} / ${total}`
    : `Ch. ${media.currentChapter}`;
  const type = labelFor(TYPE_OPTIONS, media.type);

  const status = { label: 'Status', value: labelFor(READING_STATUS_OPTIONS, media.readingStatus) };
  const rating = {
    label: 'Rating',
    value: media.rating ? (
      <>
        <Icon name="star" filled />
        {media.rating}/10
      </>
    ) : (
      'Unrated'
    ),
  };

  const progress = (
    <ProgressBar
      variant="strip"
      value={progressMax > 0 ? media.currentChapter : 0}
      max={progressMax || 1}
      label={`Reading progress: ${chapterLabel}`}
    />
  );

  const detailsButton = (
    <button
      type="button"
      className="corner-button"
      aria-label={`Details for ${media.title}`}
      title="Details"
      onClick={() => onDetails(media)}
    >
      <Icon name="info" />
    </button>
  );

  if (mode === 'review') {
    return (
      <article className="media-card media-card--review">
        <div
          className={
            coverHidden
              ? 'media-card__review-cover media-card__review-cover--hidden'
              : 'media-card__review-cover'
          }
        >
          {media.coverUrl ? (
            <img src={media.coverUrl} alt={coverHidden ? 'Hidden cover' : media.title} loading="lazy" />
          ) : (
            <div className="media-card__placeholder">No cover</div>
          )}

          {sourceUrl && (
            <a
              className="media-card__cover-link"
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${media.title}`}
              title={media.title}
            />
          )}
        </div>

        <div className="media-card__review-main">
          <div className="media-card__review-head">
            <div className="media-card__review-title">
              {sourceUrl ? (
                <a href={sourceUrl} target="_blank" rel="noopener noreferrer" title={media.title}>
                  {media.title}
                </a>
              ) : (
                <span title={media.title}>{media.title}</span>
              )}
            </div>

            <div className="media-card__review-badges">
              {media.hasNewChapter && (
                <span className="media-card__badge media-card__badge--new">New chapter</span>
              )}
              {media.isAdult && (
                <span className="media-card__badge media-card__badge--adult">18+</span>
              )}
            </div>

            <div className="media-card__review-actions">
              <StarToggle iconOnly starred={media.starred} onToggle={() => onToggleStar(media)} />
              {detailsButton}
            </div>
          </div>

          <p className="media-card__author">
            <Icon name="user" /> {media.author || 'Unknown author'}
          </p>

          <FactGrid
            facts={[
              { label: 'Type', value: type },
              { label: 'Chapter', value: total ? `${media.currentChapter} / ${total}` : media.currentChapter },
              status,
              rating,
            ]}
            columns={4}
          />
          {progress}
        </div>

        <button
          type="button"
          className="media-card__remove"
          aria-label={`Delete ${media.title}`}
          onClick={() => onDelete(media)}
        >
          <Icon name="trash" />
          Delete
        </button>
      </article>
    );
  }

  return (
    <article className="media-card">
      <div className={coverClass}>
        {media.coverUrl ? (
          <img src={media.coverUrl} alt={coverHidden ? 'Hidden cover' : media.title} loading="lazy" />
        ) : (
          <div className="media-card__placeholder">No cover</div>
        )}

        {sourceUrl && (
          <a
            className="media-card__cover-link"
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${media.title}`}
            title={media.title}
          />
        )}

        {media.hasNewChapter && (
          <span className="media-card__badge media-card__badge--new">New chapter</span>
        )}
        {media.isAdult && <span className="media-card__badge media-card__badge--adult">18+</span>}

        <div className="media-card__corners">
          <StarToggle iconOnly starred={media.starred} onToggle={() => onToggleStar(media)} />
          {detailsButton}
        </div>
      </div>

      <div className="media-card__band">
        <span className="media-card__type">{type}</span>
        <span className="media-card__chapter">{chapterLabel}</span>
      </div>
      {progress}

      <div className="media-card__body">
        <div className="media-card__title-zone">
          <h3 className="media-card__title" title={media.title}>
            {media.title}
          </h3>
        </div>
        <p className="media-card__author">
          <Icon name="user" /> {media.author || 'Unknown author'}
        </p>
        <FactGrid facts={[status, rating]} columns="split" />
      </div>
    </article>
  );
}