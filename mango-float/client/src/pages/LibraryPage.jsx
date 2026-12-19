// File: client/src/pages/LibraryPage.jsx
// Purpose: Loads saved media and handles track toggle, edit, and delete through the API client.

import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import MediaGrid from '../components/MediaGrid/MediaGrid.jsx';
import MediaEditor from '../components/MediaEditor/MediaEditor.jsx';
import './LibraryPage.css';

export default function LibraryPage() {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);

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

  if (loading) return <p className="library__message">Loading...</p>;

  return (
    <section>
      <h1>Library</h1>
      {error && <p className="library__message library__message--error">{error}</p>}
      <MediaGrid
        items={media}
        onToggleStar={handleToggleStar}
        onEdit={setEditing}
        onDelete={handleDelete}
      />
      {editing && (
        <MediaEditor media={editing} onSave={handleSave} onCancel={() => setEditing(null)} />
      )}
    </section>
  );
}