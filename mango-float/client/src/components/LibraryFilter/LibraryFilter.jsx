// File: client/src/components/LibraryFilter/LibraryFilter.jsx
// Purpose: Library sort and filter controls: sort order and direction, reading status, media types, and starred state.

import { READING_STATUS_OPTIONS, TYPE_OPTIONS } from '../../constants/mediaOptions.js';
import { SORT_OPTIONS } from '../../utils/librarySort.js';
import './LibraryFilter.css';

const STARRED_OPTIONS = [
  { value: 'any', label: 'Any' },
  { value: 'starred', label: 'Starred' },
  { value: 'unstarred', label: 'Not starred' },
];

const toggleValue = (list, value) =>
  list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value];

export default function LibraryFilter({ filter, onChange }) {
  const sortOption = SORT_OPTIONS.find((option) => option.key === filter.sort.key) ?? SORT_OPTIONS[0];
  const otherDirection = sortOption.defaultDirection === 'asc' ? 'desc' : 'asc';

  function changeSort(key) {
    const option = SORT_OPTIONS.find((entry) => entry.key === key);
    onChange({ ...filter, sort: { key, direction: option.defaultDirection } });
  }

  return (
    <div className="library-filter">
      <fieldset className="library-filter__group">
        <legend>Sort by</legend>
        <select
          value={filter.sort.key}
          aria-label="Sort by"
          onChange={(event) => changeSort(event.target.value)}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
        </select>
        {[sortOption.defaultDirection, otherDirection].map((direction) => (
          <label key={direction} className="library-filter__option">
            <input
              type="radio"
              name="library-sort-direction"
              checked={filter.sort.direction === direction}
              onChange={() => onChange({ ...filter, sort: { ...filter.sort, direction } })}
            />
            {sortOption.labels[direction]}
          </label>
        ))}
      </fieldset>

      <fieldset className="library-filter__group">
        <legend>Reading status</legend>
        {READING_STATUS_OPTIONS.map((option) => (
          <label key={option.value} className="library-filter__option">
            <input
              type="checkbox"
              checked={filter.statuses.includes(option.value)}
              onChange={() =>
                onChange({ ...filter, statuses: toggleValue(filter.statuses, option.value) })
              }
            />
            {option.label}
          </label>
        ))}
      </fieldset>

      <fieldset className="library-filter__group">
        <legend>Type</legend>
        {TYPE_OPTIONS.map((option) => (
          <label key={option.value} className="library-filter__option">
            <input
              type="checkbox"
              checked={filter.types.includes(option.value)}
              onChange={() => onChange({ ...filter, types: toggleValue(filter.types, option.value) })}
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