import './styles.css';
import {
  DEFAULT_TAXONOMY,
  MEDIUM_OPTIONS,
  assignCallNumbers,
  formatLongDate,
  formatShortDate,
  normalizeTaxonomy,
  parseImageBuffer,
  previewCallNumber,
  processImageVisuals,
  suggestTitle,
} from './exif.js';
import {
  DEFAULT_PROFILE,
  SAMPLE_ARTWORKS,
  createArtworkRecord,
  deleteArtworkRecord,
  getAuthSession,
  isCloudConfigured,
  loadArchive,
  onAuthChange,
  reassignSubjectInStore,
  saveLocalArtworksList,
  saveSettingsAndTaxonomy,
  sendMagicLink,
  signInWithPassword,
  signOutCurator,
  updateArtworkRecord,
} from './storage.js';

// ============================================================================
// Application State
// ============================================================================

const state = {
  loading: true,
  loadError: null,
  auth: { mode: isCloudConfigured ? 'cloud' : 'local', user: null, isCurator: false, notAllowlisted: false },
  authTab: 'magic', // 'magic' | 'password'
  authBusy: false,
  authMessage: null,
  profile: { ...DEFAULT_PROFILE },
  taxonomy: normalizeTaxonomy(DEFAULT_TAXONOMY),
  artworks: [],
  view: 'exhibition', // 'exhibition' | 'index' | 'shelves' | 'taxonomy'
  shelvesGroupBy: 'age', // 'age' | 'subject' | 'year'
  filterAge: 'all',
  filterSubject: 'all',
  sortBy: 'date-desc',
  search: '',
  settingsTab: 'profile',
  intakeQueue: [],
  publishing: false,
  lightboxId: null,
  lightboxEditing: false,
  confirmDeleteId: null,
};

// ============================================================================
// Helpers & Derived Selectors
// ============================================================================

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function uid(prefix = 'q') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function getIndexedArtworks() {
  return assignCallNumbers(state.artworks, state.profile.birthdate, state.taxonomy);
}

function getSortedSubjects() {
  return [...state.taxonomy.subjects].sort((a, b) => {
    if (a.code === '00') return 1;
    if (b.code === '00') return -1;
    return a.code.localeCompare(b.code);
  });
}

function getFilteredArtworks() {
  const indexed = getIndexedArtworks();
  const q = state.search.trim().toLowerCase();

  const filtered = indexed.filter((item) => {
    if (state.filterAge === 'favorites' && !item.favorite) return false;
    if (state.filterAge !== 'all' && state.filterAge !== 'favorites') {
      if (String(item.ageClass.code) !== String(state.filterAge)) return false;
    }
    if (state.filterSubject !== 'all' && item.call.subjectId !== state.filterSubject) return false;
    if (q) {
      const hay = [
        item.title,
        item.story,
        item.paper,
        item.medium,
        item.call.full,
        item.call.code,
        item.call.ageClassTitle,
        item.call.subjectLabel,
        item.date,
        item.age.label,
        ...(item.tags || []),
        item.metadata?.camera || '',
        item.metadata?.fileName || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    if (state.sortBy === 'date-desc') return `${b.date}T${b.time || ''}`.localeCompare(`${a.date}T${a.time || ''}`);
    if (state.sortBy === 'date-asc') return `${a.date}T${a.time || ''}`.localeCompare(`${b.date}T${b.time || ''}`);
    if (state.sortBy === 'call-asc') return a.call.code.localeCompare(b.call.code);
    if (state.sortBy === 'call-desc') return b.call.code.localeCompare(a.call.code);
    return 0;
  });

  return filtered;
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3000);
}

function plateShareUrl(item) {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  if (item) url.searchParams.set('plate', item.id);
  return url.toString();
}

function syncPlateUrl(id) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set('plate', id);
  else url.searchParams.delete('plate');
  window.history.replaceState({}, '', url);
}

async function copyText(text, okMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(okMsg);
  } catch {
    showToast(text);
  }
}

// ============================================================================
// Rendering: Header, Masthead & Filter Ribbon
// ============================================================================

function renderChrome() {
  const isCurator = state.auth.isCurator;
  const name = (state.profile.childName || 'Archive').trim();
  const possessive = name.endsWith('s') ? `${name}’` : `${name}’s`;
  document.title = `${name} — Childhood Artwork Archive & ${state.taxonomy.systemName}`;
  document.getElementById('header-child-name').textContent = name.toUpperCase();

  // Public Visitor Mode vs. Curator Mode controls
  document.getElementById('open-deposit-btn').hidden = !isCurator;
  document.getElementById('open-settings-btn').hidden = !isCurator;
  document.getElementById('sign-out-btn').hidden = !isCurator;
  document.getElementById('masthead-curator-cta').hidden = !isCurator;
  document.getElementById('masthead-visitor-cta').hidden = isCurator;
  document.getElementById('run-exif-sample-btn').hidden = isCloudConfigured;

  const badge = document.getElementById('archive-mode-badge');
  badge.textContent = isCloudConfigured ? 'PUBLIC EXHIBITION' : 'LOCAL DEMO · CONNECT SUPABASE TO HOST';
  badge.className = `source-badge ${isCloudConfigured ? 'is-high' : 'is-medium'}`;

  const footerCuratorBtn = document.getElementById('footer-curator-btn');
  if (isCurator) {
    footerCuratorBtn.textContent = isCloudConfigured
      ? `Curator: ${state.auth.user?.email || 'Signed in'} · Sign out`
      : 'Local Curator Mode · Exit';
  } else {
    footerCuratorBtn.textContent = 'Curator Sign In';
  }

  document.getElementById('footer-colophon').textContent = isCloudConfigured
    ? `${possessive} Archive · Live shared exhibition`
    : `${possessive} Archive · Local demo mode (add Supabase keys in .env.local to publish live)`;

  const indexed = getIndexedArtworks();
  const years = indexed.map((x) => x.date?.slice(0, 4)).filter(Boolean).sort();
  const span = years.length
    ? years[0] === years[years.length - 1]
      ? years[0]
      : `${years[0]} – ${years[years.length - 1]}`
    : 'OPEN';
  const volumes = new Set(indexed.map((x) => x.ageClass.code)).size;
  const plateWord = indexed.length === 1 ? 'PLATE' : 'PLATES';
  const volWord = volumes === 1 ? 'VOLUME' : 'VOLUMES';

  document.getElementById('masthead-kicker').textContent =
    `CATALOG OF CHILDHOOD WORKS · ${span} · ${indexed.length} ${plateWord} · ${volumes} AGE ${volWord}`;
  document.getElementById('masthead-title').innerHTML = `${esc(possessive)} <em>Archive</em>`;
  document.getElementById('masthead-subtitle').textContent = state.profile.subtitle;
  document.getElementById('footer-taxonomy-rule').textContent =
    `${state.taxonomy.codePrefix} · [Age·Subject].[YYMM]-[Seq]`;

  document.querySelectorAll('.nav-link').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === state.view);
  });

  document.getElementById('filter-bar').hidden = state.view === 'taxonomy' || state.loading;
  renderFilterRibbon(indexed);
}

function renderFilterRibbon(indexed) {
  const countsByAge = new Map();
  let favCount = 0;
  for (const item of indexed) {
    countsByAge.set(item.ageClass.code, (countsByAge.get(item.ageClass.code) || 0) + 1);
    if (item.favorite) favCount += 1;
  }

  const tabsEl = document.getElementById('age-tabs');
  const activeAge = state.filterAge;
  const tabs = [
    `<button class="age-tab ${activeAge === 'all' ? 'is-active' : ''}" type="button" data-age="all">All (${indexed.length})</button>`,
  ];
  for (const cls of state.taxonomy.ageClasses) {
    const cnt = countsByAge.get(cls.code) || 0;
    if (!cnt) continue;
    tabs.push(
      `<button class="age-tab ${String(activeAge) === String(cls.code) ? 'is-active' : ''}" type="button" data-age="${cls.code}"><span class="tab-code">${cls.label}</span>${esc(cls.range)} (${cnt})</button>`
    );
  }
  if (favCount > 0) {
    tabs.push(
      `<button class="age-tab ${activeAge === 'favorites' ? 'is-active' : ''}" type="button" data-age="favorites">★ (${favCount})</button>`
    );
  }
  tabsEl.innerHTML = tabs.join('');

  const subjSel = document.getElementById('subject-filter');
  const subjCounts = new Map();
  for (const it of indexed) subjCounts.set(it.call.subjectId, (subjCounts.get(it.call.subjectId) || 0) + 1);
  const subjOpts = [`<option value="all">All subjects</option>`];
  for (const s of getSortedSubjects()) {
    const c = subjCounts.get(s.id) || 0;
    if (c > 0 || state.filterSubject === s.id) {
      subjOpts.push(`<option value="${esc(s.id)}" ${state.filterSubject === s.id ? 'selected' : ''}>x${s.code} ${esc(s.label)} (${c})</option>`);
    }
  }
  subjSel.innerHTML = subjOpts.join('');
  document.getElementById('sort-select').value = state.sortBy;
}

// ============================================================================
// Rendering: Main Views
// ============================================================================

function renderPaletteDots(palette) {
  if (!palette || !palette.length) return '<span style="color:var(--ink-muted)">—</span>';
  return `<span class="palette-strip">${palette
    .slice(0, 5)
    .map((hex) => `<span class="swatch" style="background:${esc(hex)}" title="${esc(hex)}"></span>`)
    .join('')}</span>`;
}

function renderSourceBadge(meta) {
  if (!meta?.dateSource) return '';
  const conf = meta.dateConfidence === 'high' ? 'is-high' : meta.dateConfidence === 'medium' ? 'is-medium' : '';
  return `<span class="source-badge ${conf}" title="${esc(meta.dateSourceLabel || meta.dateSource)}">${esc(meta.dateSource)}</span>`;
}

function renderEmptyState() {
  const hasFilters = state.filterAge !== 'all' || state.filterSubject !== 'all' || state.search.trim() !== '';
  if (hasFilters) {
    return `
      <div class="empty-state">
        <h2>No matching plates</h2>
        <p>Nothing in the catalog matches your current age volume, subject class, or search query.</p>
        <button id="reset-filters-btn" class="btn" type="button">Reset filters</button>
      </div>
    `;
  }
  if (state.auth.isCurator) {
    return `
      <div class="empty-state">
        <h2>The archive shelves are ready</h2>
        <p>Upload photos of ${esc(state.profile.childName)}’s drawings, paintings, or collages. Photo metadata is examined locally and each plate publishes live to your gallery.</p>
        <button id="empty-deposit-btn" class="btn btn-primary" type="button">+ Deposit first artwork</button>
      </div>
    `;
  }
  return `
    <div class="empty-state">
      <h2>First exhibition opening soon</h2>
      <p>${esc(state.profile.childName)}’s archive is set up and waiting for its first published artworks.</p>
      <button id="empty-curator-btn" class="btn" type="button">Curator Sign In</button>
    </div>
  `;
}

