// File: client/src/components/SearchResult/SearchResult.jsx
// Purpose: One ranked lookup result: merged preview, matching sources, confidence, and an add button.

import { TYPE_OPTIONS, labelFor } from '../../constants/mediaOptions.js';
import './SearchResult.css';

const MAX_GENRES = 4;

export default function SearchResult({ result, inLibrary, loading, showAdult, onAdd }) {
  const { preview, sources, confidence } = result;
  const coverHidden = preview.isAdult && !showAdult;
  const coverClass = coverHidden
    ? 'search-result__cover search-result__cover--hidden'
    : 'search-result__cover';

  const details = [
    labelFor(TYPE_OPTIONS, preview.type),
    preview.startDate ? preview.startDate.slice(0, 4) : '',
    preview.publishStatus === 'unknown' ? '' : preview.publishStatus,
    preview.totalChapters ? `${preview.totalChapters} chapters` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  let buttonLabel = 'Add';
  if (inLibrary) buttonLabel = 'In library';
  else if (loading) buttonLabel = 'Loading...';

  return (
    <li className="search-result">
      <div className="search-result__cover-wrap">
        {preview.coverUrl ? (
          <img
            className={coverClass}
            src={preview.coverUrl}
            alt={coverHidden ? 'Hidden cover' : preview.title}
            loading="lazy"
          />
        ) : (
          <div className="search-result__cover search-result__cover--empty">No cover</div>
        )}
        {preview.isAdult && <span className="search-result__adult">18+</span>}
      </div>

      <div className="search-result__info">
        <h3 className="search-result__title">{preview.title}</h3>
        <p className="search-result__meta">{details}</p>
        <p className="search-result__meta">{preview.author || 'Unknown author'}</p>
        {preview.genres.length > 0 && (
          <p className="search-result__meta">{preview.genres.slice(0, MAX_GENRES).join(', ')}</p>
        )}

        <div className="search-result__sources">
          {sources.map((source) => (
            <span key={source.provider} className="search-result__chip">
              {source.label}
            </span>
          ))}
          {confidence > 0 && (
            <span className="search-result__confidence">{Math.round(confidence * 100)}% match</span>
          )}
        </div>
      </div>

      <button type="button" disabled={inLibrary || loading} onClick={() => onAdd(result)}>
        {buttonLabel}
      </button>
    </li>
  );
}