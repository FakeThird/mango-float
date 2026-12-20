// File: client/src/components/ProgressBar/ProgressBar.jsx
// Purpose: Accessible progress bar (native element) styled as a mango fill on a graham track.

import './ProgressBar.css';

export default function ProgressBar({ value, max, label, variant = 'pill' }) {
  return (
    <progress
      className={`progress progress--${variant}`}
      value={Math.min(value, max || 1)}
      max={max || 1}
      aria-label={label}
    />
  );
}