function renderExhibitionView(items) {
  if (!items.length) return renderEmptyState();
  const isCurator = state.auth.isCurator;
  return `
    <div class="exhibition-stream">
      ${items
        .map((item, idx) => {
          const reversed = idx % 2 === 1 ? 'is-reversed' : '';
          const figNum = String(idx + 1).padStart(2, '0');
          const captureInfo = [
            item.metadata?.camera,
            item.metadata?.width && item.metadata?.height ? `${item.metadata.width} × ${item.metadata.height}` : null,
          ]
            .filter(Boolean)
            .join(' · ');

          return `
            <article class="exhibition-row ${reversed}" data-id="${esc(item.id)}">
              <div class="plate-col">
                <figure class="plate-frame" data-open-lightbox="${esc(item.id)}" tabindex="0" role="button" aria-label="Inspect ${esc(item.title)}">
                  <div class="plate-img-wrap">
                    <img src="${esc(item.imageSrc)}" alt="${esc(item.title)} — ${esc(item.call.subjectLabel)}, ${esc(item.age.label)}" ${item.metadata?.width && item.metadata?.height ? `width="${item.metadata.width}" height="${item.metadata.height}"` : ''} decoding="async" />
                  </div>
                  <figcaption class="plate-caption-bar">
                    <span>FIG. ${figNum} · ${esc(item.call.full)}</span>
                    <span>${esc(item.medium || item.paper || item.call.subjectLabel)}</span>
                  </figcaption>
                </figure>
              </div>

              <div class="copy-col">
                <div class="call-header">
                  <div class="call-stamp">
                    <span class="call-dot" aria-hidden="true"></span>
                    <span>${esc(item.call.full)}</span>
                    <span class="age-pill">${esc(item.age.label)}</span>
                  </div>
                  ${
                    isCurator
                      ? `<button class="star-btn ${item.favorite ? 'is-starred' : ''}" type="button" data-toggle-star="${esc(item.id)}" aria-label="${item.favorite ? 'Remove star' : 'Star artwork'}" title="${item.favorite ? 'Starred' : 'Star work'}">${item.favorite ? '★' : '☆'}</button>`
                      : item.favorite
                      ? `<span class="star-btn is-starred" aria-label="Featured highlight" title="Featured highlight">★</span>`
                      : ''
                  }
                </div>

                <h2 class="work-title">${esc(item.title)}</h2>

                ${
                  item.story
                    ? `<p class="work-story ${item.story.startsWith('“') || item.story.startsWith('"') ? 'is-quote' : ''}">${esc(item.story)}</p>`
                    : ''
                }

                <dl class="meta-colophon">
                  <div class="meta-row">
                    <dt class="meta-label">Date</dt>
                    <dd class="meta-value">${esc(formatLongDate(item.date))} ${renderSourceBadge(item.metadata)}</dd>
                  </div>
                  <div class="meta-row">
                    <dt class="meta-label">Class</dt>
                    <dd class="meta-value">${esc(item.call.ageClassLabel)} ${esc(item.call.ageClassTitle)} · ${esc(item.call.subjectLabel)}</dd>
                  </div>
                  ${
                    item.medium || item.paper
                      ? `<div class="meta-row">
                          <dt class="meta-label">Materials</dt>
                          <dd class="meta-value">${esc([item.medium, item.paper].filter(Boolean).join(' · '))}</dd>
                        </div>`
                      : ''
                  }
                  ${
                    captureInfo
                      ? `<div class="meta-row">
                          <dt class="meta-label">Capture</dt>
                          <dd class="meta-value mono" style="font-size:0.75rem;color:var(--ink-secondary);">${esc(captureInfo)}</dd>
                        </div>`
                      : ''
                  }
                  <div class="meta-row">
                    <dt class="meta-label">Pigments</dt>
                    <dd class="meta-value">${renderPaletteDots(item.palette)}</dd>
                  </div>
                </dl>

                <div class="work-links">
                  <button class="editorial-link" type="button" data-open-lightbox="${esc(item.id)}">Inspect plate ↗</button>
                  <button class="editorial-link" type="button" data-share-plate="${esc(item.id)}" style="color:var(--ink-secondary);">Copy link</button>
                  ${
                    isCurator
                      ? `<button class="editorial-link" type="button" data-open-edit="${esc(item.id)}" style="color:var(--ink-secondary);">Edit entry</button>`
                      : ''
                  }
                </div>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderIndexView(items) {
  if (!items.length) return renderEmptyState();
  return `
    <div class="ledger-wrap">
      <table class="ledger-table">
        <thead>
          <tr>
            <th>Call No.</th>
            <th>Title &amp; Subject Class</th>
            <th>Age</th>
            <th>Date</th>
            <th>Source</th>
            <th>Pigments</th>
          </tr>
        </thead>
        <tbody>
          ${items
            .map(
              (item) => `
              <tr class="ledger-row" data-open-lightbox="${esc(item.id)}" data-preview-id="${esc(item.id)}">
                <td class="mono" style="font-size:0.82rem;white-space:nowrap;">
                  ${item.favorite ? '<span style="color:var(--accent);margin-right:0.3rem;">★</span>' : ''}${esc(item.call.full)}
                </td>
                <td>
                  <div class="ledger-title-cell">
                    <img class="ledger-mini-thumb" src="${esc(item.thumbSrc || item.imageSrc)}" alt="" decoding="async" />
                    <div>
                      <div class="ledger-title">${esc(item.title)}</div>
                      <div class="ledger-sub">${esc(item.call.subjectLabel)}${item.medium ? ` · ${esc(item.medium)}` : ''}</div>
                    </div>
                  </div>
                </td>
                <td class="mono" style="font-size:0.8rem;white-space:nowrap;">${esc(item.age.label)}</td>
                <td class="mono" style="font-size:0.8rem;white-space:nowrap;color:var(--ink-secondary);">${esc(formatShortDate(item.date))}</td>
                <td>${renderSourceBadge(item.metadata)}</td>
                <td>${renderPaletteDots(item.palette)}</td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderShelvesView(items) {
  if (!items.length) return renderEmptyState();

  const groups = new Map();
  for (const item of items) {
    const key =
      state.shelvesGroupBy === 'age'
        ? String(item.ageClass.code)
        : state.shelvesGroupBy === 'subject'
        ? item.call.subjectId
        : item.date?.slice(0, 4) || 'Undated';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }

  const orderedKeys = [...groups.keys()].sort((a, b) => {
    if (state.shelvesGroupBy === 'age') return Number(a) - Number(b);
    if (state.shelvesGroupBy === 'subject') {
      const sa = state.taxonomy.subjects.find((s) => s.id === a)?.code || '99';
      const sb = state.taxonomy.subjects.find((s) => s.id === b)?.code || '99';
      return sa.localeCompare(sb);
    }
    return b.localeCompare(a);
  });

  const groupLabel =
    state.shelvesGroupBy === 'age'
      ? 'AGE VOLUMES'
      : state.shelvesGroupBy === 'subject'
      ? 'SUBJECT CLASSES'
      : 'YEAR DRAWERS';

  const toolbar = `
    <div class="shelves-toolbar">
      <span class="mono" style="font-size:0.74rem;color:var(--ink-muted);">
        ${orderedKeys.length} ${groupLabel} · ${items.length} PLATES
      </span>
      <div class="segmented" role="group" aria-label="Group shelves by">
        <button type="button" data-shelf-group="age" class="${state.shelvesGroupBy === 'age' ? 'is-active' : ''}">By Age</button>
        <button type="button" data-shelf-group="subject" class="${state.shelvesGroupBy === 'subject' ? 'is-active' : ''}">By Subject</button>
        <button type="button" data-shelf-group="year" class="${state.shelvesGroupBy === 'year' ? 'is-active' : ''}">By Year</button>
      </div>
    </div>
  `;

  const body = orderedKeys
    .map((key) => {
      const list = groups.get(key);
      let code = key;
      let heading = `Collected Works of ${key}`;
      let sub = `${list.length} ${list.length === 1 ? 'plate' : 'plates'}`;
      if (state.shelvesGroupBy === 'age') {
        const cls = state.taxonomy.ageClasses.find((c) => String(c.code) === key) || state.taxonomy.ageClasses[0];
        code = cls.label;
        heading = cls.title;
        sub = `${cls.range} · ${list.length} ${list.length === 1 ? 'plate' : 'plates'}`;
      } else if (state.shelvesGroupBy === 'subject') {
        const subj = state.taxonomy.subjects.find((s) => s.id === key);
        code = `x${subj?.code || '00'}`;
        heading = subj?.label || 'General';
      }

      return `
        <section class="shelf-group">
          <div class="shelf-header">
            <h2 class="shelf-title"><span class="shelf-code">${esc(code)}</span>${esc(heading)}</h2>
            <span class="shelf-meta">${esc(sub)}</span>
          </div>
          <div class="shelf-grid">
            ${list
              .map(
                (item) => `
                <article class="shelf-card" data-open-lightbox="${esc(item.id)}" tabindex="0" role="button">
                  <div class="shelf-card-mat">
                    <img src="${esc(item.thumbSrc || item.imageSrc)}" alt="${esc(item.title)}" decoding="async" />
                  </div>
                  <div class="shelf-card-meta">
                    <div class="shelf-card-call">
                      <span>${esc(item.call.full)}</span>
                      <span>${esc(formatShortDate(item.date))}</span>
                    </div>
                    <div class="shelf-card-title">${esc(item.title)}</div>
                    <div style="font-size:0.78rem;color:var(--ink-secondary);">${esc(item.age.label)} · ${esc(item.call.subjectLabel)}</div>
                  </div>
                </article>
              `
              )
              .join('')}
          </div>
        </section>
      `;
    })
    .join('');

  return toolbar + body;
}

function renderTaxonomyView() {
  const isCurator = state.auth.isCurator;
  const indexed = getIndexedArtworks();
  const specimen = indexed[indexed.length - 1] || {
    title: 'Big Whale & Tiny Red Boat',
    date: '2025-09-14',
    age: { label: '4 yrs, 6 mos', years: 4 },
    call: {
      codePrefix: state.taxonomy.codePrefix,
      ageDigit: '4',
      subjectCode: '10',
      cutter: '2509',
      seq: '01',
      code: '410.2509-01',
      full: `${state.taxonomy.codePrefix} 410.2509-01`,
      ageClassTitle: state.taxonomy.ageClasses[4].title,
      subjectLabel: state.taxonomy.subjects[0].label,
    },
  };

  const ageCounts = new Map();
  const subjCounts = new Map();
  for (const it of indexed) {
    ageCounts.set(it.ageClass.code, (ageCounts.get(it.ageClass.code) || 0) + 1);
    subjCounts.set(it.call.subjectId, (subjCounts.get(it.call.subjectId) || 0) + 1);
  }

  return `
    <section class="taxonomy-section">
      <div class="taxonomy-anatomy-card">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.75rem;margin-bottom:0.35rem;">
          <p class="masthead-kicker" style="margin:0;">${esc(state.taxonomy.systemName.toUpperCase())} · SPECIMEN: ${esc(specimen.title.toUpperCase())}</p>
          ${isCurator ? `<button id="open-taxonomy-editor-btn" class="btn btn-sm" type="button">Customize classes ✎</button>` : ''}
        </div>

        <div class="taxonomy-anatomy-code" aria-label="Example call number ${esc(specimen.call.full)}">
          <span style="color:var(--ink-muted);font-size:0.6em;margin-right:0.35rem;">${esc(specimen.call.codePrefix)}</span>
          <span class="taxonomy-part is-age" title="Age volume">${esc(specimen.call.ageDigit)}</span>
          <span class="taxonomy-part is-subj" title="Subject / theme class">${esc(specimen.call.subjectCode)}</span>
          <span style="color:var(--ink-muted)">.</span>
          <span class="taxonomy-part is-date" title="Year and month">${esc(specimen.call.cutter)}</span>
          <span style="color:var(--ink-muted)">-</span>
          <span class="taxonomy-part is-seq" title="Accession sequence">${esc(specimen.call.seq)}</span>
        </div>

        <div class="taxonomy-legend-grid">
          <div class="taxonomy-legend-item">
            <h3 style="color:var(--accent);">1. Hundreds (${esc(specimen.call.ageDigit)}00)</h3>
            <p>${esc(state.profile.childName)}’s completed age in years on the date made — here <strong>${esc(specimen.age.label)}</strong> (${esc(specimen.call.ageClassTitle)}).</p>
          </div>
          <div class="taxonomy-legend-item">
            <h3>2. Tens (x${esc(specimen.call.subjectCode)})</h3>
            <p>Subject &amp; theme division — here <strong>${esc(specimen.call.subjectLabel)}</strong>.</p>
          </div>
          <div class="taxonomy-legend-item">
            <h3 style="color:var(--ok);">3. Cutter (.${esc(specimen.call.cutter)})</h3>
            <p>Chronological year and month (<span class="mono">YYMM</span>) read automatically from photo EXIF metadata or filename timestamps.</p>
          </div>
          <div class="taxonomy-legend-item">
            <h3>4. Suffix (-${esc(specimen.call.seq)})</h3>
            <p>Sequential accession slot within the same age, subject class, and month.</p>
          </div>
        </div>
      </div>

      <div class="taxonomy-tables-grid">
        <div>
          <h2 class="key-heading">Age Volumes (000–900)</h2>
          <div style="border-top:1px solid var(--rule-strong);">
            ${state.taxonomy.ageClasses
              .map((cls) => {
                const cnt = ageCounts.get(cls.code) || 0;
                return `
                <button class="key-row" type="button" data-jump-age="${cls.code}" ${cnt === 0 ? 'disabled' : ''}>
                  <span class="key-row-left">
                    <span class="key-row-code">${cls.label}</span>
                    <span><strong>${esc(cls.title)}</strong> <span style="color:var(--ink-muted);font-size:0.84rem;">· ${esc(cls.range)}</span></span>
                  </span>
                  <span class="key-row-count">${cnt} ${cnt === 1 ? 'work' : 'works'}</span>
                </button>
              `;
              })
              .join('')}
          </div>
        </div>

        <div>
          <div style="display:flex;align-items:baseline;justify-content:space-between;gap:0.75rem;margin-bottom:1rem;">
            <h2 class="key-heading" style="margin:0;">Subject &amp; Theme Classes (00–99)</h2>
            ${isCurator ? `<button type="button" class="editorial-link" style="font-size:0.76rem;" data-open-tax-tab>Edit list</button>` : ''}
          </div>
          <div style="border-top:1px solid var(--rule-strong);">
            ${getSortedSubjects()
              .map((s) => {
                const cnt = subjCounts.get(s.id) || 0;
                return `
                <button class="key-row" type="button" data-jump-subject="${esc(s.id)}" ${cnt === 0 ? 'disabled' : ''}>
                  <span class="key-row-left">
                    <span class="key-row-code">x${esc(s.code)}</span>
                    <span>${esc(s.label)}</span>
                  </span>
                  <span class="key-row-count">${cnt} ${cnt === 1 ? 'work' : 'works'}</span>
                </button>
              `;
              })
              .join('')}
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderApp() {
  renderChrome();
  const mount = document.getElementById('app-view');

  if (state.loading) {
    mount.innerHTML = `<div class="empty-state"><p class="mono" style="font-size:0.8rem;">Loading ${esc(state.profile.childName)}’s archive…</p></div>`;
    return;
  }

  if (state.loadError) {
    mount.innerHTML = `
      <div class="empty-state">
        <h2>Unable to reach archive database</h2>
        <p>${esc(state.loadError)}</p>
        <button id="retry-load-btn" class="btn" type="button">Retry</button>
      </div>
    `;
    return;
  }

  const items = getFilteredArtworks();
  if (state.view === 'exhibition') mount.innerHTML = renderExhibitionView(items);
  else if (state.view === 'index') mount.innerHTML = renderIndexView(items);
  else if (state.view === 'shelves') mount.innerHTML = renderShelvesView(items);
  else if (state.view === 'taxonomy') mount.innerHTML = renderTaxonomyView();
}

// ============================================================================
// Curator Authentication Modal
// ============================================================================

function openAuthModal() {
  state.authMessage = null;
  renderAuthModal();
  const el = document.getElementById('auth-overlay');
  el.classList.add('is-open');
  el.setAttribute('aria-hidden', 'false');
}

function closeAuthModal() {
  const el = document.getElementById('auth-overlay');
  el.classList.remove('is-open');
  el.setAttribute('aria-hidden', 'true');
}

function renderAuthModal() {
  const body = document.getElementById('auth-modal-body');

  if (!isCloudConfigured) {
    body.innerHTML = `
      <div class="status-banner">
        <strong>Local Demo Mode</strong> — Supabase environment variables (<code>VITE_SUPABASE_URL</code> &amp; <code>VITE_SUPABASE_ANON_KEY</code>) are not configured yet.
        You can unlock Local Curator Mode right now to test uploading, EXIF parsing, and editing locally. See <code>README.md</code> for the 5-minute Supabase + Vercel/Netlify setup.
      </div>
      <button id="enter-local-curator-btn" class="btn btn-primary" type="button">Enter Local Curator Mode</button>
    `;
    return;
  }

  if (state.auth.notAllowlisted && state.auth.user) {
    body.innerHTML = `
      <div class="status-banner" style="border-color:var(--accent);">
        Signed in as <strong>${esc(state.auth.user.email)}</strong>, but this email is not listed in <code>public.archive_curators</code> in Supabase yet.
        Add it in Supabase SQL Editor, then refresh.
      </div>
      <button id="auth-signout-noncurator" class="btn" type="button">Sign out</button>
    `;
    return;
  }

  body.innerHTML = `
    <p style="margin:0;font-size:0.86rem;color:var(--ink-secondary);">
      Public visitors can browse freely. Sign in with your curator email to upload new artworks, inspect EXIF metadata, edit notes, or customize taxonomy classes.
    </p>

    <div class="segmented" style="align-self:flex-start;">
      <button type="button" data-auth-tab="magic" class="${state.authTab === 'magic' ? 'is-active' : ''}">Magic Link</button>
      <button type="button" data-auth-tab="password" class="${state.authTab === 'password' ? 'is-active' : ''}">Password</button>
    </div>

    ${
      state.authMessage
        ? `<div class="status-banner" style="border-color:${state.authMessage.error ? 'var(--accent)' : 'var(--ok)'};color:${state.authMessage.error ? 'var(--accent)' : 'var(--ok)'};">${esc(state.authMessage.text)}</div>`
        : ''
    }

    <form id="curator-auth-form" style="display:flex;flex-direction:column;gap:0.9rem;">
      <div class="field">
        <label for="auth-email">Curator Email</label>
        <input id="auth-email" class="input" type="email" autocomplete="email" placeholder="you@example.com" required />
      </div>
      ${
        state.authTab === 'password'
          ? `<div class="field">
              <label for="auth-password">Password</label>
              <input id="auth-password" class="input" type="password" autocomplete="current-password" required />
            </div>`
          : ''
      }
      <button class="btn btn-primary" type="submit" ${state.authBusy ? 'disabled' : ''}>
        ${
          state.authBusy
            ? 'Please wait…'
            : state.authTab === 'magic'
            ? 'Send Magic Sign-In Link'
            : 'Sign In'
        }
      </button>
    </form>
  `;
}

// ============================================================================
// Intake Drawer (Curator Only)
// ============================================================================

function openDepositDrawer() {
  if (!state.auth.isCurator) return openAuthModal();
  const el = document.getElementById('deposit-overlay');
  el.classList.add('is-open');
  el.setAttribute('aria-hidden', 'false');
  renderIntakeQueue();
}

function closeDepositDrawer() {
  const el = document.getElementById('deposit-overlay');
  el.classList.remove('is-open');
  el.setAttribute('aria-hidden', 'true');
}

async function handleIncomingFiles(fileList) {
  if (!state.auth.isCurator) return;
  const files = Array.from(fileList || []).filter(
    (f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|avif|gif)$/i.test(f.name)
  );
  if (!files.length) {
    showToast('Please select image files (JPEG, PNG, WebP, or HEIC).');
    return;
  }

  openDepositDrawer();
  document.getElementById('intake-status').textContent = `Examining metadata for ${files.length} ${files.length === 1 ? 'file' : 'files'}…`;

  const defaultSubj = state.taxonomy.subjects[0]?.id || 'general';
  for (const file of files) {
    const ab = await file.arrayBuffer();
    const meta = parseImageBuffer(ab, file.name, file.lastModified, file.type);
    const visuals = await processImageVisuals(file, 2000, 640);

    state.intakeQueue.push({
      queueId: uid('q'),
      title: suggestTitle(file.name, meta.date, meta.embeddedTitle),
      date: meta.date,
      time: meta.time,
      subject: defaultSubj,
      medium: 'Tempera & Acrylic',
      paper: '',
      story: meta.embeddedDescription || '',
      tagsText: '',
      imageSrc: visuals.dataUrl,
      thumbDataUrl: visuals.thumbDataUrl,
      fullBlob: visuals.fullBlob,
      thumbBlob: visuals.thumbBlob,
      previewable: visuals.previewable,
      palette: visuals.palette,
      showRaw: false,
      metadata: {
        ...meta,
        width: visuals.naturalWidth || meta.width,
        height: visuals.naturalHeight || meta.height,
      },
    });
  }

  renderIntakeQueue();
  showToast(`Examined ${files.length} ${files.length === 1 ? 'image' : 'images'} — review dates & call numbers.`);
}

async function runSampleExifTest() {
  try {
    const base = import.meta.env.BASE_URL || '/';
    const res = await fetch(`${base}assets/art_ocean_whale.jpg`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ab = await res.arrayBuffer();
    const sampleFile = new File([ab], 'IMG_20250914_whale_scan.jpg', { type: 'image/jpeg', lastModified: Date.now() });
    await handleIncomingFiles([sampleFile]);
  } catch {
    showToast('Pick any photo from your device to test metadata extraction.');
  }
}

function renderIntakeQueue() {
  const container = document.getElementById('intake-queue');
  const statusEl = document.getElementById('intake-status');
  const commitBtn = document.getElementById('commit-intake-btn');
  const clearBtn = document.getElementById('clear-queue-btn');

  if (!state.intakeQueue.length) {
    container.innerHTML = '';
    statusEl.textContent = 'No files queued';
    commitBtn.disabled = true;
    commitBtn.textContent = isCloudConfigured ? 'Publish Artwork' : 'Catalog Artwork';
    clearBtn.hidden = true;
    return;
  }

  clearBtn.hidden = state.publishing;
  commitBtn.disabled = state.publishing;
  const actionVerb = isCloudConfigured ? 'Publish' : 'Catalog';
  commitBtn.textContent = state.publishing
    ? 'Uploading…'
    : state.intakeQueue.length === 1
    ? `${actionVerb} 1 Artwork`
    : `${actionVerb} ${state.intakeQueue.length} Artworks`;
  if (!state.publishing) {
    statusEl.textContent = `${state.intakeQueue.length} queued · live ${state.taxonomy.codePrefix} call numbers assigned`;
  }

  const subjects = getSortedSubjects();
  const assignedPrefixes = [];

  container.innerHTML =
    state.intakeQueue
      .map((item) => {
        const preview = previewCallNumber(
          state.profile.birthdate,
          item.date,
          item.subject,
          state.artworks,
          state.taxonomy,
          assignedPrefixes
        );
        assignedPrefixes.push(preview.prefix);

        const confClass =
          item.metadata.dateConfidence === 'high' ? 'is-high' : item.metadata.dateConfidence === 'medium' ? 'is-medium' : '';

        const thumbHtml = item.previewable
          ? `<img class="intake-thumb" src="${esc(item.thumbDataUrl || item.imageSrc)}" alt="" />`
          : `<div class="intake-thumb" style="display:flex;align-items:center;justify-content:center;font-family:var(--font-mono);font-size:0.68rem;text-align:center;padding:0.4rem;color:var(--ink-muted);">${esc(item.metadata.container)}<br/>EXIF Read</div>`;

        const candidatesHtml =
          (item.metadata.dateCandidates || []).length > 1
            ? `<div style="margin-top:0.55rem;display:flex;flex-wrap:wrap;gap:0.35rem;align-items:center;">
                <span style="color:var(--ink-muted);font-size:0.65rem;">FOUND TIMESTAMPS:</span>
                ${item.metadata.dateCandidates
                  .map(
                    (c) =>
                      `<button type="button" class="source-badge" data-pick-date="${esc(item.queueId)}" data-date-val="${esc(c.date)}" data-date-src="${esc(c.code)}" data-date-label="${esc(c.label)}" data-date-conf="${esc(c.confidence)}">${esc(c.label)}: ${esc(c.date)}</button>`
                  )
                  .join('')}
              </div>`
            : '';

        return `
          <div class="intake-item" data-queue-id="${esc(item.queueId)}">
            <div class="intake-top">
              <div>
                ${thumbHtml}
                <div style="margin-top:0.45rem;">${renderPaletteDots(item.palette)}</div>
              </div>
              <div style="display:flex;flex-direction:column;gap:0.45rem;min-width:0;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
                  <span class="call-stamp"><span class="call-dot"></span>${esc(preview.full)}</span>
                  <button type="button" class="btn btn-ghost btn-sm" data-remove-queue="${esc(item.queueId)}">Remove</button>
                </div>
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.45rem;">
                  <span class="source-badge ${confClass}">${esc(item.metadata.dateSourceLabel)}</span>
                  <span class="age-pill" style="${preview.age.preBirth ? 'border-color:var(--accent);color:var(--accent);' : ''}">
                    ${esc(preview.age.label)} · ${esc(preview.ageClass.label)}
                  </span>
                </div>
                ${
                  preview.age.preBirth
                    ? `<div style="font-size:0.76rem;color:var(--accent);">Photo date is earlier than ${esc(state.profile.childName)}’s birthdate (${esc(state.profile.birthdate)}).</div>`
                    : ''
                }
                <div class="mono" style="font-size:0.7rem;color:var(--ink-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                  ${esc(item.metadata.fileName)} · ${esc(item.metadata.container)} · ${esc(item.metadata.fileSizeLabel)}
                  ${item.metadata.width ? ` · ${item.metadata.width}×${item.metadata.height}` : ''}
                </div>
              </div>
            </div>

            <div class="intake-grid">
              <div class="field is-full">
                <label>Title</label>
                <input class="input" type="text" data-q-field="title" data-qid="${esc(item.queueId)}" value="${esc(item.title)}" />
              </div>
              <div class="field">
                <label>Date Made</label>
                <input class="input mono" type="date" data-q-field="date" data-qid="${esc(item.queueId)}" value="${esc(item.date)}" />
              </div>
              <div class="field">
                <label>Subject / Theme Class</label>
                <select class="select" data-q-field="subject" data-qid="${esc(item.queueId)}">
                  ${subjects
                    .map((s) => `<option value="${esc(s.id)}" ${item.subject === s.id ? 'selected' : ''}>x${esc(s.code)} — ${esc(s.label)}</option>`)
                    .join('')}
                </select>
              </div>
              <div class="field">
                <label>Medium (optional)</label>
                <input class="input" type="text" list="medium-suggestions" data-q-field="medium" data-qid="${esc(item.queueId)}" value="${esc(item.medium)}" placeholder="Watercolor, crayon…" />
              </div>
              <div class="field">
                <label>Paper / Format (optional)</label>
                <input class="input" type="text" data-q-field="paper" data-qid="${esc(item.queueId)}" value="${esc(item.paper)}" placeholder="e.g. Sketchbook 9 × 12 in" />
              </div>
              <div class="field is-full">
                <label>Story or Quote (optional)</label>
                <textarea class="textarea" data-q-field="story" data-qid="${esc(item.queueId)}" placeholder="What did he say about it? Where was it made?">${esc(item.story)}</textarea>
              </div>
              <div class="field is-full">
                <label>Tags (comma-separated)</label>
                <input class="input" type="text" data-q-field="tagsText" data-qid="${esc(item.queueId)}" value="${esc(item.tagsText)}" placeholder="dinosaurs, school, gift" />
              </div>
            </div>

            <div class="raw-meta-box">
              <button type="button" class="editorial-link" style="font-size:0.74rem;" data-toggle-raw="${esc(item.queueId)}">
                ${item.showRaw ? 'Hide inspected file metadata' : `Inspect raw file metadata (${item.metadata.tagCount || 0} embedded tags)`}
              </button>
              ${
                item.showRaw
                  ? `<div class="raw-meta-grid">
                      <div><span class="raw-meta-k">Container</span>${esc(item.metadata.container)}</div>
                      <div><span class="raw-meta-k">Date Source</span>${esc(item.metadata.dateSourceLabel)}</div>
                      <div><span class="raw-meta-k">Camera</span>${esc(item.metadata.camera || 'Not embedded')}</div>
                      <div><span class="raw-meta-k">Lens</span>${esc(item.metadata.lens || 'Not embedded')}</div>
                      <div><span class="raw-meta-k">Exposure</span>${esc(item.metadata.exposure || 'Not embedded')}</div>
                      <div><span class="raw-meta-k">Dimensions</span>${item.metadata.width ? `${item.metadata.width} × ${item.metadata.height} px` : '—'}</div>
                      <div><span class="raw-meta-k">Color Space / Orient.</span>${esc(item.metadata.colorSpace || 'sRGB')} · #${esc(item.metadata.orientation || 1)}</div>
                      <div><span class="raw-meta-k">GPS Tag</span>${esc(item.metadata.gps || 'None')}</div>
                    </div>
                    ${candidatesHtml}`
                  : ''
              }
            </div>
          </div>
        `;
      })
      .join('') +
    `<datalist id="medium-suggestions">${MEDIUM_OPTIONS.map((m) => `<option value="${esc(m)}"></option>`).join('')}</datalist>`;
}

async function commitIntakeQueue() {
  if (!state.intakeQueue.length || state.publishing) return;
  state.publishing = true;
  const total = state.intakeQueue.length;
  renderIntakeQueue();

  const statusEl = document.getElementById('intake-status');
  let published = 0;

  try {
    for (let i = 0; i < state.intakeQueue.length; i += 1) {
      const q = state.intakeQueue[i];
      statusEl.textContent = isCloudConfigured
        ? `Uploading ${i + 1} of ${total} to cloud storage…`
        : `Saving ${i + 1} of ${total}…`;

      const created = await createArtworkRecord(
        {
          title: q.title.trim() || 'Untitled Study',
          date: q.date || new Date().toISOString().slice(0, 10),
          time: q.time || '',
          subject: q.subject || 'general',
          medium: q.medium.trim(),
          paper: q.paper.trim(),
          story: q.story.trim(),
          tags: q.tagsText.split(',').map((t) => t.trim()).filter(Boolean),
          favorite: false,
          imageSrc: q.imageSrc,
          thumbDataUrl: q.thumbDataUrl,
          fullBlob: q.fullBlob,
          thumbBlob: q.thumbBlob,
          palette: q.palette,
          metadata: {
            container: q.metadata.container,
            dateSource: q.metadata.dateSource,
            dateSourceLabel: q.metadata.dateSourceLabel,
            dateConfidence: q.metadata.dateConfidence,
            camera: q.metadata.camera,
            lens: q.metadata.lens,
            exposure: q.metadata.exposure,
            width: q.metadata.width,
            height: q.metadata.height,
            fileName: q.metadata.fileName,
            fileSizeLabel: q.metadata.fileSizeLabel,
            colorSpace: q.metadata.colorSpace,
            orientation: q.metadata.orientation,
            gps: q.metadata.gps,
          },
        },
        state.artworks
      );
      state.artworks.unshift(created);
      published += 1;
    }

    state.intakeQueue = [];
    state.filterAge = 'all';
    state.filterSubject = 'all';
    state.search = '';
    document.getElementById('search-input').value = '';
    closeDepositDrawer();
    renderApp();
    showToast(
      isCloudConfigured
        ? `Published ${published} ${published === 1 ? 'artwork' : 'artworks'} live to ${state.profile.childName}’s Archive.`
        : `Cataloged ${published} ${published === 1 ? 'artwork' : 'artworks'} locally.`
    );
  } catch (err) {
    showToast(`Upload failed: ${err?.message || 'Check your Supabase curator permissions.'}`);
    if (published > 0) {
      state.intakeQueue = state.intakeQueue.slice(published);
      renderApp();
    }
  } finally {
    state.publishing = false;
    renderIntakeQueue();
  }
}

// ============================================================================
// Plate Lightbox, Direct Sharing & Archival Label Export
// ============================================================================

function openLightbox(id, startEditing = false) {
  state.lightboxId = id;
  state.lightboxEditing = startEditing && state.auth.isCurator;
  state.confirmDeleteId = null;
  syncPlateUrl(id);
  const overlay = document.getElementById('lightbox-overlay');
  overlay.classList.add('is-open');
  overlay.setAttribute('aria-hidden', 'false');
  renderLightbox();
}

function closeLightbox() {
  state.lightboxId = null;
  state.lightboxEditing = false;
  state.confirmDeleteId = null;
  syncPlateUrl(null);
  const overlay = document.getElementById('lightbox-overlay');
  overlay.classList.remove('is-open');
  overlay.setAttribute('aria-hidden', 'true');
}

function navigateLightbox(delta) {
  const list = getFilteredArtworks();
  const idx = list.findIndex((x) => x.id === state.lightboxId);
  if (idx === -1 || list.length < 2) return;
  const next = list[(idx + delta + list.length) % list.length];
  state.lightboxId = next.id;
  state.lightboxEditing = false;
  state.confirmDeleteId = null;
  syncPlateUrl(next.id);
  renderLightbox();
}

function renderLightbox() {
  const panel = document.getElementById('lightbox-panel');
  const item = getIndexedArtworks().find((x) => x.id === state.lightboxId);
  if (!item) return;

  const isCurator = state.auth.isCurator;
  const list = getFilteredArtworks();
  const pos = list.findIndex((x) => x.id === item.id);

  const stageHtml = `
    <div class="lightbox-stage">
      <div class="lightbox-image-area">
        <img src="${esc(item.imageSrc)}" alt="${esc(item.title)}" />
      </div>
      <div class="lightbox-stage-bar">
        <span>${pos >= 0 ? `PLATE ${pos + 1} / ${list.length}` : esc(item.call.full)}</span>
        <div style="display:flex;gap:0.4rem;">
          <button class="btn btn-sm" type="button" data-lb-nav="-1" ${list.length < 2 ? 'disabled' : ''}>← Prev</button>
          <button class="btn btn-sm" type="button" data-lb-nav="1" ${list.length < 2 ? 'disabled' : ''}>Next →</button>
        </div>
      </div>
    </div>
  `;

  if (state.lightboxEditing && isCurator) {
    panel.innerHTML = `
      ${stageHtml}
      <div class="lightbox-side">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <span class="masthead-kicker" style="margin:0;">EDIT CATALOG CARD</span>
          <button class="btn btn-ghost btn-sm" type="button" data-lb-close>Close ✕</button>
        </div>

        <form id="lb-edit-form" style="display:flex;flex-direction:column;gap:0.85rem;">
          <div class="field">
            <label>Title</label>
            <input class="input" name="title" value="${esc(item.title)}" required />
          </div>
          <div class="intake-grid">
            <div class="field">
              <label>Date Made</label>
              <input class="input mono" type="date" name="date" value="${esc(item.date)}" required />
            </div>
            <div class="field">
              <label>Subject / Theme Class</label>
              <select class="select" name="subject">
                ${getSortedSubjects()
                  .map((s) => `<option value="${esc(s.id)}" ${item.call.subjectId === s.id ? 'selected' : ''}>x${esc(s.code)} — ${esc(s.label)}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="field">
              <label>Medium</label>
              <input class="input" name="medium" value="${esc(item.medium || '')}" placeholder="Watercolor, crayon…" />
            </div>
            <div class="field">
              <label>Paper / Format</label>
              <input class="input" name="paper" value="${esc(item.paper || '')}" />
            </div>
          </div>
          <div class="field">
            <label>Story / Quote</label>
            <textarea class="textarea" name="story">${esc(item.story || '')}</textarea>
          </div>
          <div class="field">
            <label>Tags (comma-separated)</label>
            <input class="input" name="tags" value="${esc((item.tags || []).join(', '))}" />
          </div>
          <div style="display:flex;gap:0.5rem;padding-top:0.4rem;">
            <button class="btn btn-primary" type="submit">Save &amp; Re-index</button>
            <button class="btn" type="button" data-lb-cancel-edit>Cancel</button>
          </div>
        </form>
      </div>
    `;
    return;
  }

  const meta = item.metadata || {};
  panel.innerHTML = `
    ${stageHtml}
    <div class="lightbox-side">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;">
        <span class="call-stamp"><span class="call-dot"></span>${esc(item.call.full)}</span>
        <div style="display:flex;align-items:center;gap:0.3rem;">
          ${
            isCurator
              ? `<button class="star-btn ${item.favorite ? 'is-starred' : ''}" type="button" data-toggle-star="${esc(item.id)}" aria-label="Toggle star">${item.favorite ? '★' : '☆'}</button>`
              : item.favorite
              ? `<span class="star-btn is-starred">★</span>`
              : ''
          }
          <button class="btn btn-ghost btn-sm" type="button" data-lb-close>Close ✕</button>
        </div>
      </div>

      <div>
        <h2 class="work-title" style="font-size:1.75rem;">${esc(item.title)}</h2>
        <p class="mono" style="margin:0.35rem 0 0;font-size:0.76rem;color:var(--ink-secondary);">
          ${esc(item.age.label)}${item.age.totalDays != null && item.age.totalDays >= 0 ? ` · Day ${item.age.totalDays.toLocaleString()}` : ''} · ${esc(formatLongDate(item.date))}
        </p>
      </div>

      ${item.story ? `<p class="work-story is-quote">${esc(item.story)}</p>` : ''}

      <div style="background:var(--surface);border:1px solid var(--rule);padding:0.85rem;">
        <div class="mono" style="font-size:0.65rem;letter-spacing:0.1em;color:var(--ink-muted);margin-bottom:0.45rem;">${esc(state.taxonomy.systemName.toUpperCase())} BREAKDOWN</div>
        <div class="mono" style="font-size:0.8rem;display:grid;grid-template-columns:repeat(2,1fr);gap:0.45rem 0.75rem;">
          <div><strong style="color:var(--accent);">${esc(item.call.ageDigit)}00s</strong> ${esc(item.call.ageClassTitle)}</div>
          <div><strong>x${esc(item.call.subjectCode)}</strong> ${esc(item.call.subjectLabel)}</div>
          <div><strong style="color:var(--ok);">.${esc(item.call.cutter)}</strong> ${esc(item.date?.slice(0, 7) || '—')}</div>
          <div><strong>-${esc(item.call.seq)}</strong> Shelf Accession</div>
        </div>
      </div>

      <dl class="meta-colophon" style="margin:0;">
        <div class="meta-row">
          <dt class="meta-label">Source</dt>
          <dd class="meta-value">${renderSourceBadge(meta)} <span style="font-size:0.76rem;color:var(--ink-secondary);">${esc(meta.dateSourceLabel || 'Manual')}</span></dd>
        </div>
        ${item.medium ? `<div class="meta-row"><dt class="meta-label">Medium</dt><dd class="meta-value">${esc(item.medium)}</dd></div>` : ''}
        ${item.paper ? `<div class="meta-row"><dt class="meta-label">Paper</dt><dd class="meta-value">${esc(item.paper)}</dd></div>` : ''}
        ${meta.camera ? `<div class="meta-row"><dt class="meta-label">Camera</dt><dd class="meta-value mono" style="font-size:0.75rem;">${esc(meta.camera)}</dd></div>` : ''}
        ${meta.lens ? `<div class="meta-row"><dt class="meta-label">Lens</dt><dd class="meta-value mono" style="font-size:0.74rem;color:var(--ink-secondary);">${esc(meta.lens)}</dd></div>` : ''}
        ${meta.exposure ? `<div class="meta-row"><dt class="meta-label">Exposure</dt><dd class="meta-value mono" style="font-size:0.74rem;">${esc(meta.exposure)}</dd></div>` : ''}
        ${
          meta.width && meta.height
            ? `<div class="meta-row"><dt class="meta-label">File</dt><dd class="meta-value mono" style="font-size:0.74rem;color:var(--ink-secondary);">${meta.width} × ${meta.height} px · ${esc(meta.fileSizeLabel || '')} ${esc(meta.container || '')}</dd></div>`
            : ''
        }
        <div class="meta-row">
          <dt class="meta-label">Pigments</dt>
          <dd class="meta-value">
            ${(item.palette || [])
              .map(
                (hex) =>
                  `<button type="button" data-copy-hex="${esc(hex)}" title="Copy ${esc(hex)}" style="display:inline-flex;align-items:center;gap:0.25rem;font-family:var(--font-mono);font-size:0.68rem;padding:0.12rem 0.32rem;border:1px solid var(--rule);"><span class="swatch" style="background:${esc(hex)}"></span>${esc(hex)}</button>`
              )
              .join('')}
          </dd>
        </div>
      </dl>

      ${
        item.tags?.length
          ? `<div style="display:flex;flex-wrap:wrap;gap:0.35rem;">${item.tags
              .map((t) => `<span class="source-badge">#${esc(t)}</span>`)
              .join('')}</div>`
          : ''
      }

      <div style="margin-top:auto;padding-top:0.8rem;border-top:1px solid var(--rule);display:flex;flex-wrap:wrap;gap:0.5rem;justify-content:space-between;align-items:center;">
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
          <button class="btn btn-sm" type="button" data-share-plate="${esc(item.id)}">Copy link</button>
          <button class="btn btn-sm" type="button" data-download-placard="${esc(item.id)}">Archival Label (.png)</button>
          ${isCurator ? `<button class="btn btn-sm" type="button" data-lb-start-edit>Edit</button>` : ''}
        </div>
        ${
          isCurator
            ? state.confirmDeleteId === item.id
              ? `<div style="display:flex;gap:0.4rem;align-items:center;">
                  <button class="btn btn-sm btn-danger" type="button" data-confirm-delete="${esc(item.id)}">Confirm delete</button>
                  <button class="btn btn-sm" type="button" data-cancel-delete>Cancel</button>
                </div>`
              : `<button class="btn btn-sm btn-ghost" style="color:var(--accent);" type="button" data-ask-delete="${esc(item.id)}">Delete</button>`
            : ''
        }
      </div>
    </div>
  `;
}

function downloadArchivalPlacard(item) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FAF8F4';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#161513';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  ctx.strokeStyle = 'rgba(22,21,19,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(76, 134);
  ctx.lineTo(canvas.width - 76, 134);
  ctx.moveTo(76, 540);
  ctx.lineTo(canvas.width - 76, 540);
  ctx.stroke();

  ctx.fillStyle = '#B33F26';
  ctx.font = '500 26px "IBM Plex Mono", monospace';
  ctx.fillText(item.call.full, 76, 102);

  ctx.fillStyle = '#6E6A62';
  ctx.textAlign = 'right';
  ctx.font = '400 22px "IBM Plex Mono", monospace';
  ctx.fillText(`${state.profile.childName.toUpperCase()} ARCHIVE`, canvas.width - 76, 102);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#161513';
  ctx.font = '400 58px Georgia, serif';
  ctx.fillText(item.title.slice(0, 34), 76, 224);

  ctx.fillStyle = '#58544C';
  ctx.font = '400 28px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(`${formatLongDate(item.date)}   ·   Age ${item.age.label}`, 76, 280);
  ctx.fillText(`${item.call.ageClassLabel} ${item.call.ageClassTitle}  /  ${item.call.subjectLabel}`, 76, 326);
  const matLine = [item.medium, item.paper].filter(Boolean).join(' · ');
  if (matLine) {
    ctx.fillStyle = '#847F75';
    ctx.font = '400 23px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(matLine, 76, 372);
  }

  if (item.story) {
    ctx.fillStyle = '#33302B';
    ctx.font = 'italic 26px Georgia, serif';
    let line = '';
    let y = 440;
    for (const w of item.story.split(/\s+/)) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 1040 && line) {
        ctx.fillText(line, 76, y);
        line = w;
        y += 36;
        if (y > 515) break;
      } else line = test;
    }
    if (line && y <= 515) ctx.fillText(line, 76, y);
  }

  (item.palette || []).slice(0, 5).forEach((hex, i) => {
    ctx.fillStyle = hex;
    ctx.fillRect(76 + i * 38, 574, 26, 26);
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.strokeRect(76 + i * 38, 574, 26, 26);
  });

  ctx.fillStyle = '#847F75';
  ctx.textAlign = 'right';
  ctx.font = '400 20px "IBM Plex Mono", monospace';
  ctx.fillText(`ACCESSIONED ${item.date}  ·  ${item.metadata?.dateSource || 'ARCHIVAL'}`, canvas.width - 76, 595);

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `${item.call.codePrefix}-${item.call.code}-${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  a.click();
  showToast(`Downloaded archival label for ${item.call.full}.`);
}

// ============================================================================
// Settings & Live Archival Taxonomy Editor (Curator Only)
// ============================================================================

function switchSettingsTab(tab) {
  state.settingsTab = tab;
  document.getElementById('settings-tab-profile').classList.toggle('is-active', tab === 'profile');
  document.getElementById('settings-tab-taxonomy').classList.toggle('is-active', tab === 'taxonomy');
  document.getElementById('settings-panel-profile').hidden = tab !== 'profile';
  document.getElementById('settings-panel-taxonomy').hidden = tab !== 'taxonomy';
  if (tab === 'taxonomy') renderTaxonomyEditor();
}

function openSettingsDrawer(tab = 'profile') {
  if (!state.auth.isCurator) return openAuthModal();

  const banner = document.getElementById('backend-status-banner');
  banner.innerHTML = isCloudConfigured
    ? `<strong>Connected to Supabase Cloud</strong> · Signed in as <span class="mono">${esc(state.auth.user?.email || 'Curator')}</span>. All edits &amp; uploads publish live.`
    : `<strong>Local Demo Mode</strong> · Changes save to this browser only. Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (see <code>README.md</code>) to publish live.`;

  document.getElementById('setting-child-name').value = state.profile.childName;
  document.getElementById('setting-birthdate').value = state.profile.birthdate;
  document.getElementById('setting-subtitle').value = state.profile.subtitle;

  const sampleSection = document.getElementById('sample-controls-section');
  sampleSection.hidden = isCloudConfigured;
  if (!isCloudConfigured) {
    const sampleCount = state.artworks.filter((x) => x.isSample).length;
    document.getElementById('sample-count-note').textContent =
      sampleCount > 0
        ? `${sampleCount} preloaded sample works alongside ${state.artworks.length - sampleCount} uploaded works.`
        : 'Sample works removed. You can restore them anytime without touching your uploaded works.';
    document.getElementById('clear-samples-btn').disabled = sampleCount === 0;
  }

  switchSettingsTab(tab);

  const el = document.getElementById('settings-overlay');
  el.classList.add('is-open');
  el.setAttribute('aria-hidden', 'false');
}

function closeSettingsDrawer() {
  const el = document.getElementById('settings-overlay');
  el.classList.remove('is-open');
  el.setAttribute('aria-hidden', 'true');
}

function renderTaxonomyEditor() {
  const mount = document.getElementById('taxonomy-editor-mount');
  mount.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:1.4rem;">
      <form id="taxonomy-identity-form" style="display:grid;grid-template-columns:1fr 7.5rem;gap:0.75rem;align-items:end;">
        <div class="field">
          <label for="tax-system-name">System Name</label>
          <input id="tax-system-name" class="input" type="text" maxlength="40" value="${esc(state.taxonomy.systemName)}" />
        </div>
        <div class="field">
          <label for="tax-code-prefix">Code Prefix</label>
          <input id="tax-code-prefix" class="input mono" type="text" maxlength="8" value="${esc(state.taxonomy.codePrefix)}" style="text-transform:uppercase;" />
        </div>
        <div style="grid-column:1/-1;">
          <button class="btn btn-sm btn-primary" type="submit">Save Naming</button>
        </div>
      </form>

      <div style="border-top:1px solid var(--rule);padding-top:1.15rem;display:flex;flex-direction:column;gap:0.75rem;">
        <div>
          <p class="masthead-kicker" style="margin:0 0 0.25rem;">SUBJECT / THEME DIVISIONS (00–99)</p>
          <p style="margin:0;font-size:0.82rem;color:var(--ink-secondary);">Rename any class inline or add custom two-digit subdivisions (e.g. <span class="mono">15</span> for Dinosaurs).</p>
        </div>

        <div style="display:flex;flex-direction:column;gap:0.5rem;">
          ${getSortedSubjects()
            .map(
              (s) => `
              <div class="tax-edit-row">
                <span class="tax-code-chip">x${esc(s.code)}</span>
                <input class="input" type="text" data-rename-subject="${esc(s.id)}" value="${esc(s.label)}" aria-label="Rename subject x${esc(s.code)}" />
                ${
                  s.id === 'general'
                    ? `<span class="mono" style="font-size:0.68rem;color:var(--ink-muted);padding:0 0.4rem;">Base</span>`
                    : `<button type="button" class="btn btn-ghost btn-sm" style="color:var(--accent);" data-delete-subject="${esc(s.id)}" title="Remove class">✕</button>`
                }
              </div>
            `
            )
            .join('')}
        </div>

        <form id="add-subject-form" style="display:grid;grid-template-columns:4.5rem minmax(0,1fr) auto;gap:0.55rem;align-items:end;padding-top:0.5rem;border-top:1px solid var(--rule);">
          <div class="field">
            <label for="new-subj-code">Code</label>
            <input id="new-subj-code" class="input mono" type="text" inputmode="numeric" pattern="[0-9]{1,2}" maxlength="2" placeholder="15" required />
          </div>
          <div class="field">
            <label for="new-subj-label">New Subject / Theme Name</label>
            <input id="new-subj-label" class="input" type="text" maxlength="40" placeholder="e.g. Dinosaurs, Trains, Maps" required />
          </div>
          <button class="btn btn-sm btn-primary" type="submit" style="height:36px;">+ Add</button>
        </form>
      </div>

      <div style="border-top:1px solid var(--rule);padding-top:1.15rem;display:flex;flex-direction:column;gap:0.65rem;">
        <p class="masthead-kicker" style="margin:0;">AGE VOLUME TITLES (000s–900s)</p>
        <div style="display:flex;flex-direction:column;gap:0.45rem;">
          ${state.taxonomy.ageClasses
            .map(
              (c, idx) => `
              <div class="tax-edit-row" style="grid-template-columns:4.2rem minmax(0,1fr);">
                <span class="tax-code-chip">${esc(c.label)}</span>
                <input class="input" type="text" data-rename-age="${idx}" value="${esc(c.title)}" aria-label="Rename ${esc(c.label)}" />
              </div>
            `
            )
            .join('')}
        </div>
      </div>

      <div style="border-top:1px solid var(--rule);padding-top:1rem;display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;">
        <button id="reset-taxonomy-btn" class="btn btn-sm btn-danger" type="button">Reset Default Taxonomy</button>
        <span class="mono" style="font-size:0.7rem;color:var(--ink-muted);">All edits save &amp; re-index live.</span>
      </div>
    </div>
  `;
}

