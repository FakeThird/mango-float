// File: client/src/components/StarToggle/StarToggle.jsx
// Purpose: Toggle button marking media as starred (included in the daily update check); labeled, or icon-only for cover corners.

import Icon from '../Icon/Icon.jsx';
import './StarToggle.css';

export default function StarToggle({ starred, onToggle, iconOnly = false }) {
  const base = iconOnly ? 'corner-button' : 'star-toggle';
  const onClass = iconOnly ? 'corner-button--accent' : 'star-toggle--on';
  const className = starred ? `${base} ${onClass}` : base;

  return (
    <button
      type="button"
      className={className}
      aria-pressed={starred}
      aria-label={iconOnly ? 'Check this series for new chapters' : undefined}
      title={starred ? 'Checked daily for new chapters' : 'Not checked for new chapters'}
      onClick={onToggle}
    >
      <Icon name="bookmark" filled={starred} />
      {!iconOnly && (starred ? 'Tracking' : 'Track')}
    </button>
  );
}