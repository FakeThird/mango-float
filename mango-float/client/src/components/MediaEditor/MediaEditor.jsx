// File: client/src/components/MediaEditor/MediaEditor.jsx
// Purpose: Dialog form for creating or editing a media entry: library fields and saved metadata.

import { useState } from 'react';
import Modal from '../Modal/Modal.jsx';
import StarRating from '../StarRating/StarRating.jsx';
import StarToggle from '../StarToggle/StarToggle.jsx';
import StatusSelect from '../StatusSelect/StatusSelect.jsx';
import ListField from '../ListField/ListField.jsx';
import StaffField from '../StaffField/StaffField.jsx';
import { TYPE_OPTIONS } from '../../constants/mediaOptions.js';
import './MediaEditor.css';

const noop = () => {};
const toCount = (value) => Math.max(0, Math.floor(Number(value) || 0));
const textOrNull = (value) => value.trim() || null;

function buildForm(media) {
  return {
    title: media.title ?? '',
    otherTitles: media.otherTitles ?? [],
    author: media.author ?? '',
    staff: media.staff ?? [],
    type: media.type ?? 'manga',
    isAdult: media.isAdult ?? false,
    coverUrl: media.coverUrl ?? '',
    readingStatus: media.readingStatus ?? 'not_started',
    currentChapter: media.currentChapter ?? 0,
    totalChapters: media.totalChapters ?? 0,
    rating: media.rating ?? 0,
    starred: media.starred ?? false,
    bookmarkUrl: media.bookmarkUrl ?? '',
    synopsis: media.synopsis ?? '',
    background: media.background ?? '',
    startDate: media.startDate ?? '',
    endDate: media.endDate ?? '',
    genres: media.genres ?? [],
    tags: media.tags ?? [],
    serialization: media.serialization ?? [],
    sourceMaterial: media.sourceMaterial ?? '',
  };
}

export default function MediaEditor({
  media,
  heading = 'Edit media',
  submitLabel = 'Save',
  onSave,
  onCancel,
}) {
  const [form, setForm] = useState(() => buildForm(media));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));

  function handleTypeChange(value) {
    setForm((current) => ({
      ...current,
      type: value,
      isAdult: value === 'pornhwa' ? true : current.isAdult,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');

    try {
      await onSave({
        title: form.title.trim(),
        otherTitles: form.otherTitles,
        author: form.author.trim(),
        staff: form.staff,
        type: form.type,
        isAdult: form.isAdult,
        coverUrl: form.coverUrl.trim(),
        readingStatus: form.readingStatus,
        currentChapter: toCount(form.currentChapter),
        totalChapters: toCount(form.totalChapters),
        rating: form.rating,
        starred: form.starred,
        bookmarkUrl: textOrNull(form.bookmarkUrl),
        synopsis: form.synopsis.trim(),
        background: form.background.trim(),
        startDate: textOrNull(form.startDate),
        endDate: textOrNull(form.endDate),
        genres: form.genres,
        tags: form.tags,
        serialization: form.serialization,
        sourceMaterial: form.sourceMaterial.trim(),
      });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <Modal title={heading} onClose={saving ? noop : onCancel}>
      <form className="media-editor" onSubmit={handleSubmit}>
        <h3 className="media-editor__heading">Library</h3>

        <div className="media-editor__row">
          <label className="media-editor__field" htmlFor="editor-status">
            Status
            <StatusSelect
              id="editor-status"
              value={form.readingStatus}
              onChange={(value) => setField('readingStatus', value)}
            />
          </label>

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
        </div>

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

        <label className="media-editor__field" htmlFor="editor-bookmark">
          Bookmark URL
          <input
            id="editor-bookmark"
            type="url"
            value={form.bookmarkUrl}
            onChange={(event) => setField('bookmarkUrl', event.target.value)}
          />
        </label>

        <h3 className="media-editor__heading">Details</h3>

        <label className="media-editor__field" htmlFor="editor-title">
          Title
          <input
            id="editor-title"
            value={form.title}
            onChange={(event) => setField('title', event.target.value)}
            required
          />
        </label>

        <label className="media-editor__field" htmlFor="editor-other-titles">
          Other titles (one per line)
          <ListField
            id="editor-other-titles"
            multiline
            value={form.otherTitles}
            onChange={(value) => setField('otherTitles', value)}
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

        <label className="media-editor__field" htmlFor="editor-staff">
          Staff (one "Name | Role" per line)
          <StaffField
            id="editor-staff"
            value={form.staff}
            onChange={(value) => setField('staff', value)}
          />
        </label>

        <div className="media-editor__row">
          <label className="media-editor__field" htmlFor="editor-type">
            Type
            <select
              id="editor-type"
              value={form.type}
              onChange={(event) => handleTypeChange(event.target.value)}
            >
              {TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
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

        <label className="media-editor__check" htmlFor="editor-adult">
          <input
            id="editor-adult"
            type="checkbox"
            checked={form.isAdult}
            onChange={(event) => setField('isAdult', event.target.checked)}
          />
          Adult content (18+)
        </label>

        <label className="media-editor__field" htmlFor="editor-cover">
          Cover URL
          <input
            id="editor-cover"
            type="url"
            value={form.coverUrl}
            onChange={(event) => setField('coverUrl', event.target.value)}
          />
        </label>

        <label className="media-editor__field" htmlFor="editor-synopsis">
          Synopsis
          <textarea
            id="editor-synopsis"
            rows={5}
            value={form.synopsis}
            onChange={(event) => setField('synopsis', event.target.value)}
          />
        </label>

        <label className="media-editor__field" htmlFor="editor-background">
          Background
          <textarea
            id="editor-background"
            rows={3}
            value={form.background}
            onChange={(event) => setField('background', event.target.value)}
          />
        </label>

        <div className="media-editor__row">
          <label className="media-editor__field" htmlFor="editor-start">
            Start date
            <input
              id="editor-start"
              placeholder="YYYY-MM-DD"
              value={form.startDate}
              onChange={(event) => setField('startDate', event.target.value)}
            />
          </label>

          <label className="media-editor__field" htmlFor="editor-end">
            End date
            <input
              id="editor-end"
              placeholder="YYYY-MM-DD"
              value={form.endDate}
              onChange={(event) => setField('endDate', event.target.value)}
            />
          </label>
        </div>

        <label className="media-editor__field" htmlFor="editor-genres">
          Genres (comma-separated)
          <ListField
            id="editor-genres"
            value={form.genres}
            onChange={(value) => setField('genres', value)}
          />
        </label>

        <label className="media-editor__field" htmlFor="editor-tags">
          Tags (comma-separated)
          <ListField
            id="editor-tags"
            value={form.tags}
            onChange={(value) => setField('tags', value)}
          />
        </label>

        <label className="media-editor__field" htmlFor="editor-serialization">
          Serialization (comma-separated)
          <ListField
            id="editor-serialization"
            value={form.serialization}
            onChange={(value) => setField('serialization', value)}
          />
        </label>

        <label className="media-editor__field" htmlFor="editor-source-material">
          Source material
          <input
            id="editor-source-material"
            placeholder="Original, Web novel, Manga..."
            value={form.sourceMaterial}
            onChange={(event) => setField('sourceMaterial', event.target.value)}
          />
        </label>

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
    </Modal>
  );
}