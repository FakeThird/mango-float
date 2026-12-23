// File: client/src/components/MediaGrid/MediaGrid.jsx
// Purpose: Responsive grid of media cards. Cards pour in, leave smoothly when filtered or deleted, and the rest glide to their new places.

import { useEffect, useLayoutEffect, useRef } from 'react';
import { useAnimatedList } from '../../hooks/useAnimatedList.js';
import MediaCard from '../MediaCard/MediaCard.jsx';
import './MediaGrid.css';

// EXIT_MS must equal --duration-base in tokens.css (the pour-out animation length).
const EXIT_MS = 320;
const GLIDE_MS = 380;
const GLIDE_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

export default function MediaGrid({
  items,
  showAdult,
  mode = 'cards',
  emptyMessage = 'No media saved yet.',
  onToggleStar,
  onDetails,
  onDelete,
}) {
  const rows = useAnimatedList(items, EXIT_MS);
  const gridRef = useRef(null);
  const spots = useRef(new Map());

  // After every change, slide cards that moved from their old spot to the new one.
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const next = new Map();

    for (const node of grid.children) {
      const id = node.dataset.id;
      const spot = { left: node.offsetLeft, top: node.offsetTop };
      const before = spots.current.get(id);

      next.set(id, spot);

      if (before && !reduced && !node.dataset.leaving) {
        const dx = before.left - spot.left;
        const dy = before.top - spot.top;

        if (dx !== 0 || dy !== 0) {
          node.animate(
            [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
            { duration: GLIDE_MS, easing: GLIDE_EASING }
          );
        }
      }
    }

    spots.current = next;
  }, [rows, mode]);

  // A resized window changes every position; forget the old ones so nothing glides from stale spots.
  useEffect(() => {
    const forget = () => spots.current.clear();
    window.addEventListener('resize', forget);
    return () => window.removeEventListener('resize', forget);
  }, []);

  if (rows.length === 0) {
    return <p className="media-grid__empty">{emptyMessage}</p>;
  }

  const gridClass =
    mode === 'review' ? 'media-grid media-grid--review pour-stagger' : 'media-grid pour-stagger';

  return (
    <div className={gridClass} ref={gridRef}>
      {rows.map(({ item, leaving }) => (
        <div
          key={item.id}
          data-id={item.id}
          data-leaving={leaving ? 'true' : undefined}
          aria-hidden={leaving ? 'true' : undefined}
          className={leaving ? 'media-grid__item media-grid__item--leaving' : 'media-grid__item'}
        >
          <MediaCard
            media={item}
            mode={mode}
            showAdult={showAdult}
            onToggleStar={onToggleStar}
            onDetails={onDetails}
            onDelete={onDelete}
          />
        </div>
      ))}
    </div>
  );
}