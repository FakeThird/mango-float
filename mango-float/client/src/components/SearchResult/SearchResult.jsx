// File: client/src/components/SearchResult/SearchResult.jsx
// Purpose: One ranked lookup result as a 2x2 info area: title/author over facts, genres over sources, plus an add action.

import FactGrid from '../FactGrid/FactGrid.jsx';
import Icon from '../Icon/Icon.jsx';
import {
  PUBLISH_STATUS_OPTIONS,
  TYPE_OPTIONS,
  labelFor,
} from '../../constants/mediaOptions.js';
import './SearchResult.css';

const MAX_GENRES = 4;
const EMPTY = '–';

export default function SearchResult({ result, inLibrary, loading, showAdult, onAdd }) {
  const { preview, sources, confidence } = result;
  const coverHidden = preview.isAdult && !showAdult;
  const coverClass = coverHidden
    ? 'search-result__cover search-result__cover--hidden'
    : 'search-result__cover';

  const hasStatus = preview.publishStatus && preview.publishStatus !== 'unknown';
  const facts = [
    { label: 'Type', value: labelFor(TYPE_OPTIONS, preview.type) },
    { label: 'Year', value: preview.startDate ? preview.startDate.slice(0, 4) : EMPTY },
    {
      label: 'Status',
      value: hasStatus ? labelFor(PUBLISH_STATUS_OPTIONS, preview.publishStatus) : EMPTY,
    },
    { label: 'Chapters', value: preview.totalChapters || EMPTY },
  ];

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

      <div className="search-result__col">
        <div className="search-result__top">
          <h3 className="search-result__title" title={preview.title}>
            {preview.title}
          </h3>
          {confidence > 0 && (
            <span className="search-result__match">
              <strong>{Math.round(confidence * 100)}%</strong> match
            </span>
          )}
          <p className="search-result__author">
            <Icon name="user" />
            <span className="search-result__author-name" title={preview.author || undefined}>
              {preview.author || 'Unknown author'}
            </span>
          </p>
        </div>

        <FactGrid facts={facts} columns={4} />
      </div>

      <div className="search-result__col">
        {preview.genres.length > 0 ? (
          <div className="search-result__group">
            <span className="search-result__label">Genres</span>
            <ul className="search-result__chips">
              {preview.genres.slice(0, MAX_GENRES).map((genre) => (
                <li key={genre} className="search-result__genre">{genre}</li>
              ))}
            </ul>
          </div>
        ) : (
          <div aria-hidden="true" />
        )}

        <div className="search-result__group">
          <span className="search-result__label">Found on</span>
          <ul className="search-result__chips">
            {sources.map((source) => (
              <li key={source.provider} className="search-result__chip">
                {source.label}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="search-result__side">
        {inLibrary ? (
          <div className="search-result__action search-result__action--owned" role="status">
            <Icon name="check" />
            <span>On shelf</span>
          </div>
        ) : (
          <button
            type="button"
            className="search-result__action search-result__action--add"
            disabled={loading}
            onClick={() => onAdd(result)}
          >
            <Icon name="plus" />
            <span>{loading ? 'Adding...' : 'Add to shelf'}</span>
          </button>
        )}
      </div>
    </li>
  );
}