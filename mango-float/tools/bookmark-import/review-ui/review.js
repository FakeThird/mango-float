// File: tools/bookmark-import/review-ui/review.js
// Purpose: Review wizard; confirms each MAL match, collects the media fields, and saves one bookmark at a time.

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
  { value: 'other', label: 'Other' },
];

const app = document.getElementById('app');
const matchCache = new Map();
const counts = { added: 0, manual: 0, skipped: 0 };

let items = [];
let index = 0;
let step = null;
let form = null;

const toCount = (value) => Math.max(0, Math.floor(Number(value) || 0));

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
    throw new Error(
      body?.error ?? body?.errors?.join(', ') ?? `Request failed (${response.status})`
    );
  }

  return body;
}

function getCandidates(query) {
  if (!matchCache.has(query)) {
    const request = api(`/match?q=${encodeURIComponent(query)}`);
    request.catch(() => matchCache.delete(query));
    matchCache.set(query, request);
  }
  return matchCache.get(query);
}

function applyCandidate(candidate) {
  step.selected = candidate;
  step.manual = false;
  Object.assign(form, {
    title: candidate.title,
    author: candidate.author,
    type: candidate.type,
    coverUrl: candidate.coverUrl,
    totalChapters: candidate.totalChapters,
  });
}

function chooseManual() {
  step.selected = null;
  step.manual = true;
}

async function search(query) {
  const current = step;
  current.query = query;
  current.candidates = null;
  current.error = '';
  render();

  try {
    current.candidates = await getCandidates(query);
  } catch (error) {
    current.candidates = [];
    current.error = error.message;
  }

  if (step !== current) return;

  const best = current.candidates[0];
  if (best && !best.inLibrary) applyCandidate(best);
  else if (!best) chooseManual();
  render();
}

async function showStep() {
  if (index >= items.length) return showDone();

  const item = items[index];
  step = {
    query: item.query,
    candidates: null,
    error: '',
    selected: null,
    manual: false,
    saving: false,
    message: '',
  };
  form = {
    title: item.query,
    author: '',
    type: 'manga',
    coverUrl: '',
    totalChapters: 0,
    readingStatus: item.currentChapter > 0 ? 'continuing' : 'not_started',
    currentChapter: item.currentChapter,
    rating: 0,
    starred: false,
  };

  const next = items[index + 1];
  if (next && next.query.length >= 3) getCandidates(next.query).catch(() => {});

  await search(item.query);
}

function skip() {
  counts.skipped += 1;
  index += 1;
  showStep();
}

async function save() {
  const current = step;
  const item = items[index];
  const selected = current.selected;

  if (!form.title.trim()) {
    current.message = 'Title is required.';
    return render();
  }

  current.saving = true;
  current.message = '';
  render();

  const payload = {
    malId: selected?.malId ?? null,
    matched: Boolean(selected),
    publishStatus: selected?.publishStatus ?? 'unknown',
    title: form.title.trim(),
    author: form.author.trim(),
    type: form.type,
    coverUrl: form.coverUrl.trim(),
    totalChapters: toCount(form.totalChapters),
    currentChapter: toCount(form.currentChapter),
    readingStatus: form.readingStatus,
    rating: Math.min(10, toCount(form.rating)),
    starred: form.starred,
    bookmarkUrl: item.url,
  };

  try {
    await api('/save', { method: 'POST', body: JSON.stringify(payload) });
    counts.added += 1;
    if (!selected) counts.manual += 1;
    index += 1;
    showStep();
  } catch (error) {
    current.saving = false;
    current.message = error.message;
    render();
  }
}

