// File: client/src/components/CoverRail/CoverRail.jsx
// Purpose: Titled horizontal rail of fixed-size covers that open the chapter source, with scroll arrows, optional item actions, and an empty state.

import { useRef } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon/Icon.jsx';
import './CoverRail.css';

const SCROLL_SHARE = 0.8;

function RailLink({ item, children }) {
  const href = item.latestSourceUrl || item.bookmarkUrl;

  if (href) {
    return (
      <a className="rail__link" href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  }

  return (
    <Link className="rail__link" to="/library">
      {children}
    </Link>
  );
}

export default function CoverRail({ title, items, empty, busyId = '', onDetails, onMarkRead }) {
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
          {items.map((item) => (
            <li key={item.id} className="rail__item">
              <RailLink item={item}>
                <span className="rail__frame">
                  <span className="rail__cover">
                    {item.coverUrl ? (
                      <img src={item.coverUrl} alt={item.title} loading="lazy" />
                    ) : (
                      <span className="rail__no-cover">No cover</span>
                    )}
                    {item.hasNewChapter && <span className="rail__new">New</span>}
                  </span>
                  <span className="rail__band">
                    <span>Ch. {item.currentChapter}</span>
                    {item.latestKnownChapter ? <span>Latest {item.latestKnownChapter}</span> : null}
                  </span>
                </span>
                <span className="rail__name" title={item.title}>{item.title}</span>
              </RailLink>

              {(onDetails || onMarkRead) && (
                <div className="rail__actions">
                  {onDetails && (
                    <button
                      type="button"
                      className="rail__action"
                      disabled={busyId === item.id}
                      onClick={() => onDetails(item)}
                    >
                      Details
                    </button>
                  )}
                  {onMarkRead && item.hasNewChapter && (
                    <button
                      type="button"
                      className="rail__action"
                      disabled={busyId === item.id}
                      onClick={() => onMarkRead(item)}
                    >
                      Mark read
                    </button>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}