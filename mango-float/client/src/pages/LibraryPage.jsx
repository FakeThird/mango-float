// File: client/src/pages/LibraryPage.jsx
// Purpose: Loads saved media; handles search, filters, track toggle, details, edit, delete, and the adult-cover toggle.

import { useEffect, useMemo, useState } from 'react';
import { api } from '../api/client.js';
import { usePersistentFlag } from '../hooks/usePersistentFlag.js';
import {
  DEFAULT_LIBRARY_FILTER,
  countActiveLibraryFilters,
  filterLibrary,
} from '../utils/libraryFilter.js';
import MediaGrid from '../components/MediaGrid/MediaGrid.jsx';
import MediaEditor from '../components/MediaEditor/MediaEditor.jsx';
import MediaDetails from '../components/MediaDetails/MediaDetails.jsx';
import SkeletonGrid from '../components/SkeletonGrid/SkeletonGrid.jsx';
import AdultToggle from '../components/AdultToggle/AdultToggle.jsx';
import SearchBar from '../components/SearchBar/SearchBar.jsx';
import FilterMenu from '../components/FilterMenu/FilterMenu.jsx';
import LibraryFilter from '../components/LibraryFilter/LibraryFilter.jsx';
import ViewToggle from '../components/ViewToggle/ViewToggle.jsx';
import { isDefaultSort, sortLibrary } from '../utils/librarySort.js';
import './LibraryPage.css';

export default function LibraryPage() {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(DEFAULT_LIBRARY_FILTER);
  const [showAdult, setShowAdult] = usePersistentFlag('mangoFloat.showAdult', false);
  const [reviewMode, setReviewMode] = usePersistentFlag('mangoFloat.reviewMode', false);

  useEffect(() => {
    api
      .listMedia()
      .then(setMedia)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const shown = useMemo(
    () => sortLibrary(filterLibrary(media, { query, filter }), filter.sort),
    [media, query, filter]
  );
  const filtering = query !== '' || countActiveLibraryFilters(filter) > 0;

  async function patchMedia(id, fields) {
    const updated = await api.updateMedia(id, fields);
    setMedia((list) => list.map((item) => (item.id === id ? updated : item)));
  }

  async function handleToggleStar(item) {
    setError('');
    try {
      await patchMedia(item.id, { starred: !item.starred });
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSave(fields) {
    await patchMedia(editing.id, fields);
    setEditing(null);
  }

    function handleEdit(item) {
      setViewing(null);
      // Open the editor after the popup has unmounted, so the two dialogs never overlap.
      setTimeout(() => setEditing(item), 0);
    }

  async function handleDelete(item) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    setError('');
    try {
      await api.deleteMedia(item.id);
      setMedia((list) => list.filter((entry) => entry.id !== item.id));
      setViewing(null);
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <section>
        <h1>Library</h1>
        <SkeletonGrid count={8} />
      </section>
    );
  }

  return (
    <section>
      <div className="library__heading">
        <h1>Library</h1>
        <p className="library__count">
          {filtering ? `${shown.length} of ${media.length}` : `${media.length} series`}
        </p>
      </div>

      <div className="library__controls">
        <SearchBar
          onSearch={setQuery}
          placeholder="Search your library"
          minLength={1}
          allowEmpty
        />
        <FilterMenu
          activeCount={countActiveLibraryFilters(filter) + (isDefaultSort(filter.sort) ? 0 : 1)}
          onReset={() => setFilter(DEFAULT_LIBRARY_FILTER)}
        >
          <LibraryFilter filter={filter} onChange={setFilter} />
        </FilterMenu>
        <AdultToggle checked={showAdult} onChange={setShowAdult} />
        <ViewToggle checked={reviewMode} onChange={setReviewMode} />
      </div>

      {error && <p className="library__message library__message--error">{error}</p>}

      <MediaGrid
        key={reviewMode ? 'review' : 'cards'}
        items={shown}
        showAdult={showAdult}
        mode={reviewMode ? 'review' : 'cards'}
        emptyMessage={
          filtering && media.length > 0 ? 'Nothing matches your search or filters.' : undefined
        }
        onToggleStar={handleToggleStar}
        onDetails={setViewing}
        onDelete={handleDelete}
      />

      {viewing && (
        <MediaDetails
          media={viewing}
          showAdult={showAdult}
          onClose={() => setViewing(null)}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
      )}

      {editing && (
        <MediaEditor media={editing} onSave={handleSave} onCancel={() => setEditing(null)} />
      )}
    </section>
  );
}