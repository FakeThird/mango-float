// File: client/src/components/AdultToggle/AdultToggle.jsx
// Purpose: Eye switch labeled "18+" that shows or blurs 18+ covers; shared by the Home, Library and Search pages.

import Icon from '../Icon/Icon.jsx';
import './AdultToggle.css';

export default function AdultToggle({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label="Show 18+ covers"
      title={checked ? '18+ covers shown' : '18+ covers blurred'}
      className={checked ? 'adult-toggle adult-toggle--on' : 'adult-toggle'}
      onClick={() => onChange(!checked)}
    >
      <Icon name={checked ? 'eye' : 'eye-off'} />
      <span>18+</span>
    </button>
  );
}