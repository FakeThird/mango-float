// File: client/src/pages/LibraryPage.jsx
// Purpose: Loads all saved media and renders them as a basic list with loading and error states.

import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import './LibraryPage.css';

export default function LibraryPage() {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .listMedia()
      .then(setMedia)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="library__message">Loading...</p>;
  if (error) return <p className="library__message library__message--error">{error}</p>;
  if (media.length === 0) return <p className="library__message">No media saved yet.</p>;

  return (
    <section>
      <h1>Library</h1>
      <ul className="library__list">
        {media.map((item) => (
          <li key={item.id} className="library__item">
            <strong>{item.title}</strong>
            <span>
              {item.type} · {item.readingStatus} · ch. {item.currentChapter}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}