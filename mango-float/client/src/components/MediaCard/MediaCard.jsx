// File: client/src/components/MediaCard/MediaCard.jsx
// Purpose: One media entry as a graham-cracker card: cover with corner track and details buttons, chapter band with progress, title zone, and fact grid.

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

export default function MediaCard({ media, showAdult, onToggleStar, onDetails }) {
  const coverHidden = media.isAdult && !showAdult;
  const coverClass = coverHidden ? 'media-card__cover media-card__cover--hidden' : 'media-card__cover';
  const total = media.totalChapters;
  const progressMax = total || media.latestKnownChapter;
  const chapterLabel = total
    ? `Ch. ${media.currentChapter} / ${total}`
    : `Ch. ${media.currentChapter}`;
  const sourceUrl = media.latestSourceUrl || media.bookmarkUrl;

  const facts = [
    { label: 'Status', value: labelFor(READING_STATUS_OPTIONS, media.readingStatus) },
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
  ];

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
            title={`Open ${media.title}`}
          />
        )}

        {media.hasNewChapter && (
          <span className="media-card__badge media-card__badge--new">New chapter</span>
        )}
        {media.isAdult && <span className="media-card__badge media-card__badge--adult">18+</span>}

        <div className="media-card__corners">
          <StarToggle iconOnly starred={media.starred} onToggle={() => onToggleStar(media)} />
          <button
            type="button"
            className="corner-button"
            aria-label={`Details for ${media.title}`}
            title="Details"
            onClick={() => onDetails(media)}
          >
            <Icon name="info" />
          </button>
        </div>
      </div>

      <div className="media-card__band">
        <span className="media-card__type">{labelFor(TYPE_OPTIONS, media.type)}</span>
        <span className="media-card__chapter">{chapterLabel}</span>
      </div>
      <ProgressBar
        variant="strip"
        value={progressMax > 0 ? media.currentChapter : 0}
        max={progressMax || 1}
        label={`Reading progress: ${chapterLabel}`}
      />

      <div className="media-card__body">
        <div className="media-card__title-zone">
          <h3 className="media-card__title" title={media.title}>
            {media.title}
          </h3>
        </div>
        <p className="media-card__author">
          <Icon name="user" /> {media.author || 'Unknown author'}
        </p>
        <FactGrid facts={facts} columns="split" />
      </div>
    </article>
  );
}