function exportArchiveJSON() {
  const payload = {
    schema: 'childhood-art-archive-v2',
    exportedAt: new Date().toISOString(),
    profile: state.profile,
    taxonomy: state.taxonomy,
    artworks: state.artworks,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${state.profile.childName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-artwork-archive-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Exported complete JSON archive.');
}

async function importArchiveJSON(file) {
  try {
    const parsed = JSON.parse(await file.text());
    if (!Array.isArray(parsed.artworks)) throw new Error('Invalid format');
    if (parsed.profile?.childName) state.profile = { ...DEFAULT_PROFILE, ...parsed.profile };
    if (parsed.taxonomy) state.taxonomy = normalizeTaxonomy(parsed.taxonomy);
    await saveSettingsAndTaxonomy(state.profile, state.taxonomy);

    const existingIds = new Set(state.artworks.map((a) => a.id));
    let added = 0;
    for (const art of parsed.artworks) {
      if (!art || existingIds.has(art.id)) continue;
      if (isCloudConfigured) {
        const created = await createArtworkRecord({ subject: 'general', ...art }, state.artworks);
        state.artworks.unshift(created);
      } else {
        state.artworks.push({ subject: 'general', ...art });
      }
      added += 1;
    }
    if (!isCloudConfigured) await saveLocalArtworksList(state.artworks);
    renderApp();
    openSettingsDrawer('profile');
    showToast(`Imported ${added} ${added === 1 ? 'artwork' : 'artworks'} from JSON archive.`);
  } catch (err) {
    showToast(`Import failed: ${err?.message || 'Invalid archive JSON file.'}`);
  }
}

// ============================================================================
// Events & Initialization
// ============================================================================

async function refreshAuthAndUI() {
  state.auth = await getAuthSession();
  if (state.auth.notAllowlisted) {
    showToast('Signed in, but your email is not in archive_curators yet.');
  }
  renderApp();
  if (state.lightboxId) renderLightbox();
}

async function loadData() {
  state.loading = true;
  state.loadError = null;
  renderApp();
  try {
    const data = await loadArchive();
    state.profile = data.profile;
    state.taxonomy = data.taxonomy;
    state.artworks = data.artworks;
    state.loading = false;
    renderApp();

    // Support direct share links like ?plate=<id>
    const plateParam = new URLSearchParams(window.location.search).get('plate');
    if (plateParam) {
      const match = state.artworks.find((a) => a.id === plateParam);
      if (match) openLightbox(match.id, false);
    }
  } catch (err) {
    state.loading = false;
    state.loadError = err?.message || 'Could not load archive data.';
    renderApp();
  }
}

function bindEvents() {
  document.getElementById('brand-home-btn').addEventListener('click', () => {
    state.view = 'exhibition';
    window.scrollTo({ top: 0, behavior: 'instant' });
    renderApp();
  });

  document.querySelectorAll('.nav-link').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.view = btn.dataset.view;
      window.scrollTo({ top: 0, behavior: 'instant' });
      renderApp();
    });
  });

  document.getElementById('share-archive-btn').addEventListener('click', () => {
    copyText(plateShareUrl(null), `Copied link to ${state.profile.childName}’s Archive.`);
  });

  const savedTheme = localStorage.getItem('archive_theme');
  if (savedTheme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
  document.getElementById('theme-toggle-btn').addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('archive_theme', 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('archive_theme', 'dark');
    }
  });

  // Curator auth entry & sign-out
  const handleSignOut = async () => {
    await signOutCurator();
    closeDepositDrawer();
    closeSettingsDrawer();
    state.lightboxEditing = false;
    await refreshAuthAndUI();
    showToast('Signed out of Curator Mode.');
  };
  document.getElementById('sign-out-btn').addEventListener('click', handleSignOut);
  document.getElementById('footer-curator-btn').addEventListener('click', () => {
    if (state.auth.isCurator) handleSignOut();
    else openAuthModal();
  });

  document.getElementById('close-auth-btn').addEventListener('click', closeAuthModal);
  document.getElementById('auth-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'auth-overlay') closeAuthModal();
  });

  const authBody = document.getElementById('auth-modal-body');
  authBody.addEventListener('click', async (e) => {
    const tab = e.target.closest('[data-auth-tab]');
    if (tab) {
      state.authTab = tab.dataset.authTab;
      state.authMessage = null;
      renderAuthModal();
      return;
    }
    if (e.target.closest('#enter-local-curator-btn')) {
      await signInWithPassword('', '');
      closeAuthModal();
      await refreshAuthAndUI();
      showToast('Entered Local Curator Mode.');
      return;
    }
    if (e.target.closest('#auth-signout-noncurator')) {
      await handleSignOut();
      closeAuthModal();
    }
  });

  authBody.addEventListener('submit', async (e) => {
    if (e.target.id !== 'curator-auth-form') return;
    e.preventDefault();
    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password')?.value || '';
    state.authBusy = true;
    state.authMessage = null;
    renderAuthModal();

    try {
      if (state.authTab === 'magic') {
        const { error } = await sendMagicLink(email);
        if (error) throw error;
        state.authMessage = { error: false, text: `Magic sign-in link sent to ${email}. Check your inbox and tap the link.` };
      } else {
        const { error } = await signInWithPassword(email, password);
        if (error) throw error;
        closeAuthModal();
        await refreshAuthAndUI();
        showToast('Signed in to Curator Mode.');
        return;
      }
    } catch (err) {
      state.authMessage = { error: true, text: err?.message || 'Sign-in failed. Check your credentials.' };
    } finally {
      state.authBusy = false;
      renderAuthModal();
    }
  });

  // Filters
  document.getElementById('age-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-age]');
    if (btn) { state.filterAge = btn.dataset.age; renderApp(); }
  });
  document.getElementById('subject-filter').addEventListener('change', (e) => { state.filterSubject = e.target.value; renderApp(); });
  document.getElementById('sort-select').addEventListener('change', (e) => { state.sortBy = e.target.value; renderApp(); });
  document.getElementById('search-input').addEventListener('input', (e) => { state.search = e.target.value; renderApp(); });
  document.getElementById('mobile-filter-toggle').addEventListener('click', (e) => {
    const open = document.getElementById('filter-controls').classList.toggle('is-open');
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });

  const appView = document.getElementById('app-view');
  appView.addEventListener('click', async (e) => {
    if (e.target.closest('#retry-load-btn')) return loadData();
    if (e.target.closest('#empty-curator-btn')) return openAuthModal();

    const shareBtn = e.target.closest('[data-share-plate]');
    if (shareBtn) {
      e.stopPropagation();
      const item = getIndexedArtworks().find((x) => x.id === shareBtn.dataset.sharePlate);
      if (item) copyText(plateShareUrl(item), `Copied direct link to ${item.call.full}.`);
      return;
    }

    const starBtn = e.target.closest('[data-toggle-star]');
    if (starBtn && state.auth.isCurator) {
      e.stopPropagation();
      const target = state.artworks.find((x) => x.id === starBtn.dataset.toggleStar);
      if (target) {
        try {
          const updated = await updateArtworkRecord(target.id, { favorite: !target.favorite }, state.artworks);
          state.artworks = state.artworks.map((a) => (a.id === target.id ? updated : a));
          renderApp();
        } catch (err) {
          showToast(err?.message || 'Could not update star.');
        }
      }
      return;
    }

    const editBtn = e.target.closest('[data-open-edit]');
    if (editBtn) return openLightbox(editBtn.dataset.openEdit, true);

    const lbTrigger = e.target.closest('[data-open-lightbox]');
    if (lbTrigger) return openLightbox(lbTrigger.dataset.openLightbox, false);

    const shelfGroupBtn = e.target.closest('[data-shelf-group]');
    if (shelfGroupBtn) { state.shelvesGroupBy = shelfGroupBtn.dataset.shelfGroup; renderApp(); return; }

    if (e.target.closest('#open-taxonomy-editor-btn') || e.target.closest('[data-open-tax-tab]')) {
      return openSettingsDrawer('taxonomy');
    }

    const jumpAge = e.target.closest('[data-jump-age]');
    if (jumpAge && !jumpAge.disabled) {
      state.filterAge = jumpAge.dataset.jumpAge;
      state.filterSubject = 'all';
      state.view = 'exhibition';
      window.scrollTo({ top: 0, behavior: 'instant' });
      renderApp();
      return;
    }

    const jumpSubj = e.target.closest('[data-jump-subject]');
    if (jumpSubj && !jumpSubj.disabled) {
      state.filterSubject = jumpSubj.dataset.jumpSubject;
      state.filterAge = 'all';
      state.view = 'exhibition';
      window.scrollTo({ top: 0, behavior: 'instant' });
      renderApp();
      return;
    }

    if (e.target.closest('#reset-filters-btn')) {
      state.filterAge = 'all';
      state.filterSubject = 'all';
      state.search = '';
      document.getElementById('search-input').value = '';
      renderApp();
      return;
    }

    if (e.target.closest('#empty-deposit-btn')) openDepositDrawer();
  });

  appView.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const lb = e.target.closest('[data-open-lightbox]');
      if (lb && lb.tagName !== 'BUTTON') {
        e.preventDefault();
        openLightbox(lb.dataset.openLightbox, false);
      }
    }
  });

  // Hover floating plate preview in INDEX view
  const previewCard = document.getElementById('floating-preview');
  const previewImg = document.getElementById('floating-preview-img');
  const previewCall = document.getElementById('floating-preview-call');
  const previewAge = document.getElementById('floating-preview-age');

  appView.addEventListener('mouseover', (e) => {
    const row = e.target.closest('[data-preview-id]');
    if (!row) return;
    const item = getIndexedArtworks().find((x) => x.id === row.dataset.previewId);
    if (!item) return;
    previewImg.src = item.thumbSrc || item.imageSrc;
    previewCall.textContent = item.call.full;
    previewAge.textContent = item.age.short;
    previewCard.classList.add('is-visible');
  });

  appView.addEventListener('mouseout', (e) => {
    const row = e.target.closest('[data-preview-id]');
    if (row && !row.contains(e.relatedTarget)) previewCard.classList.remove('is-visible');
  });

  // Deposit drawer
  document.getElementById('open-deposit-btn').addEventListener('click', openDepositDrawer);
  document.getElementById('masthead-upload-btn').addEventListener('click', openDepositDrawer);
  document.getElementById('close-deposit-btn').addEventListener('click', closeDepositDrawer);
  document.getElementById('deposit-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'deposit-overlay') closeDepositDrawer();
  });

  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  dropzone.addEventListener('click', (e) => { if (!e.target.closest('#run-exif-sample-btn')) fileInput.click(); });
  dropzone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); } });
  fileInput.addEventListener('change', (e) => { handleIncomingFiles(e.target.files); e.target.value = ''; });
  dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('is-dragover'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
  dropzone.addEventListener('drop', (e) => { e.preventDefault(); dropzone.classList.remove('is-dragover'); handleIncomingFiles(e.dataTransfer.files); });

  document.getElementById('run-exif-sample-btn').addEventListener('click', (e) => { e.stopPropagation(); runSampleExifTest(); });
  document.getElementById('clear-queue-btn').addEventListener('click', () => { state.intakeQueue = []; renderIntakeQueue(); });
  document.getElementById('commit-intake-btn').addEventListener('click', commitIntakeQueue);

  const intakeQueueEl = document.getElementById('intake-queue');
  intakeQueueEl.addEventListener('input', (e) => {
    const field = e.target.dataset.qField, qid = e.target.dataset.qid;
    if (!field || !qid) return;
    const item = state.intakeQueue.find((x) => x.queueId === qid);
    if (!item) return;
    item[field] = e.target.value;
    if (field === 'date') {
      item.metadata.dateSource = 'MANUAL';
      item.metadata.dateSourceLabel = 'Manually adjusted';
      item.metadata.dateConfidence = 'high';
      renderIntakeQueue();
    }
  });
  intakeQueueEl.addEventListener('change', (e) => {
    const field = e.target.dataset.qField, qid = e.target.dataset.qid;
    if (!field || !qid) return;
    const item = state.intakeQueue.find((x) => x.queueId === qid);
    if (!item) return;
    item[field] = e.target.value;
    if (field === 'subject' || field === 'date') renderIntakeQueue();
  });
  intakeQueueEl.addEventListener('click', (e) => {
    const rem = e.target.closest('[data-remove-queue]');
    if (rem) { state.intakeQueue = state.intakeQueue.filter((x) => x.queueId !== rem.dataset.removeQueue); renderIntakeQueue(); return; }
    const rawBtn = e.target.closest('[data-toggle-raw]');
    if (rawBtn) { const it = state.intakeQueue.find((x) => x.queueId === rawBtn.dataset.toggleRaw); if (it) { it.showRaw = !it.showRaw; renderIntakeQueue(); } return; }
    const pick = e.target.closest('[data-pick-date]');
    if (pick) {
      const it = state.intakeQueue.find((x) => x.queueId === pick.dataset.pickDate);
      if (it) {
        it.date = pick.dataset.dateVal;
        it.metadata.dateSource = pick.dataset.dateSrc;
        it.metadata.dateSourceLabel = pick.dataset.dateLabel;
        it.metadata.dateConfidence = pick.dataset.dateConf;
        renderIntakeQueue();
      }
    }
  });

  // Global drag-and-drop (Curator mode only)
  let dragDepth = 0;
  const curtain = document.getElementById('global-drop-curtain');
  window.addEventListener('dragenter', (e) => {
    if (!state.auth.isCurator || !e.dataTransfer?.types?.includes('Files')) return;
    dragDepth += 1;
    curtain.classList.add('is-visible');
  });
  window.addEventListener('dragover', (e) => {
    if (state.auth.isCurator && e.dataTransfer?.types?.includes('Files')) e.preventDefault();
  });
  window.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) curtain.classList.remove('is-visible');
  });
  window.addEventListener('drop', (e) => {
    if (!state.auth.isCurator || !e.dataTransfer?.files?.length) return;
    e.preventDefault();
    dragDepth = 0;
    curtain.classList.remove('is-visible');
    if (!e.target.closest('#dropzone')) handleIncomingFiles(e.dataTransfer.files);
  });

  // Settings & Taxonomy Editor
  document.getElementById('open-settings-btn').addEventListener('click', () => openSettingsDrawer('profile'));
  document.getElementById('close-settings-btn').addEventListener('click', closeSettingsDrawer);
  document.getElementById('settings-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'settings-overlay') closeSettingsDrawer();
  });
  document.querySelectorAll('[data-settings-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchSettingsTab(btn.dataset.settingsTab));
  });

  document.getElementById('settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    state.profile.childName = document.getElementById('setting-child-name').value.trim() || 'Archive';
    state.profile.birthdate = document.getElementById('setting-birthdate').value;
    state.profile.subtitle = document.getElementById('setting-subtitle').value.trim();
    try {
      await saveSettingsAndTaxonomy(state.profile, state.taxonomy);
      renderApp();
      closeSettingsDrawer();
      showToast(`Saved — re-indexed ${state.artworks.length} call numbers.`);
    } catch (err) {
      showToast(err?.message || 'Could not save settings.');
    }
  });

  const taxMount = document.getElementById('taxonomy-editor-mount');
  taxMount.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      if (e.target.id === 'taxonomy-identity-form') {
        state.taxonomy.systemName = document.getElementById('tax-system-name').value.trim() || 'Archival Taxonomy';
        state.taxonomy.codePrefix = (document.getElementById('tax-code-prefix').value.trim() || 'ARC').toUpperCase().slice(0, 8);
        await saveSettingsAndTaxonomy(state.profile, state.taxonomy);
        renderApp();
        renderTaxonomyEditor();
        showToast(`Updated taxonomy to ${state.taxonomy.systemName} (${state.taxonomy.codePrefix}).`);
        return;
      }
      if (e.target.id === 'add-subject-form') {
        const num = parseInt(document.getElementById('new-subj-code').value.trim(), 10);
        const label = document.getElementById('new-subj-label').value.trim();
        if (Number.isNaN(num) || num < 0 || num > 99 || !label) return;
        const code = String(num).padStart(2, '0');
        if (state.taxonomy.subjects.some((s) => s.code === code)) {
          return showToast(`Code x${code} already exists — pick an unused two-digit code.`);
        }
        const id = `${label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'class'}-${code}`;
        state.taxonomy.subjects.push({ code, id, label });
        await saveSettingsAndTaxonomy(state.profile, state.taxonomy);
        renderApp();
        renderTaxonomyEditor();
        showToast(`Added subject class x${code} ${label}.`);
      }
    } catch (err) {
      showToast(err?.message || 'Could not save taxonomy changes.');
    }
  });

  taxMount.addEventListener('change', async (e) => {
    try {
      const subjId = e.target.dataset.renameSubject;
      if (subjId) {
        const target = state.taxonomy.subjects.find((s) => s.id === subjId);
        if (target && e.target.value.trim()) {
          target.label = e.target.value.trim();
          await saveSettingsAndTaxonomy(state.profile, state.taxonomy);
          renderApp();
          showToast(`Renamed x${target.code} to ${target.label}.`);
        }
        return;
      }
      const ageIdx = e.target.dataset.renameAge;
      if (ageIdx !== undefined) {
        const idx = Number(ageIdx);
        if (state.taxonomy.ageClasses[idx] && e.target.value.trim()) {
          state.taxonomy.ageClasses[idx].title = e.target.value.trim();
          await saveSettingsAndTaxonomy(state.profile, state.taxonomy);
          renderApp();
          showToast(`Updated ${state.taxonomy.ageClasses[idx].label} title.`);
        }
      }
    } catch (err) {
      showToast(err?.message || 'Could not update taxonomy.');
    }
  });

  taxMount.addEventListener('click', async (e) => {
    try {
      const del = e.target.closest('[data-delete-subject]');
      if (del) {
        const id = del.dataset.deleteSubject;
        state.taxonomy.subjects = state.taxonomy.subjects.filter((s) => s.id !== id);
        await reassignSubjectInStore(id, state.artworks);
        for (const art of state.artworks) if (art.subject === id) art.subject = 'general';
        if (state.filterSubject === id) state.filterSubject = 'all';
        await saveSettingsAndTaxonomy(state.profile, state.taxonomy);
        renderApp();
        renderTaxonomyEditor();
        showToast('Removed class — any works there moved to General (x00).');
        return;
      }
      if (e.target.closest('#reset-taxonomy-btn')) {
        state.taxonomy = normalizeTaxonomy(DEFAULT_TAXONOMY);
        await saveSettingsAndTaxonomy(state.profile, state.taxonomy);
        renderApp();
        renderTaxonomyEditor();
        showToast('Restored default Archival Taxonomy.');
      }
    } catch (err) {
      showToast(err?.message || 'Could not update taxonomy.');
    }
  });

  document.getElementById('export-json-btn').addEventListener('click', exportArchiveJSON);
  document.getElementById('import-json-input').addEventListener('change', (e) => {
    if (e.target.files?.[0]) importArchiveJSON(e.target.files[0]);
    e.target.value = '';
  });

  document.getElementById('clear-samples-btn').addEventListener('click', async () => {
    state.artworks = state.artworks.filter((x) => !x.isSample);
    await saveLocalArtworksList(state.artworks);
    renderApp();
    openSettingsDrawer('profile');
    showToast('Removed sample artworks.');
  });

  document.getElementById('restore-samples-btn').addEventListener('click', async () => {
    const existing = new Set(state.artworks.map((x) => x.id));
    for (const s of SAMPLE_ARTWORKS) if (!existing.has(s.id)) state.artworks.push({ ...s });
    await saveLocalArtworksList(state.artworks);
    renderApp();
    openSettingsDrawer('profile');
    showToast('Restored sample artworks.');
  });

  // Lightbox events
  const lbOverlay = document.getElementById('lightbox-overlay');
  lbOverlay.addEventListener('click', async (e) => {
    if (e.target === lbOverlay || e.target.closest('[data-lb-close]')) return closeLightbox();
    const navBtn = e.target.closest('[data-lb-nav]');
    if (navBtn) return navigateLightbox(Number(navBtn.dataset.lbNav));

    const shareBtn = e.target.closest('[data-share-plate]');
    if (shareBtn) {
      const item = getIndexedArtworks().find((x) => x.id === shareBtn.dataset.sharePlate);
      if (item) copyText(plateShareUrl(item), `Copied direct link to ${item.call.full}.`);
      return;
    }

    const starBtn = e.target.closest('[data-toggle-star]');
    if (starBtn && state.auth.isCurator) {
      const target = state.artworks.find((x) => x.id === starBtn.dataset.toggleStar);
      if (target) {
        try {
          const updated = await updateArtworkRecord(target.id, { favorite: !target.favorite }, state.artworks);
          state.artworks = state.artworks.map((a) => (a.id === target.id ? updated : a));
          renderApp();
          renderLightbox();
        } catch (err) {
          showToast(err?.message || 'Could not update star.');
        }
      }
      return;
    }

    if (e.target.closest('[data-lb-start-edit]') && state.auth.isCurator) {
      state.lightboxEditing = true;
      renderLightbox();
      return;
    }
    if (e.target.closest('[data-lb-cancel-edit]')) {
      state.lightboxEditing = false;
      renderLightbox();
      return;
    }

    const placard = e.target.closest('[data-download-placard]');
    if (placard) {
      const item = getIndexedArtworks().find((x) => x.id === placard.dataset.downloadPlacard);
      if (item) downloadArchivalPlacard(item);
      return;
    }

    const copyHex = e.target.closest('[data-copy-hex]');
    if (copyHex) return copyText(copyHex.dataset.copyHex, `Copied pigment ${copyHex.dataset.copyHex}`);

    const askDel = e.target.closest('[data-ask-delete]');
    if (askDel && state.auth.isCurator) { state.confirmDeleteId = askDel.dataset.askDelete; renderLightbox(); return; }
    if (e.target.closest('[data-cancel-delete]')) { state.confirmDeleteId = null; renderLightbox(); return; }

    const confirmDel = e.target.closest('[data-confirm-delete]');
    if (confirmDel && state.auth.isCurator) {
      const item = state.artworks.find((x) => x.id === confirmDel.dataset.confirmDelete);
      if (!item) return;
      try {
        await deleteArtworkRecord(item, state.artworks);
        state.artworks = state.artworks.filter((x) => x.id !== item.id);
        closeLightbox();
        renderApp();
        showToast('Artwork deleted from archive.');
      } catch (err) {
        showToast(err?.message || 'Could not delete artwork.');
      }
    }
  });

  lbOverlay.addEventListener('submit', async (e) => {
    if (e.target.id !== 'lb-edit-form' || !state.auth.isCurator) return;
    e.preventDefault();
    const target = state.artworks.find((x) => x.id === state.lightboxId);
    if (!target) return;
    const fd = new FormData(e.target);
    const newDate = String(fd.get('date') || '').trim();
    const patch = {
      title: String(fd.get('title') || '').trim() || target.title,
      date: newDate || target.date,
      subject: String(fd.get('subject') || target.subject),
      medium: String(fd.get('medium') || '').trim(),
      paper: String(fd.get('paper') || '').trim(),
      story: String(fd.get('story') || '').trim(),
      tags: String(fd.get('tags') || '').split(',').map((t) => t.trim()).filter(Boolean),
    };
    if (newDate && newDate !== target.date) {
      patch.metadata = {
        ...(target.metadata || {}),
        dateSource: 'MANUAL',
        dateSourceLabel: 'Edited in catalog',
        dateConfidence: 'high',
      };
    }
    try {
      const updated = await updateArtworkRecord(target.id, patch, state.artworks);
      state.artworks = state.artworks.map((a) => (a.id === target.id ? updated : a));
      state.lightboxEditing = false;
      renderApp();
      renderLightbox();
      showToast('Catalog card saved & call number refreshed.');
    } catch (err) {
      showToast(err?.message || 'Could not save changes.');
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state.lightboxId) closeLightbox();
      else { closeDepositDrawer(); closeSettingsDrawer(); closeAuthModal(); }
    } else if (state.lightboxId && !state.lightboxEditing) {
      if (e.key === 'ArrowLeft') navigateLightbox(-1);
      else if (e.key === 'ArrowRight') navigateLightbox(1);
    } else if (e.shiftKey && e.key === 'C' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      if (!state.auth.isCurator) openAuthModal();
    }
  });
}

async function init() {
  bindEvents();
  onAuthChange(() => refreshAuthAndUI());
  state.auth = await getAuthSession();
  await loadData();

  if (new URLSearchParams(window.location.search).get('curator') === '1' && !state.auth.isCurator) {
    openAuthModal();
  }
}

init();
