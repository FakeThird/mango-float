// File: client/src/components/SpotlightHero/SpotlightHero.jsx
// Purpose: Home hero featuring one series on a solid graham panel.

import { Link } from 'react-router-dom';
import {
  READING_STATUS_OPTIONS,
  TYPE_OPTIONS,
  labelFor,
} from '../../constants/mediaOptions.js';
import './SpotlightHero.css';

export default function SpotlightHero({ media }) {
  const chips = [
    labelFor(TYPE_OPTIONS, media.type),
    labelFor(READING_STATUS_OPTIONS, media.readingStatus),
    `Ch. ${media.currentChapter}${media.latestKnownChapter ? ` of ${media.latestKnownChapter}` : ''}`,
    ...(media.genres ?? []).slice(0, 3),
  ];

  return (
    <section className="spotlight">
      {media.coverUrl ? (
        <img className="spotlight__cover" src={media.coverUrl} alt={media.title} />
      ) : (
        <div className="spotlight__cover spotlight__cover--empty">No cover</div>
      )}

      <div className="spotlight__info">
        <p className="spotlight__kicker">
          {media.hasNewChapter ? 'New chapter waiting' : 'On your shelf'}
        </p>
        <h1 className="spotlight__title">{media.title}</h1>
        <ul className="spotlight__chips">
          {chips.map((chip) => (
            <li key={chip} className="spotlight__chip">{chip}</li>
          ))}
        </ul>
        {media.synopsis && <p className="spotlight__synopsis">{media.synopsis}</p>}
        <Link className="spotlight__cta" to="/library">Open library</Link>
      </div>
    </section>
  );
}