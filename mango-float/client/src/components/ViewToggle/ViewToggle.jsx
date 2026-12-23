// File: client/src/components/ViewToggle/ViewToggle.jsx
// Purpose: Pill switch that turns the library's review mode (covers only, quick delete) on or off.

import Icon from '../Icon/Icon.jsx';
import './ViewToggle.css';

export default function ViewToggle({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label="Review mode"
      title={checked ? 'Review mode: covers only' : 'Switch to review mode'}
      className={checked ? 'view-toggle view-toggle--on' : 'view-toggle'}
      onClick={() => onChange(!checked)}
    >
      <Icon name="list" />
      <span>Review</span>
    </button>
  );
}