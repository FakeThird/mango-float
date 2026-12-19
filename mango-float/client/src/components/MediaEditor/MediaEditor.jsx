// File: client/src/components/MediaEditor/MediaEditor.jsx
// Purpose: Modal form for editing a media entry's details, rating, status, chapter, and tracking.

import { useState } from 'react';
import StarRating from '../StarRating/StarRating.jsx';
import StarToggle from '../StarToggle/StarToggle.jsx';
import StatusSelect from '../StatusSelect/StatusSelect.jsx';
import { TYPE_OPTIONS } from '../../constants/mediaOptions.js';
import './MediaEditor.css';

const toCount = (value) => Math.max(0, Math.floor(Number(value) || 0));

export default function MediaEditor({   
  media,
  heading = 'Edit media',
  submitLabel = 'Save',
  onSave,
  onCancel, 
}) {
  const [form, setForm] = useState({
    title: media.title,
    coverUrl: media.coverUrl,
    author: media.author,
    type: media.type,
    readingStatus: media.readingStatus,
    currentChapter: media.currentChapter,
    totalChapters: media.totalChapters,
    rating: media.rating,
    starred: media.starred,
    bookmarkUrl: media.bookmarkUrl ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      await onSave({
        title: form.title.trim(),
        coverUrl: form.coverUrl.trim(),
        author: form.author.trim(),
        type: form.type,
        readingStatus: form.readingStatus,
        currentChapter: toCount(form.currentChapter),
        totalChapters: toCount(form.totalChapters),
        rating: form.rating,
        starred: form.starred,
        bookmarkUrl: form.bookmarkUrl.trim() || null,
      });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className="media-editor__overlay" role="dialog" aria-modal="true">
      <form className="media-editor" onSubmit={handleSubmit}>
        <h2>{heading}</h2>

        <label className="media-editor__field" htmlFor="editor-title">
          Title
          <input
            id="editor-title"
            value={form.title}
            onChange={(event) => setField('title', event.target.value)}
            required
          />
        </label>

        <label className="media-editor__field" htmlFor="editor-author">
          Author
          <input
            id="editor-author"
            value={form.author}
            onChange={(event) => setField('author', event.target.value)}
          />
        </label>

        <div className="media-editor__row">
          <label className="media-editor__field" htmlFor="editor-type">
            Type
            <select
              id="editor-type"
              value={form.type}
              onChange={(event) => setField('type', event.target.value)}
            >
              {TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="media-editor__field" htmlFor="editor-status">
            Status
            <StatusSelect
              id="editor-status"
              value={form.readingStatus}
              onChange={(value) => setField('readingStatus', value)}
            />
          </label>
        </div>

        <div className="media-editor__row">
          <label className="media-editor__field" htmlFor="editor-current">
            Current chapter
            <input
              id="editor-current"
              type="number"
              min="0"
              value={form.currentChapter}
              onChange={(event) => setField('currentChapter', event.target.value)}
            />
          </label>

          <label className="media-editor__field" htmlFor="editor-total">
            Total chapters
            <input
              id="editor-total"
              type="number"
              min="0"
              value={form.totalChapters}
              onChange={(event) => setField('totalChapters', event.target.value)}
            />
          </label>
        </div>

        <label className="media-editor__field" htmlFor="editor-cover">
          Cover URL
          <input
            id="editor-cover"
            type="url"
            value={form.coverUrl}
            onChange={(event) => setField('coverUrl', event.target.value)}
          />
        </label>

        <label className="media-editor__field" htmlFor="editor-bookmark">
          Bookmark URL
          <input
            id="editor-bookmark"
            type="url"
            value={form.bookmarkUrl}
            onChange={(event) => setField('bookmarkUrl', event.target.value)}
          />
        </label>

        <div className="media-editor__field">
          Rating
          <StarRating value={form.rating} onChange={(value) => setField('rating', value)} />
        </div>

        <div className="media-editor__field">
          Update tracking
          <StarToggle
            starred={form.starred}
            onToggle={() => setField('starred', !form.starred)}
          />
        </div>

        {error && <p className="media-editor__error">{error}</p>}

        <div className="media-editor__actions">
          <button type="button" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="media-editor__save" disabled={saving}>
            {saving ? 'Saving...' : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}