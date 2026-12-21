// File: client/src/components/CoverRail/CoverRail.jsx
// Purpose: Titled horizontal rail of fixed-size covers with corner actions (mark read left, details right), a plain two-line title link, scroll arrows, and an empty state.

import { useRef } from 'react';
import Icon from '../Icon/Icon.jsx';
import MediaLink from '../MediaLink/MediaLink.jsx';
import './CoverRail.css';

const SCROLL_SHARE = 0.8;

export default function CoverRail({
  title,
  items,
  empty,
  showAdult = false,
  busyId = '',
  onDetails,
  onMarkRead,
}) {
  const track = useRef(null);

  function scrollRail(direction) {
    const node = track.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    node.scrollBy({
      left: direction * node.clientWidth * SCROLL_SHARE,
      behavior: reduced ? 'auto' : 'smooth',
    });
  }

  return (
    <section className="rail">
      <header className="rail__header">
        <h2>{title}</h2>
        {items.length > 0 && (
          <div className="rail__controls">
            <button type="button" aria-label={`Scroll ${title} back`} onClick={() => scrollRail(-1)}>
              <Icon name="arrow-left" />
            </button>
            <button type="button" aria-label={`Scroll ${title} forward`} onClick={() => scrollRail(1)}>
              <Icon name="arrow-right" />
            </button>
          </div>
        )}
      </header>

      {items.length === 0 ? (
        <p className="rail__empty">{empty}</p>
      ) : (
        <ul className="rail__track" ref={track} tabIndex={0} aria-label={title}>
          {items.map((item) => {
            const coverHidden = item.isAdult && !showAdult;
            const busy = busyId === item.id;

            return (
              <li key={item.id} className="rail__item">
                <div className="rail__frame">
                  <div className={coverHidden ? 'rail__cover rail__cover--hidden' : 'rail__cover'}>
                    {item.coverUrl ? (
                      <img src={item.coverUrl} alt="" loading="lazy" />
                    ) : (
                      <span className="rail__no-cover">No cover</span>
                    )}
                    {item.hasNewChapter && <span className="rail__new">New</span>}
                    {item.isAdult && <span className="rail__adult">18+</span>}

                    {(onDetails || onMarkRead) && (
                      <div className="rail__actions">
                        {onMarkRead && item.hasNewChapter && (
                          <button
                            type="button"
                            className="corner-button corner-button--accent"
                            aria-label={`Mark ${item.title} as read`}
                            title="Mark read"
                            disabled={busy}
                            onClick={() => onMarkRead(item)}
                          >
                            <Icon name="check" />
                          </button>
                        )}
                        {onDetails && (
                          <button
                            type="button"
                            className="corner-button rail__details"
                            aria-label={`Details for ${item.title}`}
                            title="Details"
                            disabled={busy}
                            onClick={() => onDetails(item)}
                          >
                            <Icon name="info" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="rail__band">
                    <span>Ch. {item.currentChapter}</span>
                    {item.latestKnownChapter ? <span>Latest {item.latestKnownChapter}</span> : null}
                  </div>
                </div>

                <MediaLink item={item} className="rail__link" title={item.title}>
                  {item.title}
                </MediaLink>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}