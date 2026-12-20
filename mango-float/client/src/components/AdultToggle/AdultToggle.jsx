// File: client/src/components/AdultToggle/AdultToggle.jsx
// Purpose: Labeled switch that shows or blurs 18+ covers; shared by the Library and Search pages.

import Icon from '../Icon/Icon.jsx';
import './AdultToggle.css';

export default function AdultToggle({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={checked ? 'adult-toggle adult-toggle--on' : 'adult-toggle'}
      onClick={() => onChange(!checked)}
    >
      <Icon name={checked ? 'eye' : 'eye-off'} />
      <span>18+ covers</span>
      <span className="adult-toggle__state">{checked ? 'Shown' : 'Blurred'}</span>
    </button>
  );
}