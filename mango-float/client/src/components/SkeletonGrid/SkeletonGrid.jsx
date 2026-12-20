// File: client/src/components/SkeletonGrid/SkeletonGrid.jsx
// Purpose: Shimmering placeholder cards shown in the library while media loads.

import './SkeletonGrid.css';

export default function SkeletonGrid({ count = 8 }) {
  return (
    <div className="skeleton-grid" aria-busy="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="skeleton-card">
          <div className="skeleton-card__cover" />
          <div className="skeleton-card__line" />
          <div className="skeleton-card__line skeleton-card__line--short" />
        </div>
      ))}
    </div>
  );
}