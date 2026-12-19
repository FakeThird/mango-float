// File: tools/bookmark-import/review-ui/review.js
// Purpose: Review wizard: shows each series with ranked candidates, loads the merged record of the chosen match, collects the library answers, and saves.

const READING_STATUSES = [
  { value: 'continuing', label: 'Continuing' },
  { value: 'dropped', label: 'Dropped' },
  { value: 'finished', label: 'Finished' },
  { value: 'not_started', label: "Haven't started" },
];

const TYPES = [
  { value: 'manga', label: 'Manga' },
  { value: 'manhwa', label: 'Manhwa' },
  { value: 'manhua', label: 'Manhua' },
  { value: 'webtoon', label: 'Webtoon' },
  { value: 'novel', label: 'Novel' },
  { value: 'pornhwa', label: 'Pornhwa' },
  { value: 'other', label: 'Other' },
];

const AUTO_SELECT_CONFIDENCE = 0.8;
const MAX_BOOKMARKS_SHOWN = 5;
const ADULT_KEY = 'mangoFloat.importShowAdult';

const app = document.getElementById('app');

let summary = null;
let cursor = 0;
let current = null;
let selectedId = null;
let record = null;
let form = null;
let searchText = '';
let recordToken = 0;
let searching = false;
let recordLoading = false;
let saving = false;
let message = '';
let showAdult = readFlag();

const toCount = (value) => Math.max(0, Math.floor(Number(value) || 0));
const typeLabel = (value) => TYPES.find((type) => type.value === value)?.label ?? value;

function readFlag() {
  try {
    return localStorage.getItem(ADULT_KEY) === '1';
  } catch {
    return false;
  }
}

function writeFlag(value) {
  try {
    localStorage.setItem(ADULT_KEY, value ? '1' : '0');
  } catch {
    /* storage blocked, the flag stays in memory */
  }
}

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);

  for (const [key, value] of Object.entries(props)) {
    if (key === 'class') node.className = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node[key] = value;
  }

  node.append(...children.flat().filter((child) => child != null && child !== false));
  return node;
}

async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(body?.error ?? body?.errors?.join(', ') ?? `Request failed (${response.status})`);
  }

  return body;
}

function blankForm(series) {
  return {
    title: series.query,
    author: '',
    type: 'manga',
    coverUrl: '',
    totalChapters: 0,
    readingStatus: series.currentChapter > 0 ? 'continuing' : 'not_started',
    currentChapter: series.currentChapter,
    rating: 0,
    starred: false,
  };
}

function applyRecord(fields) {
  form.title = fields.title;
  form.author = fields.author;
  form.type = fields.type;
  form.coverUrl = fields.coverUrl;
  form.totalChapters = fields.totalChapters;
}

function describeRecord(fields) {
  const filled = [];
  const missing = [];

  const checks = [
    ['synopsis', Boolean(fields.synopsis), 'synopsis'],
    ['background', Boolean(fields.background), 'background'],
    ['dates', Boolean(fields.startDate || fields.endDate), 'dates'],
    ['genres', fields.genres.length > 0, `${fields.genres.length} genres`],
    ['tags', fields.tags.length > 0, `${fields.tags.length} tags`],
    ['staff', fields.staff.length > 0, `${fields.staff.length} staff`],
    ['other titles', fields.otherTitles.length > 0, `${fields.otherTitles.length} other titles`],
    ['serialization', fields.serialization.length > 0, 'serialization'],
    ['source material', Boolean(fields.sourceMaterial), 'source material'],
    ['statistics', Object.keys(fields.statistics).length > 0, 'statistics'],
  ];

  for (const [name, present, label] of checks) {
    if (present) filled.push(label);
    else missing.push(name);
  }

  const parts = [`Filled automatically: ${filled.join(', ') || 'nothing'}.`];
  if (missing.length > 0) parts.push(`No data found for: ${missing.join(', ')}.`);

  return parts.join(' ');
}

