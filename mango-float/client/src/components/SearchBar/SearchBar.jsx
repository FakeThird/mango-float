// File: client/src/components/SearchBar/SearchBar.jsx
// Purpose: Text input with a submit button; calls onSearch with the trimmed query. Configurable for provider search and library search.

import { useState } from 'react';
import Icon from '../Icon/Icon.jsx';
import './SearchBar.css';

export default function SearchBar({
  onSearch,
  busy = false,
  disabled = false,
  placeholder = 'Search all sources by title',
  label = 'Search',
  busyLabel = 'Searching...',
  minLength = 2,
  allowEmpty = false,
}) {
  const [query, setQuery] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = query.trim();

    if (trimmed.length >= minLength || (allowEmpty && trimmed.length === 0)) {
      onSearch(trimmed);
    }
  }

  function handleChange(event) {
    setQuery(event.target.value);
    if (allowEmpty && event.target.value.trim() === '') onSearch('');
  }

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <input
        className="search-bar__input"
        type="search"
        placeholder={placeholder}
        aria-label={placeholder}
        value={query}
        minLength={allowEmpty ? undefined : minLength}
        required={!allowEmpty}
        onChange={handleChange}
      />
      <button type="submit" className="btn-primary" disabled={busy || disabled}>
        <Icon name="search" />
        {busy ? busyLabel : label}
      </button>
    </form>
  );
}