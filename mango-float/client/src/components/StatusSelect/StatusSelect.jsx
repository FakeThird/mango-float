// File: client/src/components/StatusSelect/StatusSelect.jsx
// Purpose: Dropdown for choosing a reading status.

import { READING_STATUS_OPTIONS } from '../../constants/mediaOptions.js';

export default function StatusSelect({ value, onChange, id }) {
  return (
    <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
      {READING_STATUS_OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}