async function showCurrent() {
  if (cursor >= summary.pending.length) return showDone();

  message = '';
  record = null;
  selectedId = null;
  recordLoading = false;
  recordToken += 1;
  app.replaceChildren(el('p', { class: 'review__message' }, 'Searching all sources...'));

  try {
    current = await api(`/series/${summary.pending[cursor]}`);
  } catch (error) {
    app.replaceChildren(el('p', { class: 'review__message review__message--error' }, error.message));
    return;
  }

  form = blankForm(current);
  searchText = current.query;

  const top = current.lookup?.results?.[0];

  if (top && !top.inLibrary && top.confidence >= AUTO_SELECT_CONFIDENCE) {
    await selectResult(top);
    return;
  }

  render();
}

async function selectResult(result) {
  recordToken += 1;
  const token = recordToken;

  selectedId = result.id;
  record = null;
  recordLoading = true;
  message = '';
  render();

  try {
    const sources = result.sources.map(({ provider, providerId }) => ({ provider, providerId }));
    const data = await api('/record', { method: 'POST', body: JSON.stringify({ sources }) });

    if (token !== recordToken) return;

    record = data.fields;
    applyRecord(data.fields);

    if (data.failed.length > 0) {
      message = `Some sources failed: ${data.failed.map((entry) => entry.provider).join(', ')}.`;
    }
  } catch (error) {
    if (token !== recordToken) return;
    selectedId = null;
    message = error.message;
  }

  recordLoading = false;
  render();
}

function selectManual() {
  recordToken += 1;
  selectedId = 'manual';
  record = null;
  recordLoading = false;
  message = '';
  render();
}

async function searchAgain(query) {
  recordToken += 1;
  selectedId = null;
  record = null;
  recordLoading = false;
  message = '';
  searching = true;
  render();

  try {
    current.lookup = await api(`/lookup?q=${encodeURIComponent(query)}`);
    current.lookupError = '';
    current.query = query;
  } catch (error) {
    message = error.message;
  }

  searching = false;
  render();
}

async function advance() {
  cursor += 1;
  saving = false;
  await showCurrent();
}

async function save() {
  if (selectedId === null) {
    message = 'Choose a match or enter the details manually.';
    return render();
  }

  if (!form.title.trim()) {
    message = 'Title is required.';
    return render();
  }

  saving = true;
  message = '';
  render();

  const fields = {
    ...(record ?? { matched: false }),
    title: form.title.trim(),
    author: form.author.trim(),
    type: form.type,
    coverUrl: form.coverUrl.trim(),
    totalChapters: toCount(form.totalChapters),
    readingStatus: form.readingStatus,
    currentChapter: toCount(form.currentChapter),
    rating: Math.min(10, toCount(form.rating)),
    starred: form.starred,
  };

  try {
    await api(`/series/${current.index}/save`, { method: 'POST', body: JSON.stringify({ fields }) });
    summary.saved += 1;
    await advance();
  } catch (error) {
    saving = false;
    message = error.message;
    render();
  }
}

async function skip() {
  try {
    await api(`/series/${current.index}/skip`, { method: 'POST', body: '{}' });
    summary.skipped += 1;
    await advance();
  } catch (error) {
    message = error.message;
    render();
  }
}

async function dismiss() {
  const ok = window.confirm('Remove these bookmarks from the file? The series is already in your library.');
  if (!ok) return;

  try {
    await api(`/series/${current.index}/dismiss`, { method: 'POST', body: '{}' });
    summary.dismissed += 1;
    await advance();
  } catch (error) {
    message = error.message;
    render();
  }
}

function textInput(name, type = 'text', extra = {}) {
  return el('input', {
    type,
    value: form[name],
    oninput: (event) => {
      form[name] = event.target.value;
    },
    ...extra,
  });
}

function selectInput(options, value, onChange) {
  return el(
    'select',
    { onchange: (event) => onChange(event.target.value) },
    ...options.map((option) =>
      el('option', { value: option.value, selected: option.value === value, textContent: option.label })
    )
  );
}

function field(label, input, extraClass = '') {
  return el('label', { class: `review__field ${extraClass}`.trim() }, label, input);
}

