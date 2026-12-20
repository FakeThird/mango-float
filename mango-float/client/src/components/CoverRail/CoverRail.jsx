// File: client/src/components/CoverRail/CoverRail.jsx
// Purpose: Titled horizontal rail of fixed-size covers with scroll arrows and an empty state.

import { useRef } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon/Icon.jsx';
import './CoverRail.css';

const SCROLL_SHARE = 0.8;

export default function CoverRail({ title, items, empty }) {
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
                <Link className="rail__link" to="/library">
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
                </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}