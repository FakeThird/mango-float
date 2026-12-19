// File: client/src/pages/SearchPage.jsx
// Purpose: Searches MAL, lists results, and opens the editor to add a result or a manual entry.

import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import SearchBar from '../components/SearchBar/SearchBar.jsx';
import SearchResult from '../components/SearchResult/SearchResult.jsx';
import MediaEditor from '../components/MediaEditor/MediaEditor.jsx';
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

export default function SearchPage() {
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [libraryIds, setLibraryIds] = useState(new Set());
  const [draft, setDraft] = useState(null);

  useEffect(() => {
    api
      .listMedia()
      .then((items) =>
        setLibraryIds(new Set(items.map((item) => item.malId).filter(Boolean)))
      )
      .catch((err) => setError(err.message));
  }, []);

  async function handleSearch(query) {
    setSearching(true);
    setError('');
    setNotice('');

    try {
      setResults(await api.searchManga(query));
    } catch (err) {
      setResults(null);
      setError(err.message);
    } finally {
      setSearching(false);
    }
  }

  async function handleCreate(fields) {
    const created = await api.createMedia({ ...draft, ...fields, source: 'manual' });

    if (created.malId) {
      setLibraryIds((current) => new Set(current).add(created.malId));
    }

    setNotice(`Added "${created.title}" to the library.`);
    setDraft(null);
  }

  return (
    <section>
      <h1>Search</h1>

      <div className="search-page__header">
        <SearchBar onSearch={handleSearch} disabled={searching} />
        <button type="button" onClick={() => setDraft(BLANK_MEDIA)}>
          Add manually
        </button>
      </div>

      {error && <p className="search-page__message search-page__message--error">{error}</p>}
      {notice && <p className="search-page__message search-page__message--success">{notice}</p>}

      {results && results.length === 0 && (
        <p className="search-page__message">Not found on MAL. Use "Add manually" instead.</p>
      )}

      {results && results.length > 0 && (
        <ul className="search-page__results">
          {results.map((result) => (
            <SearchResult
              key={result.malId}
              result={result}
              inLibrary={libraryIds.has(result.malId)}
              onAdd={(item) => setDraft({ ...BLANK_MEDIA, ...item })}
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