function header() {
  const position = Math.min(cursor + 1, summary.pending.length);

  return el(
    'div',
    { class: 'review__header' },
    el(
      'span',
      { class: 'review__progress' },
      `Series ${position} of ${summary.pending.length} · ${summary.saved} imported · ` +
        `${summary.dismissed} removed · ${summary.skipped} skipped`
    ),
    el(
      'label',
      { class: 'review__field--check' },
      el('input', {
        type: 'checkbox',
        checked: showAdult,
        onchange: (event) => {
          showAdult = event.target.checked;
          writeFlag(showAdult);
          render();
        },
      }),
      'Show adult covers'
    ),
    el('button', { type: 'button', onclick: showDone }, 'Finish & close')
  );
}

function bookmarkCard() {
  const shown = current.bookmarks.slice(0, MAX_BOOKMARKS_SHOWN);
  const extra = current.bookmarks.length - shown.length;

  return el(
    'div',
    { class: 'review__card' },
    el('strong', {}, current.query || '(untitled)'),
    el(
      'span',
      { class: 'review__meta' },
      `Latest chapter read: ${current.currentChapter || 'unknown'} · ${current.bookmarks.length} bookmark(s) · ` +
        `title cleaned by ${current.methods.join(', ')}`
    ),
    ...shown.map((bookmark) =>
      el(
        'a',
        { class: 'review__url', href: bookmark.url, target: '_blank', rel: 'noopener' },
        bookmark.title || bookmark.url
      )
    ),
    extra > 0 && el('span', { class: 'review__meta' }, `+ ${extra} more`)
  );
}

function searchForm() {
  return el(
    'form',
    {
      class: 'review__search',
      onsubmit: (event) => {
        event.preventDefault();
        if (searchText.trim().length >= 2) searchAgain(searchText.trim());
      },
    },
    el('input', {
      type: 'search',
      value: searchText,
      oninput: (event) => {
        searchText = event.target.value;
      },
    }),
    el('button', { type: 'submit', disabled: searching }, 'Search again')
  );
}

function manualRow() {
  const classes = ['review__candidate'];
  if (selectedId === 'manual') classes.push('review__candidate--selected');

  return el(
    'li',
    {},
    el(
      'label',
      { class: classes.join(' ') },
      el('input', {
        type: 'radio',
        name: 'candidate',
        checked: selectedId === 'manual',
        onchange: selectManual,
      }),
      el('span', {}, 'None of these, enter the details manually')
    )
  );
}

