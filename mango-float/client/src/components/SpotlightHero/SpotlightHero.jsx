// File: client/src/components/SpotlightHero/SpotlightHero.jsx
// Purpose: Home hero: kicker and pager on top, title/chips with the open button beside them, a three-line synopsis, and the pager dots as the last row.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import ChapterCheckTip from '../ChapterCheckTip/ChapterCheckTip.jsx';
import Icon from '../Icon/Icon.jsx';
import {
  READING_STATUS_OPTIONS,
  TYPE_OPTIONS,
  labelFor,
} from '../../constants/mediaOptions.js';
import './SpotlightHero.css';

function buildChips(media) {
  return [
    labelFor(TYPE_OPTIONS, media.type),
    labelFor(READING_STATUS_OPTIONS, media.readingStatus),
    `Ch. ${media.currentChapter}${media.latestKnownChapter ? ` of ${media.latestKnownChapter}` : ''}`,
    ...(media.genres ?? []).slice(0, 3),
  ];
}

export default function SpotlightHero({ items, showAdult, check }) {
  const [view, setView] = useState({ index: 0, direction: 'next' });
  const count = items.length;
  const index = Math.min(view.index, Math.max(count - 1, 0));
  const media = items[index];

  const step = (offset) =>
    setView({
      index: (index + offset + count) % count,
      direction: offset > 0 ? 'next' : 'prev',
    });

  const jump = (target) =>
    setView({ index: target, direction: target > index ? 'next' : 'prev' });

  const coverHidden = media?.isAdult && !showAdult;
  const coverClass = coverHidden
    ? 'spotlight__cover spotlight__cover--hidden spotlight__swap'
    : 'spotlight__cover spotlight__swap';

  return (
    <section className="spotlight" aria-label="Featured series">
      {media ? (
        <div className={`spotlight__stage spotlight__stage--${view.direction}`}>
          <div key={`cover-${media.id}`} className={coverClass}>
            {media.coverUrl ? (
              <img src={media.coverUrl} alt={coverHidden ? 'Hidden cover' : media.title} />
            ) : (
              <span className="spotlight__no-cover">No cover</span>
            )}
            {media.isAdult && <span className="spotlight__adult">18+</span>}
          </div>

          <div className="spotlight__info">
            <div className="spotlight__head">
                <p key={`kicker-${media.id}`} className="spotlight__kicker spotlight__swap">
                {media.hasNewChapter ? 'New chapter waiting' : 'On your shelf'}
                </p>

                {count > 1 && (
                <div className="spotlight__pager">
                    <span className="spotlight__count">{index + 1} / {count}</span>
                    <button type="button" aria-label="Previous series" onClick={() => step(-1)}>
                    <Icon name="arrow-left" />
                    </button>
                    <button type="button" aria-label="Next series" onClick={() => step(1)}>
                    <Icon name="arrow-right" />
                    </button>
                </div>
                )}
            </div>

            <div key={`body-${media.id}`} className="spotlight__body spotlight__swap" aria-live="polite">
                <div className="spotlight__top">
                <div className="spotlight__heading">
                    <h1 className="spotlight__title" title={media.title}>{media.title}</h1>
                    <ul className="spotlight__chips">
                    {buildChips(media).map((chip, position) => (
                        <li key={`${chip}-${position}`} className="spotlight__chip">{chip}</li>
                    ))}
                    </ul>
                </div>

                <Link className="spotlight__cta" to="/library">
                    Open library <Icon name="arrow-right" />
                </Link>
                </div>

                {media.synopsis && <p className="spotlight__synopsis">{media.synopsis}</p>}
            </div>

            {count > 1 && (
                <ul className="spotlight__dots" aria-label="Choose a featured series">
                {items.map((item, position) => (
                    <li key={item.id}>
                    <button
                        type="button"
                        className={position === index ? 'spotlight__dot spotlight__dot--on' : 'spotlight__dot'}
                        aria-label={`Show ${item.title}`}
                        aria-current={position === index ? 'true' : undefined}
                        onClick={() => jump(position)}
                    />
                    </li>
                ))}
                </ul>
            )}
          </div>
        </div>
      ) : (
        <div className="spotlight__empty">
          <h1 className="spotlight__title">Your shelf is empty</h1>
          <p>Search the databases and add a series to see it featured here.</p>
          <Link className="spotlight__cta" to="/search">Find a series</Link>
        </div>
      )}

      <ChapterCheckTip {...check} />
    </section>
  );
}