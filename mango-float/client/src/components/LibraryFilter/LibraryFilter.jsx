// File: client/src/components/LibraryFilter/LibraryFilter.jsx
// Purpose: Library sort and filter controls: sort field with one direction button, reading status, media types, and a single tracked filter button.

import { READING_STATUS_OPTIONS, TYPE_OPTIONS } from '../../constants/mediaOptions.js';
import { SORT_OPTIONS } from '../../utils/librarySort.js';
import Icon from '../Icon/Icon.jsx';
import './LibraryFilter.css';

// One button steps through these in order; the stored values stay the same as before.
const TRACKED_STATES = [
  { value: 'any', label: 'Any', icon: 'star', filled: false },
  { value: 'starred', label: 'Tracked', icon: 'star', filled: true },
  { value: 'unstarred', label: 'Not tracked', icon: 'star-off', filled: false },
];

const toggleValue = (list, value) =>
  list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value];

export default function LibraryFilter({ filter, onChange }) {
  const sortOption = SORT_OPTIONS.find((option) => option.key === filter.sort.key) ?? SORT_OPTIONS[0];
  const direction = filter.sort.direction;
  const trackedIndex = TRACKED_STATES.findIndex((state) => state.value === filter.starred);
  const tracked = TRACKED_STATES[Math.max(trackedIndex, 0)];
  const nextTracked = TRACKED_STATES[(Math.max(trackedIndex, 0) + 1) % TRACKED_STATES.length];

  function changeSort(key) {
    const option = SORT_OPTIONS.find((entry) => entry.key === key);
    onChange({ ...filter, sort: { key, direction: option.defaultDirection } });
  }

  function reverseSort() {
    onChange({ ...filter, sort: { ...filter.sort, direction: direction === 'asc' ? 'desc' : 'asc' } });
  }

  return (
    <div className="library-filter">
      <fieldset className="library-filter__group library-filter__group--sort">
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
        <button
          type="button"
          className="library-filter__toggle library-filter__toggle--icon"
          aria-label={`Order: ${sortOption.labels[direction]}. Press to reverse.`}
          title={sortOption.labels[direction]}
          onClick={reverseSort}
        >
          <Icon name={direction === 'asc' ? 'chevrons-up' : 'chevrons-down'} />
        </button>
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
        <legend>Tracked</legend>
        <button
          type="button"
          className={
            filter.starred === 'any'
              ? 'library-filter__toggle'
              : 'library-filter__toggle library-filter__toggle--on'
          }
          aria-label={`Tracked filter: ${tracked.label}. Press for ${nextTracked.label}.`}
          onClick={() => onChange({ ...filter, starred: nextTracked.value })}
        >
          <Icon name={tracked.icon} filled={tracked.filled} />
          {tracked.label}
        </button>
      </fieldset>
    </div>
  );
}