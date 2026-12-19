// File: client/src/components/SearchBar/SearchBar.jsx
// Purpose: Text input with submit button; calls onSearch with the trimmed query (minimum 3 characters).

import { useState } from 'react';
import './SearchBar.css';

const MIN_QUERY_LENGTH = 3;

export default function SearchBar({ onSearch, disabled }) {
  const [query, setQuery] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length >= MIN_QUERY_LENGTH) onSearch(trimmed);
  }

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <input
        className="search-bar__input"
        type="search"
        placeholder="Search MyAnimeList (min. 3 characters)"
        value={query}
        minLength={MIN_QUERY_LENGTH}
        onChange={(event) => setQuery(event.target.value)}
        required
      />
      <button type="submit" className="search-bar__submit" disabled={disabled}>
        {disabled ? 'Searching...' : 'Search'}
      </button>
    </form>
  );
}