function resultRow(result) {
  const { preview } = result;
  const selected = selectedId === result.id;
  const classes = ['review__candidate'];
  if (selected) classes.push('review__candidate--selected');
  if (result.inLibrary) classes.push('review__candidate--disabled');

  const details = [
    typeLabel(preview.type),
    preview.startDate ? preview.startDate.slice(0, 4) : '',
    preview.publishStatus === 'unknown' ? '' : preview.publishStatus,
    preview.totalChapters ? `${preview.totalChapters} chapters` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const coverClass = preview.isAdult && !showAdult ? 'review__cover review__cover--hidden' : 'review__cover';

  return el(
    'li',
    {},
    el(
      'label',
      { class: classes.join(' ') },
      el('input', {
        type: 'radio',
        name: 'candidate',
        checked: selected,
        disabled: result.inLibrary,
        onchange: () => selectResult(result),
      }),
      preview.coverUrl
        ? el('img', { class: coverClass, src: preview.coverUrl, alt: '' })
        : el('div', { class: 'review__cover' }),
      el(
        'div',
        { class: 'review__candidate-info' },
        el('strong', {}, preview.title),
        el('div', { class: 'review__meta' }, details),
        el('div', { class: 'review__meta' }, preview.author || 'Unknown author'),
        el(
          'div',
          { class: 'review__chips' },
          ...result.sources.map((source) => el('span', { class: 'review__chip' }, source.label)),
          result.confidence > 0 &&
            el('span', { class: 'review__tag' }, `${Math.round(result.confidence * 100)}% match`),
          preview.isAdult && el('span', { class: 'review__tag review__tag--adult' }, '18+')
        )
      ),
      result.inLibrary &&
        el(
          'button',
          {
            type: 'button',
            onclick: (event) => {
              event.preventDefault();
              dismiss();
            },
          },
          'In library · remove bookmarks'
        )
    )
  );
}

function candidatesSection() {
  if (searching) return el('p', { class: 'review__message' }, 'Searching all sources...');

  const lookup = current.lookup;

  if (!lookup) {
    return el(
      'div',
      { class: 'review__card' },
      el('p', { class: 'review__message review__message--error' }, current.lookupError || 'Search unavailable.'),
      el('ul', { class: 'review__candidates' }, manualRow())
    );
  }

  return el(
    'div',
    { class: 'review__card' },
    lookup.errors.length > 0 &&
      el(
        'p',
        { class: 'review__message review__message--error' },
        `Unavailable: ${lookup.errors.map((entry) => entry.provider).join(', ')}`
      ),
    lookup.results.length === 0 &&
      el(
        'p',
        { class: 'review__message review__message--error' },
        'Not found on any source. Edit the search or enter the details manually.'
      ),
    el('ul', { class: 'review__candidates' }, ...lookup.results.map(resultRow), manualRow())
  );
}

function detailsSection() {
  if (selectedId === null) return null;

  if (recordLoading) {
    return el('p', { class: 'review__message' }, 'Loading details from all sources...');
  }

  return el(
    'div',
    { class: 'review__card' },
    el(
      'p',
      { class: 'review__meta' },
      record ? describeRecord(record) : 'Manual entry: no provider data will be saved.'
    ),
    el(
      'div',
      { class: 'review__grid' },
      field('Title', textInput('title'), 'review__field--wide'),
      field('Author', textInput('author')),
      field(
        'Type',
        selectInput(TYPES, form.type, (value) => {
          form.type = value;
        })
      ),
      field('Cover URL', textInput('coverUrl', 'url'), 'review__field--wide'),
      field(
        'Reading status',
        selectInput(READING_STATUSES, form.readingStatus, (value) => {
          form.readingStatus = value;
        })
      ),
      field('Current chapter', textInput('currentChapter', 'number', { min: 0 })),
      field('Total chapters', textInput('totalChapters', 'number', { min: 0 })),
      field('Rating (0-10)', textInput('rating', 'number', { min: 0, max: 10 })),
      el(
        'label',
        { class: 'review__field review__field--check review__field--wide' },
        el('input', {
          type: 'checkbox',
          checked: form.starred,
          onchange: (event) => {
            form.starred = event.target.checked;
          },
        }),
        'Track for new chapters (starred)'
      )
    )
  );
}

function actions() {
  return el(
    'div',
    { class: 'review__actions' },
    el('button', { type: 'button', disabled: saving, onclick: skip }, 'Skip'),
    el(
      'button',
      {
        type: 'button',
        class: 'review__save',
        disabled: saving || recordLoading || selectedId === null,
        onclick: save,
      },
      saving ? 'Saving...' : 'Save & next'
    )
  );
}

function render() {
  const parts = [
    header(),
    bookmarkCard(),
    searchForm(),
    candidatesSection(),
    detailsSection(),
    message && el('p', { class: 'review__message review__message--error' }, message),
    actions(),
  ];

  app.replaceChildren(...parts.filter(Boolean));
}

async function showDone() {
  app.replaceChildren(
    el(
      'div',
      { class: 'review__card' },
      el('h1', {}, 'Import finished'),
      el(
        'p',
        {},
        `${summary.saved} imported, ${summary.dismissed} removed (already in the library), ${summary.skipped} skipped.`
      ),
      el('p', { class: 'review__message' }, 'Skipped bookmarks stay in your file. You can close this tab.')
    )
  );

  await api('/finish', { method: 'POST', body: '{}' }).catch(() => {});
}

async function init() {
  try {
    summary = await api('/summary');
    await showCurrent();
  } catch (error) {
    app.replaceChildren(el('p', { class: 'review__message review__message--error' }, error.message));
  }
}

init();