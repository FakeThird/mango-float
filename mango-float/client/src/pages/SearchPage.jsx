// File: client/src/pages/SearchPage.jsx
// Purpose: Searches all providers, lists ranked results, and opens the editor prefilled with the merged record or a blank manual entry.

import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client.js';
import { usePersistentFlag } from '../hooks/usePersistentFlag.js';
import {
  addToLibraryKeys,
  buildLibraryKeys,
  isInLibrary,
} from '../utils/libraryKeys.js';
import SearchBar from '../components/SearchBar/SearchBar.jsx';
import SearchResult from '../components/SearchResult/SearchResult.jsx';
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
  none: '',
};

export default function SearchPage() {
  const [response, setResponse] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [libraryKeys, setLibraryKeys] = useState(new Set());
  const [loadingId, setLoadingId] = useState('');
  const [draft, setDraft] = useState(null);
  const [showAdult, setShowAdult] = usePersistentFlag('mangoFloat.showAdult', false);
  const searchCounter = useRef(0);

  useEffect(() => {
    api
      .listMedia()
      .then((items) => setLibraryKeys(buildLibraryKeys(items)))
      .catch((err) => setError(err.message));
  }, []);

  async function handleSearch(query) {
    searchCounter.current += 1;
    const ticket = searchCounter.current;

    setSearching(true);
    setError('');
    setNotice('');

    try {
      const data = await api.lookup(query);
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
      <h1>Search</h1>

      <div className="search-page__header">
        <SearchBar onSearch={handleSearch} disabled={searching} />
        <button type="button" onClick={() => setDraft(BLANK_MEDIA)}>
          <Icon name="plus" /> Add manually
        </button>
        <AdultToggle checked={showAdult} onChange={setShowAdult} />
      </div>

      {error && <p className="search-page__message search-page__message--error">{error}</p>}
      {notice && <p className="search-page__message search-page__message--success">{notice}</p>}
      {searching && <FloatLoader label="Asking five databases" />}
      {loadingId && <FloatLoader label="Mixing the details" />}

      {response && (
        <p className="search-page__message">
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
        <ul className="search-page__results">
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