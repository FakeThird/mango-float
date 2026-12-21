// File: client/src/components/MediaGrid/MediaGrid.jsx
// Purpose: Responsive grid of media cards with an empty-state message.

import MediaCard from '../MediaCard/MediaCard.jsx';
import './MediaGrid.css';

export default function MediaGrid({
  items,
  showAdult,
  emptyMessage = 'No media saved yet.',
  onToggleStar,
  onDetails,
  onEdit,
  onDelete,
}) {
  if (items.length === 0) {
    return <p className="media-grid__empty">{emptyMessage}</p>;
  }

  return (
    <div className="media-grid">
      {items.map((item) => (
        <MediaCard
          key={item.id}
          media={item}
          showAdult={showAdult}
          onToggleStar={onToggleStar}
          onDetails={onDetails}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}