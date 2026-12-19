// File: client/src/components/SearchResult/SearchResult.jsx
// Purpose: One MAL search result row with cover, details, and an add button.

import { TYPE_OPTIONS, labelFor } from '../../constants/mediaOptions.js';
import './SearchResult.css';

export default function SearchResult({ result, inLibrary, onAdd }) {
  const chapters = result.totalChapters ? `${result.totalChapters} chapters` : 'Chapters unknown';

  return (
    <li className="search-result">
      {result.coverUrl ? (
        <img className="search-result__cover" src={result.coverUrl} alt={result.title} loading="lazy" />
      ) : (
        <div className="search-result__cover search-result__cover--empty">No cover</div>
      )}

      <div className="search-result__info">
        <h3 className="search-result__title">{result.title}</h3>
        <p className="search-result__meta">
          {labelFor(TYPE_OPTIONS, result.type)} · {result.publishStatus} · {chapters}
        </p>
        <p className="search-result__meta">{result.author || 'Unknown author'}</p>
      </div>

      <button type="button" disabled={inLibrary} onClick={() => onAdd(result)}>
        {inLibrary ? 'In library' : 'Add'}
      </button>
    </li>
  );
}