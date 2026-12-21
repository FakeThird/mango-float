// File: client/src/components/LibraryFilter/LibraryFilter.jsx
// Purpose: Library filter controls: media types (multi-select) and starred state.

import { TYPE_OPTIONS } from '../../constants/mediaOptions.js';
import './LibraryFilter.css';

const STARRED_OPTIONS = [
  { value: 'any', label: 'Any' },
  { value: 'starred', label: 'Starred' },
  { value: 'unstarred', label: 'Not starred' },
];

export default function LibraryFilter({ filter, onChange }) {
  function toggleType(value) {
    const types = filter.types.includes(value)
      ? filter.types.filter((entry) => entry !== value)
      : [...filter.types, value];

    onChange({ ...filter, types });
  }

  return (
    <div className="library-filter">
      <fieldset className="library-filter__group">
        <legend>Type</legend>
        {TYPE_OPTIONS.map((option) => (
          <label key={option.value} className="library-filter__option">
            <input
              type="checkbox"
              checked={filter.types.includes(option.value)}
              onChange={() => toggleType(option.value)}
            />
            {option.label}
          </label>
        ))}
      </fieldset>

      <fieldset className="library-filter__group">
        <legend>Starred</legend>
        {STARRED_OPTIONS.map((option) => (
          <label key={option.value} className="library-filter__option">
            <input
              type="radio"
              name="library-starred"
              checked={filter.starred === option.value}
              onChange={() => onChange({ ...filter, starred: option.value })}
            />
            {option.label}
          </label>
        ))}
      </fieldset>
    </div>
  );
}