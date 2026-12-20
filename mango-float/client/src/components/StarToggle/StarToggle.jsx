// File: client/src/components/StarToggle/StarToggle.jsx
// Purpose: Toggle button marking media as starred, which includes it in the daily update check.

import './StarToggle.css';
import Icon from '../Icon/Icon.jsx';

export default function StarToggle({ starred, onToggle }) {
  const className = starred ? 'star-toggle star-toggle--on' : 'star-toggle';

  return (
    <button
      type="button"
      className={className}
      aria-pressed={starred}
      title={starred ? 'Checked daily for new chapters' : 'Not checked for new chapters'}
      onClick={onToggle}
    >
    <Icon name="bookmark" filled={starred} />
    {starred ? 'Tracking' : 'Track'}
    </button>
  );
}