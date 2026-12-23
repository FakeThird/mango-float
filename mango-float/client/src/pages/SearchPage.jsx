// File: client/src/pages/SearchPage.jsx
// Purpose: Searches the chosen providers in smart (AI-ranked, merged) or raw mode, lists results, and opens the editor prefilled or blank.

import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client.js';
import { usePersistentFlag } from '../hooks/usePersistentFlag.js';
import { usePersistentState } from '../hooks/usePersistentState.js';
import {
  addToLibraryKeys,
  buildLibraryKeys,
  isInLibrary,
} from '../utils/libraryKeys.js';
import {
  DEFAULT_SEARCH_OPTIONS,
  countActiveSearchFilters,
  normalizeSearchOptions,
} from '../utils/searchOptions.js';
import SearchBar from '../components/SearchBar/SearchBar.jsx';
import SearchResult from '../components/SearchResult/SearchResult.jsx';
import SearchFilter from '../components/SearchFilter/SearchFilter.jsx';
import FilterMenu from '../components/FilterMenu/FilterMenu.jsx';
import MediaEditor from '../components/MediaEditor/MediaEditor.jsx';
import FloatLoader from '../components/FloatLoader/FloatLoader.jsx';
import AdultToggle from '../components/AdultToggle/AdultToggle.jsx';
import Icon from '../components/Icon/Icon.jsx';
import './SearchPage.css';

const BLANK_MEDIA = {
  title: '',
  author: '',
  type: 'manga',
  coverUrl: '',
  readingStatus: 'not_started',
  currentChapter: 0,
  totalChapters: 0,
  rating: 0,
  starred: false,
  bookmarkUrl: null,
};

const METHOD_LABELS = {
  ai: 'Ranked by AI',
  exact: 'Exact title match',
  similarity: 'Ranked by title similarity',
  raw: 'Unmerged results from each provider',
  none: '',
};

export default function SearchPage() {
  const [response, setResponse] = useState(null);
  const [lastQuery, setLastQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [libraryKeys, setLibraryKeys] = useState(new Set());
  const [loadingId, setLoadingId] = useState('');
  const [draft, setDraft] = useState(null);
  const [showAdult, setShowAdult] = usePersistentFlag('mangoFloat.showAdult', false);
  const [options, setOptions] = usePersistentState(
    'mangoFloat.searchOptions',
    DEFAULT_SEARCH_OPTIONS,
    normalizeSearchOptions
  );
  const searchCounter = useRef(0);

  const noProviders = options.providers.length === 0;
  const providerCount = options.providers.length;

  useEffect(() => {
    api
      .listMedia()
      .then((items) => setLibraryKeys(buildLibraryKeys(items)))
      .catch((err) => setError(err.message));
  }, []);

  async function runSearch(query, { raw = !options.smart } = {}) {
    searchCounter.current += 1;
    const ticket = searchCounter.current;

    setLastQuery(query);
    setSearching(true);
    setError('');
    setNotice('');

    try {
      const data = await api.lookup(query, { providers: options.providers, raw });
      if (ticket === searchCounter.current) setResponse(data);
    } catch (err) {
      if (ticket === searchCounter.current) {
        setResponse(null);
        setError(err.message);
      }
    } finally {
      if (ticket === searchCounter.current) setSearching(false);
    }
  }

  async function handleAdd(result) {
    setLoadingId(result.id);
    setError('');
    setNotice('');

    try {
      const sources = result.sources.map(({ provider, providerId }) => ({ provider, providerId }));
      const { fields, failed } = await api.lookupRecord(sources);

      if (failed.length > 0) {
        setNotice(`Some sources could not be loaded: ${failed.map((entry) => entry.provider).join(', ')}.`);
      }

      setDraft({ ...fields });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingId('');
    }
  }

  async function handleCreate(fields) {
    const created = await api.createMedia({ ...draft, ...fields, source: 'manual' });

    setLibraryKeys((current) => addToLibraryKeys(current, created));
    setNotice(`Added "${created.title}" to the library.`);
    setDraft(null);
  }

  return (
    <section>
      <div className="search-page__heading">
        <h1>Search</h1>
        <button type="button" onClick={() => setDraft(BLANK_MEDIA)}>
          <Icon name="plus" /> Add manually
        </button>
      </div>

      <div className="search-page__controls">
        <SearchBar
          onSearch={(query) => runSearch(query)}
          busy={searching}
          disabled={noProviders}
        />
        <FilterMenu
          activeCount={countActiveSearchFilters(options)}
          onReset={() => setOptions(DEFAULT_SEARCH_OPTIONS)}
        >
          <SearchFilter options={options} onChange={setOptions} />
        </FilterMenu>
        <AdultToggle checked={showAdult} onChange={setShowAdult} />
      </div>

      {noProviders && (
        <p className="search-page__message search-page__message--error">
          Select at least one provider in the filter to search.
        </p>
      )}
      {error && <p className="search-page__message search-page__message--error">{error}</p>}
      {notice && <p className="search-page__message search-page__message--success">{notice}</p>}
      {searching && (
        <FloatLoader label={`Asking ${providerCount} ${providerCount === 1 ? 'database' : 'databases'}`} />
      )}
      {loadingId && <FloatLoader label="Mixing the details" />}

      {response?.aiFailed && (
        <p className="search-page__message search-page__message--error">
          AI is unavailable, so these results are ranked by title similarity.{' '}
          <button type="button" onClick={() => runSearch(lastQuery, { raw: true })}>
            Show every provider's results instead
          </button>
        </p>
      )}

      {response && (
        <p className="search-page__meta">
          {[METHOD_LABELS[response.method], `${response.results.length} result(s)`]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}

      {response?.errors?.length > 0 && (
        <p className="search-page__message search-page__message--error">
          Unavailable: {response.errors.map((entry) => `${entry.provider} (${entry.message})`).join(', ')}
        </p>
      )}

      {response && response.results.length === 0 && (
        <p className="search-page__message">Not found on any source. Use "Add manually" instead.</p>
      )}

      {response && response.results.length > 0 && (
        <ul className="search-page__results pour-stagger">
          {response.results.map((result) => (
            <SearchResult
              key={result.id}
              result={result}
              inLibrary={isInLibrary(libraryKeys, result.sources)}
              loading={loadingId === result.id}
              showAdult={showAdult}
              onAdd={handleAdd}
            />
          ))}
        </ul>
      )}

      {draft && (
        <MediaEditor
          media={draft}
          heading="Add to library"
          submitLabel="Add"
          onSave={handleCreate}
          onCancel={() => setDraft(null)}
        />
      )}
    </section>
  );
}