// File: client/src/pages/LibraryPage.jsx
// Purpose: Loads saved media; handles track toggle, details, edit, delete, and the adult-cover toggle.

import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { usePersistentFlag } from '../hooks/usePersistentFlag.js';
import MediaGrid from '../components/MediaGrid/MediaGrid.jsx';
import MediaEditor from '../components/MediaEditor/MediaEditor.jsx';
import MediaDetails from '../components/MediaDetails/MediaDetails.jsx';
import SkeletonGrid from '../components/SkeletonGrid/SkeletonGrid.jsx';
import AdultToggle from '../components/AdultToggle/AdultToggle.jsx';
import './LibraryPage.css';

export default function LibraryPage() {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [showAdult, setShowAdult] = usePersistentFlag('mangoFloat.showAdult', false);

  useEffect(() => {
    api
      .listMedia()
      .then(setMedia)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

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

  async function handleDelete(item) {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    setError('');
    try {
      await api.deleteMedia(item.id);
      setMedia((list) => list.filter((entry) => entry.id !== item.id));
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
      <div className="library__toolbar">
        <h1>Library</h1>
        <AdultToggle checked={showAdult} onChange={setShowAdult} />
      </div>

      {error && <p className="library__message library__message--error">{error}</p>}

      <MediaGrid
        items={media}
        showAdult={showAdult}
        onToggleStar={handleToggleStar}
        onDetails={setViewing}
        onEdit={setEditing}
        onDelete={handleDelete}
      />

      {viewing && <MediaDetails media={viewing} onClose={() => setViewing(null)} />}

      {editing && (
        <MediaEditor media={editing} onSave={handleSave} onCancel={() => setEditing(null)} />
      )}
    </section>
  );
}