function field(label, input, extraClass = '') {
  return el('label', { class: `review__field ${extraClass}`.trim() }, label, input);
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

function select(options, value, onChange) {
  return el(
    'select',
    { onchange: (event) => onChange(event.target.value) },
    ...options.map((option) =>
      el('option', {
        value: option.value,
        selected: option.value === value,
        textContent: option.label,
      })
    )
  );
}

function candidateRow(candidate) {
  const selected = step.selected === candidate;
  const classes = ['review__candidate'];
  if (selected) classes.push('review__candidate--selected');
  if (candidate.inLibrary) classes.push('review__candidate--disabled');

  const chapters = candidate.totalChapters
    ? `${candidate.totalChapters} chapters`
    : 'chapters unknown';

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
        disabled: candidate.inLibrary,
        onchange: () => {
          applyCandidate(candidate);
          render();
        },
      }),
      candidate.coverUrl
        ? el('img', { class: 'review__cover', src: candidate.coverUrl, alt: '' })
        : el('div', { class: 'review__cover' }),
      el(
        'div',
        { class: 'review__candidate-info' },
        el('strong', {}, candidate.title),
        el(
          'div',
          { class: 'review__meta' },
          `${candidate.type} · ${candidate.publishStatus} · ${chapters}`
        ),
        el('div', { class: 'review__meta' }, candidate.author || 'Unknown author')
      ),
      candidate.inLibrary ? el('span', { class: 'review__meta' }, 'In library') : null
    )
  );
}

function manualRow() {
  const classes = ['review__candidate'];
  if (step.manual) classes.push('review__candidate--selected');

  return el(
    'li',
    {},
    el(
      'label',
      { class: classes.join(' ') },
      el('input', {
        type: 'radio',
        name: 'candidate',
        checked: step.manual,
        onchange: () => {
          chooseManual();
          render();
        },
      }),
      el('span', {}, 'None of these, enter the details manually')
    )
  );
}

function candidatesSection() {
  if (step.candidates === null) return el('p', { class: 'review__message' }, 'Searching MAL...');

  return el(
    'div',
    { class: 'review__card' },
    step.error && el('p', { class: 'review__message review__message--error' }, step.error),
    step.candidates.length === 0 &&
      !step.error &&
      el(
        'p',
        { class: 'review__message review__message--error' },
        'Not found on MAL. Edit the search or enter the details manually.'
      ),
    el('ul', { class: 'review__candidates' }, ...step.candidates.map(candidateRow), manualRow())
  );
}

function detailsSection() {
  return el(
    'div',
    { class: 'review__card' },
    el(
      'div',
      { class: 'review__grid' },
      field('Title', textInput('title'), 'review__field--wide'),
      field('Author', textInput('author')),
      field(
        'Type',
        select(TYPES, form.type, (value) => {
          form.type = value;
        })
      ),
      field('Cover URL', textInput('coverUrl', 'url'), 'review__field--wide'),
      field(
        'Reading status',
        select(READING_STATUSES, form.readingStatus, (value) => {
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

function render() {
  const item = items[index];

  app.replaceChildren(
    el('p', { class: 'review__progress' }, `Bookmark ${index + 1} of ${items.length}`),
    el(
      'div',
      { class: 'review__card' },
      el('strong', {}, item.title || '(untitled)'),
      el('a', { class: 'review__url', href: item.url, target: '_blank', rel: 'noopener' }, item.url),
      item.folder && el('span', { class: 'review__meta' }, `Folder: ${item.folder}`)
    ),
    el(
      'form',
      {
        class: 'review__search',
        onsubmit: (event) => {
          event.preventDefault();
          search(step.query.trim());
        },
      },
      el('input', {
        type: 'search',
        value: step.query,
        oninput: (event) => {
          step.query = event.target.value;
        },
      }),
      el('button', { type: 'submit' }, 'Search again')
    ),
    candidatesSection(),
    detailsSection(),
    step.message && el('p', { class: 'review__message review__message--error' }, step.message),
    el(
      'div',
      { class: 'review__actions' },
      el('button', { type: 'button', disabled: step.saving, onclick: skip }, 'Skip'),
      el(
        'button',
        { type: 'button', class: 'review__save', disabled: step.saving, onclick: save },
        step.saving ? 'Saving...' : 'Save & next'
      )
    )
  );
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
        `${counts.added} added (${counts.manual} without a MAL match), ${counts.skipped} skipped.`
      ),
      el('p', { class: 'review__message' }, 'You can close this tab.')
    )
  );

  await api('/finish', { method: 'POST', body: JSON.stringify(counts) }).catch(() => {});
}

async function init() {
  try {
    items = await api('/items');
    await showStep();
  } catch (error) {
    app.replaceChildren(el('p', { class: 'review__message review__message--error' }, error.message));
  }
}

init();