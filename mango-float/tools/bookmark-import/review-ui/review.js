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

const PUBLISH_STATUSES = {
  publishing: 'Publishing',
  finished: 'Finished',
  hiatus: 'On hiatus',
  unknown: 'Unknown',
};

const EMPTY = '–';
const MAX_GENRES = 4;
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
    else if (key === 'role' || key.startsWith('aria-')) node.setAttribute(key, value);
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

// One cover box for every row and the details form: same size, same blur rule, same "No cover" fallback.
function coverBox(url, title, hidden) {
  const wrap = el('div', { class: hidden ? 'review__cover-wrap review__cover-wrap--hidden' : 'review__cover-wrap' });
  const empty = () => el('span', { class: 'review__cover review__cover--empty' }, 'No cover');

  if (!url) {
    wrap.append(empty());
    return wrap;
  }

  const image = el('img', {
    class: 'review__cover',
    src: url,
    alt: hidden ? 'Hidden cover' : title,
    loading: 'lazy',
  });
  image.addEventListener('error', () => image.replaceWith(empty()));
  wrap.append(image);
  return wrap;
}

// Label-over-value cells; every result shows the same four facts, with a dash when a value is missing.
function factGrid(facts) {
  return el(
    'dl',
    { class: 'review__facts' },
    ...facts.map((fact) =>
      el('div', { class: 'review__fact' }, el('dt', {}, fact.label), el('dd', {}, fact.value || EMPTY))
    )
  );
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

function eyeIcon(open) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'review__icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');

  const shapes = open
    ? [
        ['path', { d: 'M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z' }],
        ['circle', { cx: 12, cy: 12, r: 3 }],
      ]
    : [
        ['path', { d: 'M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68' }],
        ['path', { d: 'M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61' }],
        ['path', { d: 'm2 2 20 20' }],
      ];

  for (const [name, attrs] of shapes) {
    const shape = document.createElementNS(ns, name);
    for (const [attr, value] of Object.entries(attrs)) shape.setAttribute(attr, value);
    svg.append(shape);
  }

  return svg;
}

function adultToggle() {
  return el(
    'button',
    {
      type: 'button',
      role: 'switch',
      'aria-checked': String(showAdult),
      'aria-label': 'Show 18+ covers',
      title: showAdult ? '18+ covers shown' : '18+ covers blurred',
      class: showAdult ? 'review__adult review__adult--on' : 'review__adult',
      onclick: () => {
        showAdult = !showAdult;
        writeFlag(showAdult);
        render();
      },
    },
    eyeIcon(showAdult),
    '18+'
  );
}

function header() {
  const total = summary.pending.length;
  const position = Math.min(cursor + 1, total);

  return el(
    'div',
    { class: 'review__header' },
    el(
      'div',
      { class: 'review__status' },
      el(
        'span',
        { class: 'review__progress' },
        `Series ${position} of ${total} · ${summary.saved} imported · ` +
          `${summary.dismissed} removed · ${summary.skipped} skipped`
      ),
      el('progress', { class: 'review__bar', max: total || 1, value: Math.min(cursor, total) })
    ),
    adultToggle(),
    el('button', { type: 'button', class: 'btn-primary', onclick: showDone }, 'Finish & close')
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
  const hidden = Boolean(preview.isAdult) && !showAdult;
  const classes = ['review__candidate'];
  if (selected) classes.push('review__candidate--selected');
  if (result.inLibrary) classes.push('review__candidate--disabled');

  const hasStatus = preview.publishStatus && preview.publishStatus !== 'unknown';
  const facts = [
    { label: 'Type', value: typeLabel(preview.type) },
    { label: 'Year', value: preview.startDate ? preview.startDate.slice(0, 4) : '' },
    { label: 'Status', value: hasStatus ? PUBLISH_STATUSES[preview.publishStatus] ?? preview.publishStatus : '' },
    { label: 'Chapters', value: preview.totalChapters ? String(preview.totalChapters) : '' },
  ];
  const genres = (preview.genres ?? []).slice(0, MAX_GENRES).join(', ');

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
      coverBox(preview.coverUrl, preview.title, hidden),
      el(
        'div',
        { class: 'review__candidate-info' },
        el(
          'div',
          { class: 'review__heading' },
          el('strong', { title: preview.title }, preview.title),
          result.confidence > 0 &&
            el('span', { class: 'review__tag' }, `${Math.round(result.confidence * 100)}% match`)
        ),
        el(
          'div',
          { class: 'review__meta review__meta--line' },
          `${preview.author || 'Unknown author'} · ${genres || EMPTY}`
        ),
        factGrid(facts),
        el(
          'div',
          { class: 'review__chips' },
          ...result.sources.map((source) => el('span', { class: 'review__chip' }, source.label)),
          preview.isAdult && el('span', { class: 'review__tag review__tag--adult' }, '18+'),
          result.inLibrary && el('span', { class: 'review__tag review__tag--owned' }, 'In library')
        ),
        result.inLibrary &&
          el(
            'button',
            {
              type: 'button',
              class: 'review__remove',
              onclick: (event) => {
                event.preventDefault();
                dismiss();
              },
            },
            'Remove these bookmarks'
          )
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
      el(
        'div',
        { class: 'review__field--wide review__cover-edit' },
        coverBox(form.coverUrl.trim(), form.title, Boolean(record?.isAdult) && !showAdult),
        field('Cover URL', textInput('coverUrl', 'url', { onchange: render }))
      ),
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