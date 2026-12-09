import './styles.css';
import {
  DEFAULT_DRIVE_FOLDER_ID,
  DEFAULT_TAXONOMY,
  MEDIUM_OPTIONS,
  assignCallNumbers,
  extractDriveFolderId,
  extractPigmentPalette,
  formatFileSize,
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
  fetchDriveFileBytes,
  getArtworkFrames,
  getArtworkModel3D,
  getArtworkOriginalImageUrl,
  getAuthSession,
  hasSavedOriginalPhoto,
  isCloudConfigured,
  listGoogleDriveFolder,
  loadArchive,
  onAuthChange,
  persistGenerated3DModel,
  poll3DModelGeneration,
  reassignSubjectInStore,
  removeArtworkAngleFiles,
  replaceArtworkPrimaryImage,
  requestStudioCutoutBlob,
  resolveAuthFromSession,
  restoreArtworkOriginalImage,
  saveLocalArtworksList,
  saveSettingsAndTaxonomy,
  sendMagicLink,
  signInWithPassword,
  signOutCurator,
  start3DModelGeneration,
  updateArtworkRecord,
  uploadArtworkAngle,
  uploadArtworkModel3D,
} from './storage.js';
import {
  STUDIO_BACKDROPS,
  STUDIO_BACKDROP_MODES,
  STUDIO_CUTOUT_SENSITIVITY,
  STUDIO_FRAMES,
  STUDIO_PAPER_FLATNESS,
  STUDIO_PRESETS,
  compositeArtworkOnBackdrop,
  cropRectsEqual,
  getCutoutSensitivityConfig,
  getPaperFlatnessConfig,
  getStudioBackdropConfig,
  getStudioFrameConfig,
  getStudioImageStyle,
  hasCustomStudioSettings,
  normalizeCropRect,
  normalizeStudioSettings,
  prepareImageForBackdropApi,
  renderCroppedImagePreview,
  runStudioPolishOnImage,
} from './studio.js';

const BACKDROP_PREFS_STORAGE_KEY = 'dov_studio_backdrop_prefs_v1';

function loadBackdropPrefs() {
  const fallback = {
    autoApply: true,
    backdrop: 'gallery',
    mode: 'ai-cutout',
    paperFlatness: 'natural',
    cutoutSensitivity: 'high',
    frame: 'none',
  };
  try {
    const raw = JSON.parse(localStorage.getItem(BACKDROP_PREFS_STORAGE_KEY) || 'null');
    if (!raw || typeof raw !== 'object') return fallback;
    return {
      autoApply: typeof raw.autoApply === 'boolean' ? raw.autoApply : true,
      backdrop: STUDIO_BACKDROPS.some((b) => b.id === raw.backdrop) ? raw.backdrop : 'gallery',
      mode: raw.mode === 'museum-mat' ? 'museum-mat' : 'ai-cutout',
      paperFlatness: STUDIO_PAPER_FLATNESS.some((f) => f.id === raw.paperFlatness) ? raw.paperFlatness : 'natural',
      cutoutSensitivity: STUDIO_CUTOUT_SENSITIVITY.some((s) => s.id === raw.cutoutSensitivity)
        ? raw.cutoutSensitivity
        : 'high',
      frame: STUDIO_FRAMES.some((f) => f.id === raw.frame) ? raw.frame : 'none',
    };
  } catch {
    return fallback;
  }
}

function saveBackdropPrefs(prefs) {
  try {
    localStorage.setItem(BACKDROP_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

const GEN3D_QUALITY_PRESETS = [
  {
    id: 'rodin-pro',
    label: 'Rodin 2.5 Pro',
    badge: 'Recommended',
    spec: '150K · Multi-View PBR · ~$0.40',
    maxAngles: 5,
    hint: 'Hyper3D Rodin 2.5 High uses up to 5 angles for crisp 150K-triangle geometry + glossy PBR ceramic reflections (~1–2 min).',
  },
  {
    id: 'rodin-ultra',
    label: 'Rodin 2.5 Ultra',
    badge: 'Max Mesh',
    spec: '500K + Micro-Detail · ~$0.80',
    maxAngles: 5,
    hint: 'Hyper3D Rodin 2.5 Extreme-High with micro-detail captures 500K triangles, clay textures, holes & fine edges (~2–3 min).',
  },
  {
    id: 'meshy-ultra',
    label: 'Meshy 7.5 Multi',
    badge: '4K PBR',
    spec: '250K · 4K PBR · ~$1.40',
    maxAngles: 4,
    hint: 'Meshy 7.5 Ultra uses up to 4 angles with 4K PBR textures and zero AI restyling to preserve exact sculpture colors (~2 min).',
  },
  {
    id: 'trellis-2',
    label: 'Trellis 2 HD',
    badge: 'Hero Photo',
    spec: '300K · 1536p · ~$0.35',
    maxAngles: 1,
    hint: 'Microsoft Trellis 2 reconstructs 300K faces + 4K PBR at 1536p resolution from your primary cover photo (~1 min).',
  },
];

function getGen3dPreset(id) {
  return GEN3D_QUALITY_PRESETS.find((p) => p.id === id) || GEN3D_QUALITY_PRESETS[0];
}

function formatModel3DEngineLabel(model3d) {
  if (!model3d) return 'INTERACTIVE 3D MESH';
  if (model3d.qualityLabel) return model3d.qualityLabel;
  const src = String(model3d.source || '').toLowerCase();
  if (src.includes('rodin/v2.5')) return 'RODIN 2.5 PBR';
  if (src.includes('rodin')) return 'RODIN PBR';
  if (src.includes('meshy/v7.5')) return 'MESHY 7.5 · 4K PBR';
  if (src.includes('trellis-2')) return 'TRELLIS 2 HD';
  if (src.includes('trellis')) return 'TRELLIS V1';
  if (src === 'upload') return '3D SCAN (.GLB)';
  return 'INTERACTIVE 3D MESH';
}

// ============================================================================
// Application State
// ============================================================================

const state = {
  loading: true,
  loadError: null,
  auth: { mode: isCloudConfigured ? 'cloud' : 'local', user: null, isCurator: false, notAllowlisted: false, error: null },
  authTab: 'password', // 'password' | 'magic'
  authBusy: false,
  authMessage: null,
  seedingSamples: false,
  profile: { ...DEFAULT_PROFILE },
  taxonomy: normalizeTaxonomy(DEFAULT_TAXONOMY),
  artworks: [],
  view: 'exhibition', // 'exhibition' | 'index' | 'years' | 'taxonomy'
  exhibitionLayout: 'canvas', // 'canvas' (default Cosmos wall) | 'timeline' (year timeline) | 'editorial' (expanded details)
  yearsOrder: 'asc', // 'asc' (youngest first) | 'desc' (latest first)
  filterAge: 'all',
  filterSubject: 'all',
  sortBy: 'date-desc',
  shuffleOrder: new Map(),
  search: '',
  settingsTab: 'profile',
  depositTab: 'files', // 'files' | 'drive'
  backdropPrefs: loadBackdropPrefs(),
  intakeQueue: [],
  publishing: false,
  driveLoading: false,
  driveImporting: false,
  driveImportProgress: '',
  driveFiles: [],
  driveSelected: new Set(),
  driveError: null,
  driveErrorCode: null,
  driveScanned: false,
  driveThumbUrls: new Map(),
  driveThumbLoading: new Set(),
  lightboxId: null,
  lightboxEditing: false,
  lightboxStageMode: '3d', // '3d' | 'photos'
  lightboxModelAutoRotate: true,
  lightboxAngleIdx: 0,
  lightboxAutoSpin: false,
  lightboxStudioDraft: null,
  lightboxCropping: false,
  lightboxCropRect: null, // active draggable { x, y, w, h } while cropping
  lightboxCropPreview: null, // { itemId, cropKey, dataUrl, width, height, naturalWidth, naturalHeight }
  lightboxCropDirty: false,
  lightboxAnglesBusy: false,
  lightboxBakeBusy: false,
  lightboxBackdropChoice: loadBackdropPrefs().backdrop,
  lightboxPaperFlatness: loadBackdropPrefs().paperFlatness,
  lightboxCutoutSensitivity: loadBackdropPrefs().cutoutSensitivity,
  lightboxFrameChoice: loadBackdropPrefs().frame,
  lightboxBackdropBusy: false,
  lightboxBackdropStatus: '',
  lightboxBackdropDraft: null, // { mode, backdrop, processed }
  lightboxCutoutCache: null, // { itemId, geomKey, blob, guideBoosted }
  lightboxGen3dQuality: 'rodin-pro',
  lightboxGen3dBusy: false,
  lightboxGen3dProgress: '',
  lightboxGen3dError: null,
  lightboxGen3dErrorCode: null,
  lightboxGlbBusy: false,
  confirmDeleteId: null,
  inquiryId: null,
};

let turntableSpinTimer = null;
let modelViewerLoadPromise = null;

function ensureModelViewerLoaded() {
  if (!modelViewerLoadPromise) {
    modelViewerLoadPromise = import('@google/model-viewer').catch((err) => {
      modelViewerLoadPromise = null;
      throw err;
    });
  }
  return modelViewerLoadPromise;
}

// ============================================================================
// Helpers & Derived Selectors
// ============================================================================

const GALLERY_PRICE_MIN = 2000;
const GALLERY_PRICE_MAX = 37000;
const DEFAULT_SOLD_TARGET = 38;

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

function studioImgAttrs(item, studioOverride = null, opts = null) {
  const st = getStudioImageStyle(studioOverride || item?.metadata?.studio, opts || undefined);
  const cls = `studio-plate-img${st.hasTransform ? ' has-studio-transform' : ''}`;
  const styleAttr = st.cssText ? ` style="${esc(st.cssText)}"` : '';
  return `class="${cls}"${styleAttr}`;
}

function render360Badge(item, extraClass = '') {
  const model3d = getArtworkModel3D(item);
  if (model3d) {
    return `<span class="badge-360 is-true-3d${extraClass ? ` ${extraClass}` : ''}" title="Interactive 3D model — drag to orbit or click to expand"><span class="badge-360-icon" aria-hidden="true">◇</span>3D</span>`;
  }
  const frames = getArtworkFrames(item);
  if (frames.length <= 1) return '';
  return `<span class="badge-360${extraClass ? ` ${extraClass}` : ''}" title="${frames.length} interactive 360° angles — click to rotate"><span class="badge-360-icon" aria-hidden="true">↻</span>360°</span>`;
}

function getInline3DAspectRatio(item, context = 'cosmos') {
  if (context === 'shelf') return '4 / 3';
  const w = Number(item?.metadata?.width);
  const h = Number(item?.metadata?.height);
  if (w > 0 && h > 0) {
    const raw = w / h;
    const clamped = Math.min(1.32, Math.max(0.76, raw));
    return `${clamped.toFixed(3)}`;
  }
  return context === 'editorial' ? '4 / 3' : '0.85';
}

function renderInline3DModelViewer(item, { context = 'cosmos', eager = false } = {}) {
  const model3d = getArtworkModel3D(item);
  if (!model3d) return '';
  const poster = context === 'editorial' ? item.imageSrc : item.thumbSrc || item.imageSrc;
  const ratio = getInline3DAspectRatio(item, context);
  const ratioStyle = context === 'shelf' ? '' : ` style="aspect-ratio:${ratio};"`;
  return `
    <div class="card-3d-stage is-ctx-${esc(context)}"${ratioStyle}>
      <model-viewer
        class="card-model-viewer"
        src="${esc(model3d.url)}"
        poster="${esc(poster)}"
        alt="${esc(item.title)} — Interactive 3D artwork"
        loading="${eager ? 'eager' : 'lazy'}"
        reveal="auto"
        camera-controls
        disable-zoom
        touch-action="pan-y"
        camera-orbit="0deg 72deg auto"
        field-of-view="28deg"
        auto-rotate
        auto-rotate-delay="0"
        rotation-per-second="18deg"
        shadow-intensity="1.15"
        shadow-softness="0.82"
        environment-image="neutral"
        exposure="1.08"
        tone-mapping="neutral"
        interaction-prompt="none"
      ></model-viewer>
    </div>
  `;
}

function hashSeed(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Avalanche mix so nearby IDs produce well-distributed values
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

function formatUsdPrice(amount) {
  return `$${Math.round(Number(amount) || 0).toLocaleString('en-US')}`;
}

function parseUsdPriceInput(raw) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return { empty: true, valid: true, value: null };
  const cleaned = trimmed.replace(/[$,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return { empty: false, valid: false, value: null };
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) {
    return { empty: false, valid: false, value: null };
  }
  return { empty: false, valid: true, value: Math.round(num) };
}

function getDefaultArtworkPrice(item) {
  // Deterministic $100-increment gallery price spanning [$2,000, $37,000]
  const steps = Math.floor((GALLERY_PRICE_MAX - GALLERY_PRICE_MIN) / 100) + 1; // 351 steps
  const seed = hashSeed(`price:${item.id}:${item.date || ''}`);
  return GALLERY_PRICE_MIN + (seed % steps) * 100;
}

function attachAcquisitions(indexed) {
  const total = indexed.length;
  const targetSold =
    total >= DEFAULT_SOLD_TARGET
      ? DEFAULT_SOLD_TARGET
      : total > 1
      ? Math.min(total - 1, Math.max(1, Math.round(total * 0.38)))
      : 0;

  // Compute the deterministic 38-piece baseline SOLD set across all works first,
  // so toggling one work's customSold override never flips a different artwork.
  const baselineCandidates = [...indexed].sort(
    (a, b) => hashSeed(`sold:${a.id}`) - hashSeed(`sold:${b.id}`)
  );
  const autoSoldIds = new Set(baselineCandidates.slice(0, targetSold).map((x) => x.id));

  return indexed.map((item) => {
    const rawCustomPrice = item.metadata?.customPrice;
    const hasCustomPrice =
      rawCustomPrice !== null &&
      rawCustomPrice !== undefined &&
      rawCustomPrice !== '' &&
      Number.isFinite(Number(rawCustomPrice));
    const defaultPrice = getDefaultArtworkPrice(item);
    const price = hasCustomPrice ? Math.max(0, Math.round(Number(rawCustomPrice))) : defaultPrice;

    const defaultSold = autoSoldIds.has(item.id);
    const metaSold = item.metadata?.customSold;
    const isCustomSold = typeof metaSold === 'boolean';
    const sold = isCustomSold ? metaSold : defaultSold;

    return {
      ...item,
      acquisition: {
        price,
        defaultPrice,
        priceFormatted: formatUsdPrice(price),
        sold,
        defaultSold,
        isCustomPrice: hasCustomPrice,
        isCustomSold,
      },
    };
  });
}

function hexToHsl(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (!/^[0-9a-f]{6}$/i.test(clean)) return { h: 0, s: 0, l: 0.5 };
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
  else if (max === g) h = ((b - r) / d + 2) * 60;
  else h = ((r - g) / d + 4) * 60;
  return { h, s, l };
}

function getDominantVibrantColor(palette) {
  if (!Array.isArray(palette) || !palette.length) return null;
  let best = null;
  let bestScore = -1;
  for (const hex of palette.slice(0, 4)) {
    const hsl = hexToHsl(hex);
    const score = hsl.s * (1 - Math.abs(hsl.l - 0.48) * 1.15);
    if (score > bestScore) {
      bestScore = score;
      best = { hex, ...hsl };
    }
  }
  return best;
}

function getArtworkColorRank(item) {
  const dom = getDominantVibrantColor(item.palette);
  if (!dom) return 2000;
  if (dom.s < 0.14) return 1000 + (1 - dom.l) * 100;
  // Rotate red-warm hues cleanly around 0° so crimson → amber → yellow → green → blue → violet flows continuously
  const shiftedHue = (dom.h + 15) % 360;
  return shiftedHue + (1 - dom.l) * 0.01;
}

function reseedShuffle(artworks) {
  state.shuffleOrder = new Map();
  for (const art of artworks) {
    state.shuffleOrder.set(art.id, Math.random());
  }
}

function getIndexedArtworks() {
  const indexed = assignCallNumbers(state.artworks, state.profile.birthdate, state.taxonomy);
  return attachAcquisitions(indexed);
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

  if (state.sortBy === 'random') {
    for (const item of filtered) {
      if (!state.shuffleOrder.has(item.id)) state.shuffleOrder.set(item.id, Math.random());
    }
  }

  filtered.sort((a, b) => {
    if (state.sortBy === 'date-desc') return `${b.date}T${b.time || ''}`.localeCompare(`${a.date}T${a.time || ''}`);
    if (state.sortBy === 'date-asc') return `${a.date}T${a.time || ''}`.localeCompare(`${b.date}T${b.time || ''}`);
    if (state.sortBy === 'color') return getArtworkColorRank(a) - getArtworkColorRank(b);
    if (state.sortBy === 'random') return (state.shuffleOrder.get(a.id) || 0) - (state.shuffleOrder.get(b.id) || 0);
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
  const name = (state.profile.childName || 'Dov').trim();
  const archiveName = `The ${name} Archive`;
  document.title = `${archiveName} - The complete collection of the young artist`;
  document.getElementById('header-child-name').textContent = name.toUpperCase();
  const topbarNameEl = document.getElementById('topbar-child-name');
  if (topbarNameEl) topbarNameEl.textContent = name.toUpperCase();

  // Public Visitor Mode vs. Curator Mode controls
  document.getElementById('open-deposit-btn').hidden = !isCurator;
  document.getElementById('open-settings-btn').hidden = !isCurator;
  document.getElementById('sign-out-btn').hidden = !isCurator;
  const topbarDep = document.getElementById('topbar-deposit-btn');
  if (topbarDep) topbarDep.hidden = !isCurator;
  const sidebarCuratorBtn = document.getElementById('sidebar-curator-btn');
  if (sidebarCuratorBtn) sidebarCuratorBtn.hidden = isCurator;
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
    ? `${archiveName} · Live shared exhibition`
    : `${archiveName} · Local demo mode (add Supabase keys in .env.local to publish live)`;

  const indexed = getIndexedArtworks();
  const years = indexed.map((x) => x.date?.slice(0, 4)).filter(Boolean).sort();
  const span = years.length
    ? years[0] === years[years.length - 1]
      ? years[0]
      : `${years[0]}–${years[years.length - 1]}`
    : 'OPEN';
  const volumes = new Set(indexed.map((x) => x.ageClass.code)).size;
  const volWord = volumes === 1 ? 'VOLUME' : 'VOLUMES';
  const workWord = indexed.length === 1 ? 'WORK' : 'WORKS';
  const soldCount = indexed.filter((x) => x.acquisition?.sold).length;
  const availCount = Math.max(0, indexed.length - soldCount);

  document.getElementById('masthead-kicker').textContent =
    `EXHIBITION · ${span} · ${volumes} AGE ${volWord}`;
  document.getElementById('masthead-title').innerHTML =
    `<span class="masthead-brand-text">THE ${esc(name.toUpperCase())} <em class="masthead-archive-italic">ARCHIVE</em></span><span class="masthead-count-pill">${indexed.length} ${workWord}</span>`;
  document.getElementById('masthead-subtitle').textContent = state.profile.subtitle;

  const statsEl = document.getElementById('masthead-stats');
  if (statsEl) {
    statsEl.innerHTML = `
      <span class="festival-status-pill is-open">${availCount} AVAILABLE</span>
      <span class="festival-status-pill is-sold"><span class="sold-dot" aria-hidden="true"></span>${soldCount} SOLD</span>
    `;
  }
  const sidebarStatusCounts = document.getElementById('sidebar-status-counts');
  if (sidebarStatusCounts) {
    sidebarStatusCounts.textContent = `${availCount} AVAILABLE · ${soldCount} SOLD`;
  }
  document.getElementById('footer-taxonomy-rule').textContent =
    `${state.taxonomy.codePrefix} · [Age·Subject].[YYMM]-[Seq]`;

  document.querySelectorAll('.nav-link').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === state.view);
  });
  document.querySelectorAll('[data-sidebar-layout]').forEach((btn) => {
    btn.classList.toggle(
      'is-active',
      state.view === 'exhibition' && btn.dataset.sidebarLayout === state.exhibitionLayout
    );
  });

  document.body.dataset.view = state.view;
  document.body.dataset.layout = state.exhibitionLayout;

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
        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:0.65rem;">
          <button id="empty-deposit-btn" class="btn btn-primary" type="button">+ Deposit first artwork</button>
          <button id="empty-drive-btn" class="btn" type="button">Pull from Google Drive</button>
          ${
            isCloudConfigured
              ? `<button id="seed-cloud-samples-btn" class="btn" type="button" ${state.seedingSamples ? 'disabled' : ''}>${state.seedingSamples ? 'Uploading samples…' : 'Load 6 sample artworks'}</button>`
              : ''
          }
        </div>
      </div>
    `;
  }
  return `
    <div class="empty-state">
      <h2>First exhibition opening soon</h2>
      <p>${esc(state.profile.childName)}’s live archive is connected and waiting for its first published artworks. Sign in as Curator to upload pieces or load sample art.</p>
      <button id="empty-curator-btn" class="btn" type="button">Curator Sign In</button>
    </div>
  `;
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getEffectiveCanvasWidth() {
  const vw = window.innerWidth || 1280;
  const sidebarOpen = vw >= 960 && !document.body.classList.contains('is-sidebar-collapsed');
  return sidebarOpen ? Math.max(360, vw - 260) : vw;
}

function getViewportTier() {
  const w = getEffectiveCanvasWidth();
  if (w >= 1400) return 'xl';
  if (w >= 1200) return 'lg';
  if (w >= 960) return 'md';
  if (w >= 640) return 'sm';
  return 'xs';
}

function getMasonryColCount(mode, itemCount) {
  const w = getEffectiveCanvasWidth();
  let maxCols;
  if (mode === 'canvas') {
    if (w >= 1360) maxCols = 5;
    else if (w >= 1020) maxCols = 4;
    else if (w >= 660) maxCols = 3;
    else maxCols = 2;
  } else {
    // Timeline sits beside the sticky year rail on >= 960px
    if (w >= 1280) maxCols = 4;
    else if (w >= 660) maxCols = 3;
    else maxCols = 2;
  }
  return Math.max(1, Math.min(maxCols, itemCount));
}

function distributeBalancedColumns(items, colCount) {
  const cols = Array.from({ length: colCount }, () => ({ height: 0, items: [] }));
  items.forEach((item, globalIdx) => {
    let shortest = cols[0];
    for (let i = 1; i < cols.length; i += 1) {
      if (cols[i].height < shortest.height) shortest = cols[i];
    }
    const w = Number(item.metadata?.width) || 0;
    const h = Number(item.metadata?.height) || 0;
    const aspectHeight = w > 0 && h > 0 ? Math.min(2.1, Math.max(0.55, h / w)) : 1.05;
    shortest.items.push({ item, globalIdx });
    shortest.height += aspectHeight + 0.16;
  });
  return cols;
}

function getYearSummary(list) {
  const ages = list.map((x) => x.age?.years).filter((n) => typeof n === 'number' && !Number.isNaN(n));
  let ageLabel = '';
  if (ages.length) {
    const minAge = Math.min(...ages);
    const maxAge = Math.max(...ages);
    if (minAge === maxAge) ageLabel = minAge === 0 ? 'Under 1' : `Age ${minAge}`;
    else ageLabel = `Age ${minAge}–${maxAge}`;
  }

  const months = [
    ...new Set(
      list
        .map((x) => {
          const m = Number(x.date?.slice(5, 7));
          return m >= 1 && m <= 12 ? m : null;
        })
        .filter(Boolean)
    ),
  ].sort((a, b) => a - b);

  let monthRange = '';
  if (months.length === 1) monthRange = SHORT_MONTHS[months[0] - 1];
  else if (months.length > 1) monthRange = `${SHORT_MONTHS[months[0] - 1]} – ${SHORT_MONTHS[months[months.length - 1] - 1]}`;

  // Build a representative pigment strip for this year (up to 5 distinct colors)
  const palette = [];
  const seen = new Set();
  for (const item of list) {
    const dom = getDominantVibrantColor(item.palette);
    const hex = dom?.hex || item.palette?.[0];
    if (hex && !seen.has(hex.toLowerCase())) {
      seen.add(hex.toLowerCase());
      palette.push(hex);
      if (palette.length >= 5) break;
    }
  }
  if (palette.length < 5) {
    for (const item of list) {
      for (const hex of item.palette || []) {
        if (!seen.has(hex.toLowerCase())) {
          seen.add(hex.toLowerCase());
          palette.push(hex);
          if (palette.length >= 5) break;
        }
      }
      if (palette.length >= 5) break;
    }
  }

  return { ageLabel, monthRange, palette };
}

function formatMonthTag(dateStr, includeYear) {
  if (!dateStr) return '';
  const m = Number(dateStr.slice(5, 7));
  const y = dateStr.slice(0, 4);
  if (m >= 1 && m <= 12) return includeYear ? `${SHORT_MONTHS[m - 1]} ${y}` : SHORT_MONTHS[m - 1];
  return includeYear ? y : '';
}

function renderCosmosPlate(item, { eager = false, showYear = false, colCount = 3, delayIndex = 0 } = {}) {
  const model3d = getArtworkModel3D(item);
  const imgSrc = colCount <= 2 ? item.imageSrc : item.thumbSrc || item.imageSrc;
  const dateTag = formatMonthTag(item.date, showYear);
  const metaLine = [model3d ? '◇ 3D · Drag to orbit' : null, dateTag, item.age.short, item.call.subjectLabel]
    .filter(Boolean)
    .join(' · ');
  const acq = item.acquisition;
  const acqBadge = acq?.sold
    ? `<span class="cosmos-acq-pill is-sold"><span class="sold-dot" aria-hidden="true"></span>SOLD</span>`
    : acq
    ? `<span class="cosmos-acq-pill">${esc(acq.priceFormatted)}</span>`
    : '';
  const mobileAcq = acq?.sold
    ? `<span class="mobile-sold"><span class="sold-dot" aria-hidden="true"></span>SOLD</span>`
    : acq
    ? esc(acq.priceFormatted)
    : esc([dateTag, item.age.short].filter(Boolean).join(' · '));

  const mediaHtml = model3d
    ? renderInline3DModelViewer(item, { context: 'cosmos', eager })
    : `
        <img
          ${studioImgAttrs(item)}
          src="${esc(imgSrc)}"
          alt="${esc(item.title)} — ${esc(item.call.subjectLabel)}, ${esc(item.age.label)}"
          ${item.metadata?.width && item.metadata?.height ? `width="${item.metadata.width}" height="${item.metadata.height}"` : ''}
          ${eager ? 'fetchpriority="high"' : 'loading="lazy"'}
          draggable="false"
          decoding="async"
        />
        <span class="img-protect-shield" aria-hidden="true"></span>
      `;

  return `
    <figure
      class="cosmos-plate${model3d ? ' is-3d-plate' : ''}"
      data-open-lightbox="${esc(item.id)}"
      tabindex="0"
      role="button"
      style="--plate-delay:${Math.min(delayIndex * 26, 260)}ms"
      aria-label="Inspect ${esc(item.title)} (${esc(item.age.label)}, ${acq?.sold ? 'Sold' : acq?.priceFormatted || ''})"
    >
      <div class="cosmos-plate-media protected-media${model3d ? ' is-3d-media' : ''}">
        ${item.favorite ? '<span class="cosmos-star" aria-label="Featured highlight" title="Featured highlight">★</span>' : ''}
        ${render360Badge(item, 'is-corner-tr')}
        ${mediaHtml}
        <div class="cosmos-plate-overlay" aria-hidden="true">
          <div class="cosmos-overlay-top">
            <span class="cosmos-overlay-code">${esc(item.call.code)}</span>
            ${acqBadge}
          </div>
          <div class="cosmos-overlay-bottom">
            <span class="cosmos-overlay-title">${esc(item.title)}</span>
            <span class="cosmos-overlay-meta">${esc(metaLine)}</span>
          </div>
        </div>
      </div>
      <figcaption class="cosmos-plate-mobile-cap">
        <span class="cosmos-mobile-title">${esc(item.title)}</span>
        <span class="cosmos-mobile-meta">${mobileAcq}</span>
      </figcaption>
    </figure>
  `;
}

function renderBalancedMasonry(items, { mode = 'timeline', showYear = false, eagerCount = 6 } = {}) {
  const colCount = getMasonryColCount(mode, items.length);
  const cols = distributeBalancedColumns(items, colCount);
  const sizeMod =
    mode === 'timeline'
      ? items.length === 1
        ? ' is-solo'
        : items.length === 2
        ? ' is-duo'
        : items.length === 3
        ? ' is-trio'
        : ''
      : ' is-canvas';

  return `
    <div class="cosmos-masonry${sizeMod}" data-cols="${colCount}">
      ${cols
        .map(
          (col) => `
          <div class="cosmos-col">
            ${col.items
              .map(({ item, globalIdx }) =>
                renderCosmosPlate(item, {
                  eager: globalIdx < eagerCount,
                  showYear,
                  colCount,
                  delayIndex: globalIdx,
                })
              )
              .join('')}
          </div>
        `
        )
        .join('')}
    </div>
  `;
}

function getOrderedTimelineYears(items) {
  const yearSet = new Set();
  for (const item of items) yearSet.add(item.date?.slice(0, 4) || 'Undated');
  const ascendingYears = state.sortBy === 'date-asc' || state.sortBy === 'call-asc';
  return [...yearSet].sort((a, b) => {
    if (a === 'Undated') return 1;
    if (b === 'Undated') return -1;
    return ascendingYears ? a.localeCompare(b) : b.localeCompare(a);
  });
}

function renderCosmosDock(items, timelineYears = []) {
  const dock = document.getElementById('cosmos-dock');
  if (!dock) return;

  const shouldShow =
    state.view === 'exhibition' && !state.loading && !state.loadError && state.artworks.length > 0;
  dock.hidden = !shouldShow;
  if (!shouldShow) return;

  const layout = state.exhibitionLayout;
  const sort = state.sortBy;
  const allIndexed = getIndexedArtworks();

  // Keep search input value/placeholder synced without interrupting active typing
  const searchEl = document.getElementById('cosmos-search-input');
  if (searchEl) {
    const yearsAll = allIndexed.map((x) => x.date?.slice(0, 4)).filter(Boolean).sort();
    const span =
      yearsAll.length && yearsAll[0] !== yearsAll[yearsAll.length - 1]
        ? `${yearsAll[0]}–${yearsAll[yearsAll.length - 1]}`
        : yearsAll[0] || '';
    searchEl.placeholder = span
      ? `Search ${allIndexed.length} works (${span})…`
      : `Search ${allIndexed.length} works…`;
    if (document.activeElement !== searchEl && searchEl.value !== state.search) {
      searchEl.value = state.search;
    }
  }

  document.getElementById('cosmos-dock-views').innerHTML = `
    <button
      id="layout-canvas-btn"
      type="button"
      data-exhibition-layout="canvas"
      class="cosmos-pill-btn ${layout === 'canvas' ? 'is-active' : ''}"
      aria-pressed="${layout === 'canvas'}"
    >
      <svg class="seg-icon" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true">
        <rect x="1" y="1" width="3.3" height="6.5" rx="0.5" />
        <rect x="5.4" y="1" width="3.3" height="4" rx="0.5" />
        <rect x="9.7" y="1" width="3.3" height="7.5" rx="0.5" />
        <rect x="1" y="9" width="3.3" height="4" rx="0.5" />
        <rect x="5.4" y="6.5" width="3.3" height="6.5" rx="0.5" />
        <rect x="9.7" y="10" width="3.3" height="3" rx="0.5" />
      </svg>
      <span>Canvas</span>
    </button>
    <button
      id="layout-timeline-btn"
      type="button"
      data-exhibition-layout="timeline"
      class="cosmos-pill-btn ${layout === 'timeline' ? 'is-active' : ''}"
      aria-pressed="${layout === 'timeline'}"
    >
      <svg class="seg-icon" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true">
        <line x1="2.5" y1="1.5" x2="2.5" y2="12.5" />
        <circle cx="2.5" cy="3.5" r="1.4" fill="currentColor" stroke="none" />
        <circle cx="2.5" cy="10" r="1.4" fill="currentColor" stroke="none" />
        <rect x="6" y="1.5" width="7" height="4.2" rx="0.6" />
        <rect x="6" y="8" width="7" height="4.2" rx="0.6" />
      </svg>
      <span>Timeline</span>
    </button>
    <button
      id="layout-editorial-btn"
      type="button"
      data-exhibition-layout="editorial"
      class="cosmos-pill-btn ${layout === 'editorial' ? 'is-active' : ''}"
      aria-pressed="${layout === 'editorial'}"
    >
      <svg class="seg-icon" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true">
        <rect x="1" y="1.5" width="6.2" height="5" rx="0.5" />
        <line x1="9" y1="2.7" x2="13" y2="2.7" />
        <line x1="9" y1="5.2" x2="12.2" y2="5.2" />
        <rect x="6.8" y="8" width="6.2" height="4.5" rx="0.5" />
        <line x1="1" y1="9.2" x2="5" y2="9.2" />
        <line x1="1" y1="11.5" x2="4.2" y2="11.5" />
      </svg>
      <span>Editorial</span>
    </button>
  `;

  document.getElementById('cosmos-dock-sort').innerHTML = `
    <button
      type="button"
      data-quick-sort="date-desc"
      class="cosmos-pill-btn ${sort === 'date-desc' ? 'is-active' : ''}"
      aria-pressed="${sort === 'date-desc'}"
    >Newest</button>
    <button
      type="button"
      data-quick-sort="date-asc"
      class="cosmos-pill-btn ${sort === 'date-asc' ? 'is-active' : ''}"
      aria-pressed="${sort === 'date-asc'}"
    >Oldest</button>
    <button
      type="button"
      data-quick-sort="color"
      class="cosmos-pill-btn ${sort === 'color' ? 'is-active' : ''}"
      aria-pressed="${sort === 'color'}"
      title="Arrange artworks across the pigment color spectrum"
    >
      <span class="color-wheel-dots" aria-hidden="true">
        <span style="background:#d85c3f"></span>
        <span style="background:#e7bd48"></span>
        <span style="background:#3675a4"></span>
      </span>
      <span>Color</span>
    </button>
    <button
      type="button"
      data-quick-sort="random"
      class="cosmos-pill-btn ${sort === 'random' ? 'is-active' : ''}"
      aria-pressed="${sort === 'random'}"
      title="Shuffle artworks — click again for a new arrangement"
    >
      <svg class="seg-icon" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true">
        <path d="M1.5 4h2.2c1.2 0 1.8.8 2.6 2l1.4 2c.8 1.2 1.4 2 2.6 2h2.2" />
        <path d="M10.8 8.3 12.5 10l-1.7 1.7" />
        <path d="M1.5 10h2.2c1.2 0 1.8-.8 2.6-2l1.4-2c.8-1.2 1.4-2 2.6-2h2.2" />
        <path d="M10.8 2.3 12.5 4l-1.7 1.7" />
      </svg>
      <span>Shuffle</span>
    </button>
  `;

  // Visual subject thumbnail chips + compact Age selector pill
  const subjectRep = new Map();
  const subjectCounts = new Map();
  const ageCounts = new Map();
  let favCount = 0;
  for (const it of allIndexed) {
    const sid = it.call.subjectId;
    subjectCounts.set(sid, (subjectCounts.get(sid) || 0) + 1);
    if (!subjectRep.has(sid) || it.favorite) {
      subjectRep.set(sid, it.thumbSrc || it.imageSrc);
    }
    ageCounts.set(it.ageClass.code, (ageCounts.get(it.ageClass.code) || 0) + 1);
    if (it.favorite) favCount += 1;
  }

  const activeSubjects = getSortedSubjects().filter((s) => (subjectCounts.get(s.id) || 0) > 0);
  const activeAges = state.taxonomy.ageClasses.filter((c) => (ageCounts.get(c.code) || 0) > 0);
  const hasActiveFilters = state.filterAge !== 'all' || state.filterSubject !== 'all' || state.search.trim() !== '';

  const ageSelectHtml =
    activeAges.length >= 2 || favCount > 0
      ? `
        <select id="cosmos-age-select" class="cosmos-chip cosmos-age-select ${state.filterAge !== 'all' ? 'is-active' : ''}" aria-label="Filter by age volume">
          <option value="all" ${state.filterAge === 'all' ? 'selected' : ''}>All ages</option>
          ${activeAges
            .map(
              (c) =>
                `<option value="${c.code}" ${String(state.filterAge) === String(c.code) ? 'selected' : ''}>${esc(c.range)} (${ageCounts.get(c.code)})</option>`
            )
            .join('')}
          ${favCount > 0 ? `<option value="favorites" ${state.filterAge === 'favorites' ? 'selected' : ''}>★ Highlights (${favCount})</option>` : ''}
        </select>
      `
      : '';

  const subjectChipsHtml =
    activeSubjects.length >= 2
      ? `
        <button
          type="button"
          class="cosmos-chip ${state.filterSubject === 'all' && state.filterAge === 'all' ? 'is-active' : ''}"
          data-quick-subject="all"
          aria-pressed="${state.filterSubject === 'all'}"
        >
          <span>All</span>
          <span class="cosmos-chip-count">${allIndexed.length}</span>
        </button>
        ${activeSubjects
          .map((s) => {
            const active = state.filterSubject === s.id;
            const thumb = subjectRep.get(s.id);
            const cnt = subjectCounts.get(s.id) || 0;
            return `
              <button
                type="button"
                class="cosmos-chip has-thumb ${active ? 'is-active' : ''}"
                data-quick-subject="${esc(s.id)}"
                aria-pressed="${active}"
              >
                ${thumb ? `<img class="cosmos-chip-thumb" src="${esc(thumb)}" alt="" draggable="false" decoding="async" />` : ''}
                <span>${esc(s.label)}</span>
                <span class="cosmos-chip-count">${cnt}</span>
              </button>
            `;
          })
          .join('')}
      `
      : '';

  const yearJumpHtml =
    layout === 'timeline' && timelineYears.length >= 2
      ? `
        <div class="timeline-inline-jumps" role="navigation" aria-label="Jump to year">
          ${timelineYears
            .map((yr) => `<button type="button" class="timeline-jump-pill" data-jump-year="${esc(yr)}">${esc(yr)}</button>`)
            .join('')}
        </div>
      `
      : '';

  const resetHtml = hasActiveFilters
    ? `<button id="reset-filters-btn" type="button" class="cosmos-chip cosmos-chip-reset">Reset ✕</button>`
    : '';

  const subEl = document.getElementById('cosmos-dock-sub');
  const combinedSub = `${subjectChipsHtml}${ageSelectHtml}${resetHtml}`;
  subEl.innerHTML = combinedSub || yearJumpHtml
    ? `${combinedSub ? `<div class="cosmos-chip-strip" role="group" aria-label="Filter by theme and age">${combinedSub}</div>` : ''}${yearJumpHtml}`
    : '';
}

function renderExhibitionTimeline(items) {
  const byYear = new Map();
  for (const item of items) {
    const year = item.date?.slice(0, 4) || 'Undated';
    if (!byYear.has(year)) byYear.set(year, []);
    byYear.get(year).push(item);
  }

  const years = getOrderedTimelineYears(items);

  let runningEager = 6;
  const sectionsHtml = years
    .map((year, idx) => {
      const list = byYear.get(year);
      const summary = getYearSummary(list);
      const eagerForYear = Math.max(0, runningEager);
      runningEager -= list.length;

      return `
        <section
          id="timeline-year-${esc(year)}"
          class="timeline-year-section ${idx === 0 ? 'is-first is-in-view' : ''}"
          data-timeline-year="${esc(year)}"
          aria-labelledby="timeline-heading-${esc(year)}"
        >
          <aside class="timeline-year-aside">
            <div class="timeline-year-sticky">
              <span class="timeline-node" aria-hidden="true"></span>
              <h2 id="timeline-heading-${esc(year)}" class="timeline-year-num">${esc(year)}</h2>
              <div class="timeline-year-meta">
                ${summary.ageLabel ? `<span class="timeline-year-age">${esc(summary.ageLabel)}</span>` : ''}
                <span class="timeline-year-count">
                  ${list.length} ${list.length === 1 ? 'work' : 'works'}${summary.monthRange ? ` · ${esc(summary.monthRange)}` : ''}
                </span>
              </div>
              ${
                summary.palette.length
                  ? `<div class="timeline-year-palette" aria-label="Color palette of ${esc(year)}">
                      ${summary.palette
                        .map((hex) => `<span class="timeline-year-swatch" style="background:${esc(hex)}" title="${esc(hex)}"></span>`)
                        .join('')}
                    </div>`
                  : ''
              }
            </div>
          </aside>

          <div class="timeline-year-wall">
            ${renderBalancedMasonry(list, { mode: 'timeline', showYear: false, eagerCount: eagerForYear })}
          </div>
        </section>
      `;
    })
    .join('');

  const railHtml =
    years.length >= 2
      ? `
        <nav class="timeline-rail" aria-label="Timeline years">
          <span class="timeline-rail-track" aria-hidden="true"></span>
          ${years
            .map(
              (year, idx) => `
              <button
                type="button"
                class="timeline-rail-btn ${idx === 0 ? 'is-active' : ''}"
                data-jump-year="${esc(year)}"
                data-rail-year="${esc(year)}"
                title="Jump to ${esc(year)} (${byYear.get(year).length} ${byYear.get(year).length === 1 ? 'work' : 'works'})"
              >
                <span class="timeline-rail-label">${esc(year)}</span>
                <span class="timeline-rail-dot" aria-hidden="true"></span>
              </button>
            `
            )
            .join('')}
        </nav>
      `
      : '';

  return `
    <div class="timeline-shell">
      ${sectionsHtml}
      ${railHtml}
    </div>
  `;
}

function renderExhibitionCanvas(items) {
  return `
    <div class="canvas-shell">
      ${renderBalancedMasonry(items, { mode: 'canvas', showYear: true, eagerCount: 8 })}
    </div>
  `;
}

function renderExhibitionView(items) {
  if (!items.length) return renderEmptyState();
  if (state.exhibitionLayout === 'timeline') return renderExhibitionTimeline(items);
  if (state.exhibitionLayout === 'canvas') return renderExhibitionCanvas(items);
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

          const model3d = getArtworkModel3D(item);
          const editorialMediaHtml = model3d
            ? renderInline3DModelViewer(item, { context: 'editorial', eager: idx < 2 })
            : `
                    <img ${studioImgAttrs(item)} src="${esc(item.imageSrc)}" alt="${esc(item.title)} — ${esc(item.call.subjectLabel)}, ${esc(item.age.label)}" ${item.metadata?.width && item.metadata?.height ? `width="${item.metadata.width}" height="${item.metadata.height}"` : ''} draggable="false" decoding="async" />
                    <span class="img-protect-shield" aria-hidden="true"></span>
                  `;

          return `
            <article class="exhibition-row ${reversed}" data-id="${esc(item.id)}">
              <div class="plate-col">
                <figure class="plate-frame${model3d ? ' is-3d-plate' : ''}" data-open-lightbox="${esc(item.id)}" tabindex="0" role="button" aria-label="Inspect ${esc(item.title)}">
                  <div class="plate-img-wrap protected-media${model3d ? ' is-3d-media' : ''}">
                    ${render360Badge(item, 'is-corner-tl')}
                    ${editorialMediaHtml}
                  </div>
                  <figcaption class="plate-caption-bar">
                    <span>FIG. ${figNum} · ${esc(item.call.full)}</span>
                    <span>${model3d ? '◇ 3D · Drag to orbit' : esc(item.medium || item.paper || item.call.subjectLabel)}</span>
                  </figcaption>
                </figure>
              </div>

              <div class="copy-col">
                <div class="editorial-top-bar">
                  <button class="editorial-title-pill" type="button" data-open-lightbox="${esc(item.id)}">
                    <span class="editorial-title-text">${esc(item.title)}</span>
                  </button>
                  ${
                    isCurator
                      ? `<button class="star-btn editorial-star-circle ${item.favorite ? 'is-starred' : ''}" type="button" data-toggle-star="${esc(item.id)}" aria-label="${item.favorite ? 'Remove star' : 'Star artwork'}" title="${item.favorite ? 'Starred' : 'Star work'}">${item.favorite ? '★' : '☆'}</button>`
                      : item.favorite
                      ? `<span class="star-btn editorial-star-circle is-starred" aria-label="Featured highlight" title="Featured highlight">★</span>`
                      : ''
                  }
                </div>

                ${
                  item.story
                    ? `<p class="work-story ${item.story.startsWith('“') || item.story.startsWith('"') ? 'is-quote' : ''}">${esc(item.story)}</p>`
                    : ''
                }

                <div class="editorial-pill-strip">
                  ${
                    item.acquisition?.sold
                      ? `<span class="editorial-meta-pill is-sold"><span class="sold-dot" aria-hidden="true"></span>SOLD · <span class="acq-strike">${esc(item.acquisition.priceFormatted)}</span></span>`
                      : `<span class="editorial-meta-pill is-available">${esc(item.acquisition?.priceFormatted || '')} · AVAILABLE</span>`
                  }
                  <span class="editorial-meta-pill">${esc(item.age.label)}</span>
                  <span class="editorial-meta-pill">${esc(item.call.subjectLabel)}</span>
                </div>

                <dl class="meta-colophon">
                  <div class="meta-row">
                    <dt class="meta-label">Date</dt>
                    <dd class="meta-value">${esc(formatLongDate(item.date))} ${renderSourceBadge(item.metadata)}</dd>
                  </div>
                  <div class="meta-row">
                    <dt class="meta-label">Volume</dt>
                    <dd class="meta-value">${esc(item.ageClass.range)} · ${esc(item.call.ageClassTitle)}</dd>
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
                          <dd class="meta-value mono" style="font-size:0.74rem;color:var(--ink-secondary);">${esc(captureInfo)}</dd>
                        </div>`
                      : ''
                  }
                  <div class="meta-row">
                    <dt class="meta-label">Pigments</dt>
                    <dd class="meta-value">${renderPaletteDots(item.palette)}</dd>
                  </div>
                </dl>

                <div class="editorial-footer">
                  <button class="editorial-arrow-rail" type="button" data-open-lightbox="${esc(item.id)}" aria-label="Inspect ${esc(item.title)}">
                    <span class="editorial-rail-cap">${figNum}</span>
                    <span class="editorial-rail-line" aria-hidden="true">
                      <svg viewBox="0 0 220 22" preserveAspectRatio="none" fill="none">
                        <line x1="0" y1="11" x2="214" y2="11" stroke="currentColor" stroke-width="2.2" vector-effect="non-scaling-stroke" />
                      </svg>
                      <svg class="editorial-rail-head" width="16" height="22" viewBox="0 0 16 22" fill="none">
                        <path d="M2 3C6 7.5 10.5 10 14.5 11C10.5 12 6 14.5 2 19" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
                      </svg>
                    </span>
                    <span class="editorial-rail-cap">${esc(item.ageClass.range.toUpperCase())}</span>
                  </button>

                  <div class="work-links">
                    <button class="btn btn-sm ${item.acquisition?.sold ? '' : 'is-cyan-cta'}" type="button" data-open-inquiry="${esc(item.id)}">${item.acquisition?.sold ? 'Inquire similar' : 'Inquire to acquire ↗'}</button>
                    <button class="btn btn-sm" type="button" data-open-lightbox="${esc(item.id)}">Inspect plate</button>
                    <button class="btn btn-sm" type="button" data-share-plate="${esc(item.id)}">Copy link</button>
                    ${
                      isCurator
                        ? `<button class="btn btn-sm" type="button" data-open-edit="${esc(item.id)}">Edit</button>`
                        : ''
                    }
                  </div>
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
            <th>Acquisition</th>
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
                    <img class="ledger-mini-thumb studio-plate-img" style="${esc(getStudioImageStyle(item.metadata?.studio).cssText)}" src="${esc(item.thumbSrc || item.imageSrc)}" alt="" draggable="false" decoding="async" />
                    <div>
                      <div class="ledger-title">${esc(item.title)} ${render360Badge(item, 'is-inline')}</div>
                      <div class="ledger-sub">${esc(item.call.subjectLabel)}${item.medium ? ` · ${esc(item.medium)}` : ''}</div>
                    </div>
                  </div>
                </td>
                <td class="mono" style="font-size:0.8rem;white-space:nowrap;">${esc(item.age.label)}</td>
                <td class="mono" style="font-size:0.8rem;white-space:nowrap;color:var(--ink-secondary);">${esc(formatShortDate(item.date))}</td>
                <td class="mono" style="font-size:0.78rem;white-space:nowrap;">
                  ${
                    item.acquisition?.sold
                      ? `<span class="inline-acq is-sold"><span class="sold-dot" aria-hidden="true"></span>SOLD</span>`
                      : `<span>${esc(item.acquisition?.priceFormatted || '')}</span>`
                  }
                </td>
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

function renderYearsView(items) {
  if (!items.length) return renderEmptyState();

  const groups = new Map();
  for (const item of items) {
    const key = String(item.ageClass.code);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }

  const orderedKeys = [...groups.keys()].sort((a, b) =>
    state.yearsOrder === 'desc' ? Number(b) - Number(a) : Number(a) - Number(b)
  );

  const jumpPills = orderedKeys
    .map((key) => {
      const cls = state.taxonomy.ageClasses.find((c) => String(c.code) === key) || state.taxonomy.ageClasses[0];
      const count = groups.get(key).length;
      return `<button type="button" class="years-jump-pill" data-jump-age-section="${esc(key)}">${esc(cls.range)} <span class="years-jump-count">${count}</span></button>`;
    })
    .join('');

  const toolbar = `
    <div class="shelves-toolbar">
      <div class="years-toolbar-left">
        <span class="mono" style="font-size:0.74rem;color:var(--ink-muted);">
          ${orderedKeys.length} ${orderedKeys.length === 1 ? 'AGE' : 'AGES'} · ${items.length} ${items.length === 1 ? 'WORK' : 'WORKS'}
        </span>
        <div class="years-jump-pills" role="navigation" aria-label="Jump to age">
          ${jumpPills}
        </div>
      </div>
      <div class="segmented" role="group" aria-label="Sort ages">
        <button type="button" data-years-order="asc" class="${state.yearsOrder === 'asc' ? 'is-active' : ''}">Youngest first</button>
        <button type="button" data-years-order="desc" class="${state.yearsOrder === 'desc' ? 'is-active' : ''}">Latest first</button>
      </div>
    </div>
  `;

  const body = orderedKeys
    .map((key) => {
      const list = groups.get(key);
      const cls = state.taxonomy.ageClasses.find((c) => String(c.code) === key) || state.taxonomy.ageClasses[0];
      const yrs = list.map((x) => x.date?.slice(0, 4)).filter(Boolean).sort();
      const yearSpan = yrs.length
        ? yrs[0] === yrs[yrs.length - 1]
          ? yrs[0]
          : `${yrs[0]}–${yrs[yrs.length - 1]}`
        : '';
      const countLabel = `${list.length} ${list.length === 1 ? 'work' : 'works'}`;
      const sub = [yearSpan, countLabel].filter(Boolean).join(' · ');

      return `
        <section id="years-age-${esc(key)}" class="shelf-group">
          <div class="shelf-header">
            <h2 class="shelf-title">${esc(cls.range)}<span class="shelf-subtitle">${esc(cls.title)}</span></h2>
            <span class="shelf-meta">${esc(sub)}</span>
          </div>
          <div class="shelf-grid">
            ${list
              .map((item) => {
                const model3d = getArtworkModel3D(item);
                const shelfMediaHtml = model3d
                  ? renderInline3DModelViewer(item, { context: 'shelf' })
                  : `
                    <img ${studioImgAttrs(item)} src="${esc(item.thumbSrc || item.imageSrc)}" alt="${esc(item.title)}" draggable="false" decoding="async" />
                    <span class="img-protect-shield" aria-hidden="true"></span>
                  `;
                return `
                <article class="shelf-card${model3d ? ' is-3d-plate' : ''}" data-open-lightbox="${esc(item.id)}" tabindex="0" role="button">
                  <div class="shelf-card-mat protected-media${model3d ? ' is-3d-media' : ''}">
                    ${render360Badge(item, 'is-corner-tr')}
                    ${shelfMediaHtml}
                  </div>
                  <div class="shelf-card-meta">
                    <div class="shelf-card-call">
                      <span>${esc(item.age.label)}</span>
                      <span>${
                        item.acquisition?.sold
                          ? `<span class="inline-acq is-sold"><span class="sold-dot" aria-hidden="true"></span>SOLD</span>`
                          : esc(item.acquisition?.priceFormatted || formatShortDate(item.date))
                      }</span>
                    </div>
                    <div class="shelf-card-title">${esc(item.title)}</div>
                    <div style="font-size:0.76rem;color:var(--ink-secondary);">${esc(formatShortDate(item.date))} · ${esc(item.call.subjectLabel)}</div>
                  </div>
                </article>
              `;
              })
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

  const ageItems = new Map();
  const subjItems = new Map();
  for (const it of indexed) {
    if (!ageItems.has(it.ageClass.code)) ageItems.set(it.ageClass.code, []);
    ageItems.get(it.ageClass.code).push(it);
    if (!subjItems.has(it.call.subjectId)) subjItems.set(it.call.subjectId, []);
    subjItems.get(it.call.subjectId).push(it);
  }

  const pickSample = (list, usedIds) => {
    if (!list || !list.length) return null;
    const withImg = list.filter((it) => it.thumbSrc || it.imageSrc);
    if (!withImg.length) return null;
    const chosen =
      withImg.find((it) => it.featured && !usedIds.has(it.id)) ||
      withImg.find((it) => !usedIds.has(it.id)) ||
      withImg.find((it) => it.featured) ||
      withImg[0];
    if (chosen) usedIds.add(chosen.id);
    return chosen;
  };

  const usedSubjSamples = new Set();
  const sortedSubjects = getSortedSubjects();
  const activeSubjects = [];
  const unusedSubjects = [];
  for (const s of sortedSubjects) {
    const list = subjItems.get(s.id) || [];
    if (list.length > 0) {
      activeSubjects.push({ ...s, count: list.length, sample: pickSample(list, usedSubjSamples) });
    } else {
      unusedSubjects.push(s);
    }
  }

  const usedAgeSamples = new Set();
  const activeAges = [];
  const unusedAges = [];
  for (const cls of state.taxonomy.ageClasses) {
    const list = ageItems.get(cls.code) || [];
    if (list.length > 0) {
      activeAges.push({ ...cls, count: list.length, sample: pickSample(list, usedAgeSamples) });
    } else {
      unusedAges.push(cls);
    }
  }

  const renderThumb = (sample, fallbackCode) =>
    sample
      ? `<span class="taxonomy-cat-thumb protected-media">
           <img src="${esc(sample.thumbSrc || sample.imageSrc)}" alt="" draggable="false" decoding="async" loading="lazy" />
           <span class="img-protect-shield" aria-hidden="true"></span>
         </span>`
      : `<span class="taxonomy-cat-thumb is-fallback mono">${esc(fallbackCode)}</span>`;

  return `
    <section class="taxonomy-section">
      <div class="taxonomy-tables-grid">
        <div class="taxonomy-col">
          <div class="taxonomy-col-head">
            <div class="taxonomy-col-pill">
              <h2 class="taxonomy-col-title">Subject &amp; Theme Classes</h2>
              <span class="taxonomy-col-badge is-emerald">${activeSubjects.length} active</span>
            </div>
            ${isCurator ? `<button type="button" class="btn btn-sm taxonomy-col-edit" data-open-tax-tab>Edit ✎</button>` : ''}
          </div>

          <div class="taxonomy-cat-list">
            ${activeSubjects
              .map(
                (s) => `
              <button class="taxonomy-cat-card" type="button" data-jump-subject="${esc(s.id)}">
                ${renderThumb(s.sample, `x${s.code}`)}
                <span class="taxonomy-cat-info">
                  <span class="taxonomy-cat-eyebrow">
                    <span class="taxonomy-cat-code">x${esc(s.code)}</span>
                  </span>
                  <span class="taxonomy-cat-name">${esc(s.label)}</span>
                </span>
                <span class="taxonomy-cat-right">
                  <span class="taxonomy-cat-count">${s.count} ${s.count === 1 ? 'work' : 'works'}</span>
                  <span class="taxonomy-cat-arrow" aria-hidden="true">↗</span>
                </span>
              </button>
            `
              )
              .join('')}
          </div>

          ${
            unusedSubjects.length
              ? `
            <div class="taxonomy-unused">
              <span class="taxonomy-unused-label">Unused classes</span>
              <div class="taxonomy-unused-pills">
                ${unusedSubjects
                  .map(
                    (s) => `
                  <span class="taxonomy-unused-pill">
                    <span class="mono">x${esc(s.code)}</span> ${esc(s.label)}
                  </span>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
              : ''
          }
        </div>

        <div class="taxonomy-col">
          <div class="taxonomy-col-head">
            <div class="taxonomy-col-pill">
              <h2 class="taxonomy-col-title">Age Volumes</h2>
              <span class="taxonomy-col-badge is-cyan">${activeAges.length} active</span>
            </div>
          </div>

          <div class="taxonomy-cat-list">
            ${activeAges
              .map(
                (cls) => `
              <button class="taxonomy-cat-card" type="button" data-jump-age="${cls.code}">
                ${renderThumb(cls.sample, cls.label)}
                <span class="taxonomy-cat-info">
                  <span class="taxonomy-cat-eyebrow">
                    <span class="taxonomy-cat-code">${esc(cls.label)}</span>
                    <span class="taxonomy-cat-sub">${esc(cls.range)}</span>
                  </span>
                  <span class="taxonomy-cat-name">${esc(cls.title)}</span>
                </span>
                <span class="taxonomy-cat-right">
                  <span class="taxonomy-cat-count">${cls.count} ${cls.count === 1 ? 'work' : 'works'}</span>
                  <span class="taxonomy-cat-arrow" aria-hidden="true">↗</span>
                </span>
              </button>
            `
              )
              .join('')}
          </div>

          ${
            unusedAges.length
              ? `
            <div class="taxonomy-unused">
              <span class="taxonomy-unused-label">Other age volumes (000–900)</span>
              <div class="taxonomy-unused-pills">
                ${unusedAges
                  .map(
                    (cls) => `
                  <span class="taxonomy-unused-pill" title="${esc(cls.title)}">
                    <span class="mono">${esc(cls.label)}</span> ${esc(cls.range)} · ${esc(cls.title)}
                  </span>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
              : ''
          }
        </div>
      </div>

      <div class="taxonomy-key-bar" aria-label="Archival call number key">
        <div class="taxonomy-key-top">
          <div class="taxonomy-key-main">
            <span class="taxonomy-key-badge">Call Key</span>
            <div class="taxonomy-key-code" aria-label="Example call number ${esc(specimen.call.full)}">
              <span class="tax-code-prefix">${esc(specimen.call.codePrefix)}</span>
              <span class="tax-code-chip is-age" title="Age volume (${esc(specimen.call.ageDigit)}00)">${esc(specimen.call.ageDigit)}</span>
              <span class="tax-code-chip is-subj" title="Subject class (x${esc(specimen.call.subjectCode)})">${esc(specimen.call.subjectCode)}</span>
              <span class="tax-code-sep">.</span>
              <span class="tax-code-chip is-date" title="Year &amp; month (YYMM)">${esc(specimen.call.cutter)}</span>
              <span class="tax-code-sep">-</span>
              <span class="tax-code-chip is-seq" title="Accession sequence">${esc(specimen.call.seq)}</span>
            </div>
            <span class="taxonomy-key-specimen">Specimen · ${esc(specimen.title)}</span>
          </div>
          <div class="taxonomy-key-actions">
            <span class="taxonomy-key-summary">${indexed.length} works · ${activeSubjects.length} themes · ${activeAges.length} ages</span>
            ${isCurator ? `<button id="open-taxonomy-editor-btn" class="btn btn-sm" type="button">Customize ✎</button>` : ''}
          </div>
        </div>

        <div class="taxonomy-key-legend">
          <span class="taxonomy-key-part">
            <span class="taxonomy-key-dot is-age" aria-hidden="true"></span>
            <span class="mono"><strong>${esc(specimen.call.ageDigit)}00</strong></span>
            <span>Age (${esc(specimen.age.label)})</span>
          </span>
          <span class="taxonomy-key-part">
            <span class="taxonomy-key-dot is-subj" aria-hidden="true"></span>
            <span class="mono"><strong>x${esc(specimen.call.subjectCode)}</strong></span>
            <span>Subject (${esc(specimen.call.subjectLabel)})</span>
          </span>
          <span class="taxonomy-key-part">
            <span class="taxonomy-key-dot is-date" aria-hidden="true"></span>
            <span class="mono"><strong>.${esc(specimen.call.cutter)}</strong></span>
            <span>Date (YYMM)</span>
          </span>
          <span class="taxonomy-key-part">
            <span class="taxonomy-key-dot is-seq" aria-hidden="true"></span>
            <span class="mono"><strong>-${esc(specimen.call.seq)}</strong></span>
            <span>Sequence #</span>
          </span>
        </div>
      </div>
    </section>
  `;
}

let timelineObserver = null;

function setActiveTimelineYear(year) {
  if (!year) return;
  document.querySelectorAll('.timeline-rail-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.railYear === year);
  });
  document.querySelectorAll('.timeline-year-section').forEach((sec) => {
    sec.classList.toggle('is-in-view', sec.dataset.timelineYear === year);
  });
}

function setupTimelineObserver() {
  if (timelineObserver) {
    timelineObserver.disconnect();
    timelineObserver = null;
  }
  if (state.view !== 'exhibition' || state.exhibitionLayout !== 'timeline') return;
  const sections = document.querySelectorAll('.timeline-year-section');
  if (sections.length < 2 || typeof IntersectionObserver === 'undefined') return;

  timelineObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length) {
        setActiveTimelineYear(visible[0].target.dataset.timelineYear);
      }
    },
    { rootMargin: '-18% 0px -58% 0px', threshold: 0 }
  );

  sections.forEach((sec) => timelineObserver.observe(sec));
}

function renderApp() {
  renderChrome();
  const mount = document.getElementById('app-view');

  if (state.loading) {
    renderCosmosDock([], []);
    mount.innerHTML = `<div class="empty-state"><p class="mono" style="font-size:0.8rem;">Loading The ${esc(state.profile.childName)} Archive…</p></div>`;
    return;
  }

  if (state.loadError) {
    renderCosmosDock([], []);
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
  const timelineYears =
    state.view === 'exhibition' && state.exhibitionLayout === 'timeline' ? getOrderedTimelineYears(items) : [];
  renderCosmosDock(items, timelineYears);

  if (state.view === 'exhibition') mount.innerHTML = renderExhibitionView(items);
  else if (state.view === 'index') mount.innerHTML = renderIndexView(items);
  else if (state.view === 'years') mount.innerHTML = renderYearsView(items);
  else if (state.view === 'taxonomy') mount.innerHTML = renderTaxonomyView();

  if ((state.view === 'exhibition' || state.view === 'years') && items.some((a) => Boolean(getArtworkModel3D(a)))) {
    ensureModelViewerLoaded().catch(() => {});
    if (state.lightboxId) setCard3DAutoRotate(false);
  }

  setupTimelineObserver();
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

  if (state.auth.error && state.auth.user) {
    body.innerHTML = `
      <div class="status-banner" style="border-color:var(--accent);color:var(--accent);">
        <strong>Database setup check needed:</strong> Signed in as <strong>${esc(state.auth.user.email)}</strong>, but checking <code>public.archive_curators</code> returned: ${esc(state.auth.error)}.
        Make sure you ran <code>supabase/schema.sql</code> in Supabase SQL Editor.
      </div>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
        <button id="auth-recheck-btn" class="btn btn-primary" type="button">Re-check access</button>
        <button id="auth-signout-noncurator" class="btn" type="button">Sign out</button>
      </div>
    `;
    return;
  }

  if (state.auth.notAllowlisted && state.auth.user) {
    const emailSql = `insert into public.archive_curators (email) values ('${state.auth.user.email}') on conflict (email) do nothing;`;
    body.innerHTML = `
      <div class="status-banner" style="border-color:var(--accent);">
        You’re signed in as <strong>${esc(state.auth.user.email)}</strong>, so your password worked! One last step: add this exact email to <code>public.archive_curators</code> in Supabase → <strong>SQL Editor</strong>:
        <pre class="mono" style="margin:0.65rem 0 0;padding:0.55rem;background:var(--bg);border:1px solid var(--rule);font-size:0.72rem;white-space:pre-wrap;word-break:break-all;user-select:all;">${esc(emailSql)}</pre>
      </div>
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
        <button id="auth-recheck-btn" class="btn btn-primary" type="button">I ran it — Re-check access</button>
        <button id="auth-copy-sql-btn" class="btn" type="button" data-copy-sql="${esc(emailSql)}">Copy SQL</button>
        <button id="auth-signout-noncurator" class="btn btn-ghost" type="button">Sign out</button>
      </div>
    `;
    return;
  }

  body.innerHTML = `
    <p style="margin:0;font-size:0.86rem;color:var(--ink-secondary);">
      Public visitors can browse freely. Sign in with your curator email to upload new artworks, inspect EXIF metadata, edit notes, or customize taxonomy classes.
    </p>

    <div class="segmented" style="align-self:flex-start;">
      <button type="button" data-auth-tab="password" class="${state.authTab === 'password' ? 'is-active' : ''}">Password</button>
      <button type="button" data-auth-tab="magic" class="${state.authTab === 'magic' ? 'is-active' : ''}">Magic Link</button>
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

function switchDepositTab(tab) {
  const next = tab === 'drive' ? 'drive' : 'files';
  state.depositTab = next;
  document.getElementById('deposit-tab-files').classList.toggle('is-active', next === 'files');
  document.getElementById('deposit-tab-drive').classList.toggle('is-active', next === 'drive');
  document.getElementById('deposit-panel-files').hidden = next !== 'files';
  document.getElementById('deposit-panel-drive').hidden = next !== 'drive';
  document.getElementById('deposit-files-footer').hidden = next !== 'files';

  if (next === 'files') {
    renderDepositBackdropBar();
    renderIntakeQueue();
  } else {
    renderDrivePanel();
    if (!state.driveScanned && !state.driveLoading) {
      scanDriveFolder();
    }
  }
}

function openDepositDrawer(tab = 'files') {
  if (!state.auth.isCurator) return openAuthModal();
  const targetTab = tab === 'drive' ? 'drive' : 'files';
  const el = document.getElementById('deposit-overlay');
  el.classList.add('is-open');
  el.setAttribute('aria-hidden', 'false');
  switchDepositTab(targetTab);
}

function closeDepositDrawer() {
  const el = document.getElementById('deposit-overlay');
  el.classList.remove('is-open');
  el.setAttribute('aria-hidden', 'true');
}

function renderFrameSwatchStrip({ activeId = 'none', attrName = 'data-deposit-frame', disabled = false } = {}) {
  const safeActive = getStudioFrameConfig(activeId).id;
  return `
    <div class="frame-picker-block">
      <span class="mono backdrop-flatness-label">MATTE, BORDER OR FRAME</span>
      <div class="frame-swatch-strip" role="radiogroup" aria-label="Choose matte, border, or frame">
        ${STUDIO_FRAMES.map(
          (fr) => `
          <button
            type="button"
            class="frame-swatch-pill ${safeActive === fr.id ? 'is-active' : ''}"
            ${attrName}="${esc(fr.id)}"
            role="radio"
            aria-checked="${safeActive === fr.id ? 'true' : 'false'}"
            title="${esc(fr.desc)}"
            ${disabled ? 'disabled' : ''}
          >
            <span class="frame-swatch-icon is-frame-${esc(fr.id)}" aria-hidden="true"></span>
            <span>${esc(fr.shortLabel)}</span>
          </button>
        `
        ).join('')}
      </div>
    </div>
  `;
}

function renderDepositBackdropBar() {
  const mount = document.getElementById('deposit-backdrop-bar');
  if (!mount) return;
  const prefs = state.backdropPrefs;
  const activeCfg = getStudioBackdropConfig(prefs.backdrop);
  const activeFlatness = getPaperFlatnessConfig(prefs.paperFlatness);
  const activeSensitivity = getCutoutSensitivityConfig(prefs.cutoutSensitivity);
  const activeFrame = getStudioFrameConfig(prefs.frame);
  const anyBusy = state.intakeQueue.some((q) => q.studioBusy);
  const queuedNeedsApply = state.intakeQueue.some(
    (q) =>
      q.previewable &&
      (!q.studio?.backdropMode ||
        q.studio.backdropMode === 'original' ||
        q.studio.backdrop !== prefs.backdrop ||
        q.studio.backdropMode !== prefs.mode ||
        (q.studio.paperFlatness || 'natural') !== activeFlatness.id ||
        (q.studio.cutoutSensitivity || 'high') !== activeSensitivity.id ||
        (q.studio.frame || 'none') !== activeFrame.id)
  );

  mount.innerHTML = `
    <div class="deposit-backdrop-card">
      <div class="deposit-backdrop-head">
        <div class="deposit-backdrop-title-group">
          <span class="mono edit-acquisition-label">UNIFORM STUDIO BACKDROP &amp; FRAMING</span>
          <span class="deposit-backdrop-sub">Cleans up backgrounds (tuned for white paper on white backgrounds) — then dress with a matte, border, or gallery frame</span>
        </div>
        <button
          type="button"
          class="studio-action-pill ${prefs.autoApply ? 'is-highlight' : ''}"
          data-deposit-toggle-auto-backdrop
          aria-pressed="${prefs.autoApply ? 'true' : 'false'}"
        >
          ${prefs.autoApply ? '✓ Auto on Upload' : 'Auto: Off'}
        </button>
      </div>

      <div class="backdrop-swatch-strip" role="radiogroup" aria-label="Uniform studio backdrop color">
        ${STUDIO_BACKDROPS.map(
          (b) => `
          <button
            type="button"
            class="backdrop-swatch-pill ${prefs.backdrop === b.id ? 'is-active' : ''}"
            data-deposit-backdrop="${esc(b.id)}"
            role="radio"
            aria-checked="${prefs.backdrop === b.id ? 'true' : 'false'}"
            title="${esc(b.desc)}"
            ${anyBusy ? 'disabled' : ''}
          >
            <span class="backdrop-swatch-dot" style="background:linear-gradient(180deg, ${esc(b.top)}, ${esc(b.bottom)});"></span>
            <span>${esc(b.label)}</span>
          </button>
        `
        ).join('')}
      </div>

      ${renderFrameSwatchStrip({ activeId: activeFrame.id, attrName: 'data-deposit-frame', disabled: anyBusy })}

      <div class="deposit-backdrop-foot">
        <div class="backdrop-mode-toggle" role="radiogroup" aria-label="Backdrop framing mode">
          ${STUDIO_BACKDROP_MODES.map(
            (m) => `
            <button
              type="button"
              class="backdrop-mode-pill ${prefs.mode === m.id ? 'is-active' : ''}"
              data-deposit-backdrop-mode="${esc(m.id)}"
              role="radio"
              aria-checked="${prefs.mode === m.id ? 'true' : 'false'}"
              title="${esc(m.desc)}"
              ${anyBusy ? 'disabled' : ''}
            >${m.id === 'ai-cutout' ? '✦ ' : '▢ '}${esc(m.label)}</button>
          `
          ).join('')}
        </div>
        <div class="backdrop-flatness-group" role="radiogroup" aria-label="AI cutout edge sensitivity">
          <span class="mono backdrop-flatness-label">AI EDGE</span>
          <div class="backdrop-mode-toggle">
            ${STUDIO_CUTOUT_SENSITIVITY.map(
              (cs) => `
              <button
                type="button"
                class="backdrop-mode-pill ${activeSensitivity.id === cs.id ? 'is-active' : ''}"
                data-deposit-cutout-sensitivity="${esc(cs.id)}"
                role="radio"
                aria-checked="${activeSensitivity.id === cs.id ? 'true' : 'false'}"
                title="${esc(cs.desc)}"
                ${anyBusy ? 'disabled' : ''}
              >${esc(cs.shortLabel)}</button>
            `
            ).join('')}
          </div>
        </div>
        <div class="backdrop-flatness-group" role="radiogroup" aria-label="Paper lighting flatness and texture">
          <span class="mono backdrop-flatness-label">PAPER LIGHT</span>
          <div class="backdrop-mode-toggle">
            ${STUDIO_PAPER_FLATNESS.map(
              (f) => `
              <button
                type="button"
                class="backdrop-mode-pill ${activeFlatness.id === f.id ? 'is-active' : ''}"
                data-deposit-paper-flatness="${esc(f.id)}"
                role="radio"
                aria-checked="${activeFlatness.id === f.id ? 'true' : 'false'}"
                title="${esc(f.desc)}"
                ${anyBusy ? 'disabled' : ''}
              >${esc(f.shortLabel)}</button>
            `
            ).join('')}
          </div>
        </div>
        ${
          queuedNeedsApply
            ? `<button type="button" class="studio-action-pill is-highlight" data-deposit-apply-all-backdrop ${anyBusy ? 'disabled' : ''}>
                 ✦ Apply ${esc(activeCfg.shortLabel)}${activeFrame.id !== 'none' ? ` + ${esc(activeFrame.shortLabel)}` : ''} to All (${state.intakeQueue.length})
               </button>`
            : ''
        }
      </div>
    </div>
  `;
}

async function applyStudioBackdropToAllQueued({ mode, backdrop, paperFlatness, cutoutSensitivity, frame, forceAll = false } = {}) {
  const targetMode = mode || state.backdropPrefs.mode;
  const targetBackdrop = backdrop || state.backdropPrefs.backdrop;
  const targetFlatness = paperFlatness || state.backdropPrefs.paperFlatness || 'natural';
  const targetSensitivity = cutoutSensitivity || state.backdropPrefs.cutoutSensitivity || 'high';
  const targetFrame = frame || state.backdropPrefs.frame || 'none';
  for (const item of state.intakeQueue) {
    if (!item.previewable) continue;
    const curMode = item.studio?.backdropMode || 'original';
    if (!forceAll && curMode === 'original') continue;
    if ((item.cutoutSensitivity || 'high') !== targetSensitivity) {
      item.cutoutBlob = null;
      item.cutoutGuideBoosted = false;
    }
    item.studio = {
      ...(item.studio || { preset: 'museum', autoPolished: true, rotate90: 0, trim: 0 }),
      backdropMode: forceAll ? targetMode : curMode,
      backdrop: targetBackdrop,
      paperFlatness: targetFlatness,
      cutoutSensitivity: targetSensitivity,
      frame: targetFrame,
      autoPolished: true,
    };
    await rebuildIntakeVisuals(item);
  }
}

async function rebuildIntakeVisuals(item) {
  if (!item || !item.previewable) return;
  const s = item.studio || {
    preset: 'museum',
    autoPolished: false,
    rotate90: 0,
    trim: 0,
    backdropMode: 'original',
    backdrop: state.backdropPrefs.backdrop,
    paperFlatness: state.backdropPrefs.paperFlatness || 'natural',
    cutoutSensitivity: state.backdropPrefs.cutoutSensitivity || 'high',
    frame: state.backdropPrefs.frame || 'none',
  };
  const mode = s.backdropMode || 'original';
  const backdropId = s.backdrop || state.backdropPrefs.backdrop || 'gallery';
  const paperFlatness = s.paperFlatness || state.backdropPrefs.paperFlatness || 'natural';
  const cutoutSensitivity = s.cutoutSensitivity || state.backdropPrefs.cutoutSensitivity || 'high';
  const frameId = s.frame || state.backdropPrefs.frame || 'none';
  const backdropCfg = getStudioBackdropConfig(backdropId);
  const sensCfg = getCutoutSensitivityConfig(cutoutSensitivity);
  const frameCfg = getStudioFrameConfig(frameId);

  if (item.cutoutBlob && item.cutoutSensitivity && item.cutoutSensitivity !== sensCfg.id) {
    item.cutoutBlob = null;
    item.cutoutGuideBoosted = false;
  }

  item.studioBusy = true;
  item.backdropError = null;
  item.backdropNote = '';
  item.backdropStatus =
    mode === 'ai-cutout' && !item.cutoutBlob
      ? `Isolating artwork (${sensCfg.shortLabel} edge) & setting ${backdropCfg.label}${frameCfg.id !== 'none' ? ` + ${frameCfg.shortLabel}` : ''}…`
      : mode !== 'original'
      ? `Applying ${backdropCfg.label}${frameCfg.id !== 'none' ? ` + ${frameCfg.shortLabel}` : ''}…`
      : '';
  renderDepositBackdropBar();
  renderIntakeQueue();

  try {
    const rawSrc = item.origFile || item.rawVisuals?.imageSrc || item.imageSrc;

    if (mode === 'ai-cutout' || mode === 'museum-mat') {
      let effectiveMode = mode;
      let cutoutSource = rawSrc;
      let guideBoosted = Boolean(item.cutoutGuideBoosted);

      if (effectiveMode === 'ai-cutout') {
        if (!item.cutoutBlob) {
          try {
            const prepared = await prepareImageForBackdropApi(rawSrc, 1600, { sensitivity: sensCfg.id });
            const { blob } = await requestStudioCutoutBlob(prepared.imageUrl, { sensitivity: sensCfg.id });
            item.cutoutBlob = blob;
            item.cutoutSensitivity = sensCfg.id;
            item.cutoutGuideBoosted = Boolean(prepared.guideBoosted);
            guideBoosted = item.cutoutGuideBoosted;
          } catch (cutErr) {
            if (cutErr?.code === 'API_UNAVAILABLE' || cutErr?.code === 'MISSING_FAL_KEY') {
              effectiveMode = 'museum-mat';
              s.backdropMode = 'museum-mat';
              item.backdropError = cutErr.message;
            } else {
              throw cutErr;
            }
          }
        }
        if (effectiveMode === 'ai-cutout' && item.cutoutBlob) {
          cutoutSource = item.cutoutBlob;
        }
      }

      let out;
      try {
        out = await compositeArtworkOnBackdrop(cutoutSource, {
          mode: effectiveMode,
          originalSource: rawSrc,
          guideBoosted: effectiveMode === 'ai-cutout' ? guideBoosted : false,
          sensitivity: sensCfg.id,
          backdrop: backdropId,
          paperFlatness,
          frame: frameId,
          autoBalance: s.autoPolished !== false,
          rotate90: s.rotate90 || 0,
          trim: s.trim || 0,
          shadow: true,
        });
      } catch (compErr) {
        if (compErr?.code === 'EMPTY_CUTOUT') {
          s.backdropMode = 'museum-mat';
          item.backdropError = compErr.message;
          out = await compositeArtworkOnBackdrop(rawSrc, {
            mode: 'museum-mat',
            originalSource: rawSrc,
            guideBoosted: false,
            sensitivity: sensCfg.id,
            backdrop: backdropId,
            paperFlatness,
            frame: frameId,
            autoBalance: s.autoPolished !== false,
            rotate90: s.rotate90 || 0,
            trim: s.trim || 0,
            shadow: true,
          });
        } else {
          throw compErr;
        }
      }

      if (out.paperProtected && out.protectionNote) {
        item.backdropNote = out.protectionNote;
      }
      s.paperFlatness = out.paperFlatness || paperFlatness;
      s.cutoutSensitivity = out.cutoutSensitivity || sensCfg.id;
      s.frame = out.frame || frameId;
      item.imageSrc = out.dataUrl;
      item.thumbDataUrl = out.thumbDataUrl;
      item.fullBlob = out.fullBlob;
      item.thumbBlob = out.thumbBlob;
      item.metadata.width = out.width;
      item.metadata.height = out.height;
      // Extract palette strictly from the foreground artwork so uniform backdrop colors don't dominate dots
      const palCanvas = out.fgCanvas || out.canvas;
      if (palCanvas) {
        const pal = extractPigmentPalette(palCanvas, 5);
        if (pal.length) item.palette = pal;
      }
    } else if (!s.autoPolished && !s.rotate90 && !s.trim && item.rawVisuals) {
      item.imageSrc = item.rawVisuals.imageSrc;
      item.thumbDataUrl = item.rawVisuals.thumbDataUrl;
      item.fullBlob = item.rawVisuals.fullBlob;
      item.thumbBlob = item.rawVisuals.thumbBlob;
      item.palette = item.rawVisuals.palette;
      item.metadata.width = item.rawVisuals.width;
      item.metadata.height = item.rawVisuals.height;
    } else {
      const out = await runStudioPolishOnImage(rawSrc, {
        autoBalance: Boolean(s.autoPolished),
        rotate90: s.rotate90 || 0,
        trim: s.trim || 0,
      });
      item.imageSrc = out.dataUrl;
      item.thumbDataUrl = out.thumbDataUrl;
      item.fullBlob = out.fullBlob;
      item.thumbBlob = out.thumbBlob;
      item.metadata.width = out.width;
      item.metadata.height = out.height;
      if (out.canvas) {
        const pal = extractPigmentPalette(out.canvas, 5);
        if (pal.length) item.palette = pal;
      }
    }

    // Keep attached 3D angles cohesively studio-balanced when Auto Studio Polish is toggled
    if (Array.isArray(item.angles) && item.angles.length) {
      for (const ang of item.angles) {
        if (Boolean(ang.autoPolished) === Boolean(s.autoPolished)) continue;
        if (!s.autoPolished && ang.rawVisuals) {
          ang.imageSrc = ang.rawVisuals.imageSrc;
          ang.thumbDataUrl = ang.rawVisuals.thumbDataUrl;
          ang.fullBlob = ang.rawVisuals.fullBlob;
          ang.thumbBlob = ang.rawVisuals.thumbBlob;
          ang.autoPolished = false;
        } else if (ang.origFile || ang.rawVisuals?.imageSrc) {
          const out = await runStudioPolishOnImage(ang.origFile || ang.rawVisuals.imageSrc, {
            autoBalance: Boolean(s.autoPolished),
            rotate90: 0,
            trim: s.trim || 0,
          });
          ang.imageSrc = out.dataUrl;
          ang.thumbDataUrl = out.thumbDataUrl;
          ang.fullBlob = out.fullBlob;
          ang.thumbBlob = out.thumbBlob;
          ang.autoPolished = Boolean(s.autoPolished);
        }
      }
    }
  } catch (err) {
    item.backdropError = err?.message || 'Could not apply studio backdrop to this image.';
    showToast(item.backdropError);
  } finally {
    item.studioBusy = false;
    item.backdropStatus = '';
    renderDepositBackdropBar();
    renderIntakeQueue();
  }
}

async function addAnglesToIntakeItem(queueId, fileList) {
  const item = state.intakeQueue.find((x) => x.queueId === queueId);
  if (!item) return;
  const files = Array.from(fileList || []).filter(
    (f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|avif|gif)$/i.test(f.name)
  );
  if (!files.length) return;

  item.studioBusy = true;
  renderIntakeQueue();
  const autoPol = Boolean(item.studio?.autoPolished);
  const trimPct = Number(item.studio?.trim || 0);

  try {
    for (const file of files) {
      const visuals = await processImageVisuals(file, 2000, 640);
      if (!visuals.previewable) continue;
      const rawVisuals = {
        imageSrc: visuals.dataUrl,
        thumbDataUrl: visuals.thumbDataUrl,
        fullBlob: visuals.fullBlob,
        thumbBlob: visuals.thumbBlob,
      };
      let finalVis = rawVisuals;
      if (autoPol || trimPct > 0) {
        const polished = await runStudioPolishOnImage(file, { autoBalance: autoPol, trim: trimPct });
        finalVis = {
          imageSrc: polished.dataUrl,
          thumbDataUrl: polished.thumbDataUrl,
          fullBlob: polished.fullBlob,
          thumbBlob: polished.thumbBlob,
        };
      }
      if (!Array.isArray(item.angles)) item.angles = [];
      item.angles.push({
        id: uid('ang'),
        label: `Angle ${item.angles.length + 2}`,
        origFile: file,
        rawVisuals,
        autoPolished: autoPol,
        ...finalVis,
      });
    }
    if (item.medium === 'Tempera & Acrylic') item.medium = 'Clay & 3D Object';
    showToast(`Added ${files.length} 3D ${files.length === 1 ? 'angle' : 'angles'} — ready for 360° rotation.`);
  } catch (err) {
    showToast(err?.message || 'Could not load extra 3D angles.');
  } finally {
    item.studioBusy = false;
    renderIntakeQueue();
  }
}

function combineIntakeQueueInto3D() {
  if (state.intakeQueue.length < 2) return;
  const [primary, ...rest] = state.intakeQueue;
  if (!Array.isArray(primary.angles)) primary.angles = [];
  for (const r of rest) {
    if (r.previewable && r.imageSrc) {
      primary.angles.push({
        id: uid('ang'),
        label: `Angle ${primary.angles.length + 2}`,
        origFile: r.origFile || null,
        rawVisuals: r.rawVisuals || {
          imageSrc: r.imageSrc,
          thumbDataUrl: r.thumbDataUrl,
          fullBlob: r.fullBlob,
          thumbBlob: r.thumbBlob,
        },
        autoPolished: Boolean(r.studio?.autoPolished),
        imageSrc: r.imageSrc,
        thumbDataUrl: r.thumbDataUrl,
        fullBlob: r.fullBlob,
        thumbBlob: r.thumbBlob,
      });
    }
    if (Array.isArray(r.angles) && r.angles.length) {
      for (const a of r.angles) {
        primary.angles.push({ ...a, label: `Angle ${primary.angles.length + 2}` });
      }
    }
  }
  if (primary.medium === 'Tempera & Acrylic') primary.medium = 'Clay & 3D Object';
  state.intakeQueue = [primary];
  renderDepositBackdropBar();
  renderIntakeQueue();
  showToast(`Combined ${1 + primary.angles.length} angles into one rotatable 360° piece.`);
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
  const prefs = state.backdropPrefs;
  const addedItems = [];

  for (const file of files) {
    const ab = await file.arrayBuffer();
    const meta = parseImageBuffer(ab, file.name, file.lastModified, file.type);
    const visuals = await processImageVisuals(file, 2000, 640);
    const width = visuals.naturalWidth || meta.width;
    const height = visuals.naturalHeight || meta.height;

    const queuedItem = {
      queueId: uid('q'),
      title: suggestTitle(file.name, meta.date, meta.embeddedTitle),
      date: meta.date,
      time: meta.time,
      subject: defaultSubj,
      medium: 'Tempera & Acrylic',
      paper: '',
      customPrice: '',
      customSold: 'available',
      story: meta.embeddedDescription || '',
      tagsText: '',
      origFile: file,
      rawVisuals: {
        imageSrc: visuals.dataUrl,
        thumbDataUrl: visuals.thumbDataUrl,
        fullBlob: visuals.fullBlob,
        thumbBlob: visuals.thumbBlob,
        palette: visuals.palette,
        width,
        height,
      },
      cutoutBlob: null,
      imageSrc: visuals.dataUrl,
      thumbDataUrl: visuals.thumbDataUrl,
      fullBlob: visuals.fullBlob,
      thumbBlob: visuals.thumbBlob,
      previewable: visuals.previewable,
      palette: visuals.palette,
      studio: {
        preset: 'museum',
        autoPolished: Boolean(prefs.autoApply),
        rotate90: 0,
        trim: 0,
        backdropMode: prefs.autoApply ? prefs.mode : 'original',
        backdrop: prefs.backdrop,
        paperFlatness: prefs.paperFlatness || 'natural',
        cutoutSensitivity: prefs.cutoutSensitivity || 'high',
        frame: prefs.frame || 'none',
      },
      studioBusy: false,
      backdropStatus: '',
      backdropError: null,
      backdropNote: '',
      angles: [],
      showRaw: false,
      metadata: {
        ...meta,
        width,
        height,
      },
    };
    state.intakeQueue.push(queuedItem);
    addedItems.push(queuedItem);
  }

  renderDepositBackdropBar();
  renderIntakeQueue();

  if (prefs.autoApply) {
    for (const item of addedItems) {
      if (item.previewable && state.intakeQueue.includes(item)) {
        await rebuildIntakeVisuals(item);
      }
    }
    const cfg = getStudioBackdropConfig(prefs.backdrop);
    showToast(`Applied ${cfg.label} studio backdrop to ${addedItems.length} ${addedItems.length === 1 ? 'upload' : 'uploads'}.`);
  } else {
    showToast(`Examined ${files.length} ${files.length === 1 ? 'image' : 'images'} — review dates, studio backdrop & 3D angles.`);
  }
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

  const anyStudioBusy = state.intakeQueue.some((q) => q.studioBusy);
  clearBtn.hidden = state.publishing || anyStudioBusy;
  commitBtn.disabled = state.publishing || anyStudioBusy;
  const actionVerb = isCloudConfigured ? 'Publish' : 'Catalog';
  commitBtn.textContent = state.publishing
    ? 'Uploading…'
    : anyStudioBusy
    ? 'Preparing Studio Backdrop…'
    : state.intakeQueue.length === 1
    ? `${actionVerb} 1 Artwork`
    : `${actionVerb} ${state.intakeQueue.length} Artworks`;
  if (!state.publishing) {
    statusEl.textContent = anyStudioBusy
      ? 'Preparing uniform studio backdrop…'
      : `${state.intakeQueue.length} queued · live ${state.taxonomy.codePrefix} call numbers assigned`;
  }

  const subjects = getSortedSubjects();
  const assignedPrefixes = [];

  const combineBanner =
    state.intakeQueue.length >= 2
      ? `
        <div class="intake-combine-banner">
          <div>
            <strong>Uploading multiple angles of a 3D piece?</strong>
            <span>Merge all ${state.intakeQueue.length} queued photos into one interactive 360° rotatable artwork.</span>
          </div>
          <button id="combine-3d-queue-btn" class="btn btn-sm is-cyan-cta" type="button">↻ Combine into 360° piece</button>
        </div>
      `
      : '';

  container.innerHTML =
    combineBanner +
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

        const studio = item.studio || {
          preset: 'museum',
          autoPolished: false,
          rotate90: 0,
          trim: 0,
          backdropMode: 'original',
          backdrop: state.backdropPrefs.backdrop,
        };
        const bMode = studio.backdropMode || 'original';
        const bCfg = getStudioBackdropConfig(studio.backdrop || state.backdropPrefs.backdrop);
        const fCfg = getStudioFrameConfig(studio.frame || state.backdropPrefs.frame);
        const studioCss = getStudioImageStyle({ preset: studio.preset }).cssText;
        const angles = Array.isArray(item.angles) ? item.angles : [];
        const totalAngles = 1 + angles.length;

        const thumbHtml = item.previewable
          ? `<div class="intake-thumb-wrap">
               <img class="intake-thumb studio-plate-img" style="${esc(studioCss)}" src="${esc(item.thumbDataUrl || item.imageSrc)}" alt="" />
               ${totalAngles > 1 ? `<span class="badge-360 is-mini">↻ ${totalAngles}</span>` : ''}
             </div>`
          : `<div class="intake-thumb" style="display:flex;align-items:center;justify-content:center;font-family:var(--font-mono);font-size:0.68rem;text-align:center;padding:0.4rem;color:var(--ink-muted);">${esc(item.metadata.container)}<br/>EXIF Read</div>`;

        const studioBarHtml = item.previewable
          ? `
            <div class="intake-studio-box">
              <div class="intake-studio-head">
                <span class="mono edit-acquisition-label">
                  STUDIO &amp; FRAMING${bMode !== 'original' ? ` · ${esc(bCfg.shortLabel.toUpperCase())}${fCfg.id !== 'none' ? ` · ${esc(fCfg.shortLabel.toUpperCase())}` : ''}` : ''}
                </span>
                <div class="intake-studio-actions">
                  <button
                    type="button"
                    class="studio-action-pill ${bMode === 'ai-cutout' ? 'is-highlight' : ''}"
                    data-q-backdrop-mode="${esc(item.queueId)}"
                    data-mode="ai-cutout"
                    ${item.studioBusy ? 'disabled' : ''}
                    title="Removes tables & walls cleanly — automatically protects textured paper drawings from clipping"
                  >✦ Smart Cutout</button>
                  <button
                    type="button"
                    class="studio-action-pill ${bMode === 'museum-mat' ? 'is-highlight' : ''}"
                    data-q-backdrop-mode="${esc(item.queueId)}"
                    data-mode="museum-mat"
                    ${item.studioBusy ? 'disabled' : ''}
                    title="Keeps full textured paper sheet 100% intact, evens lighting & mounts on uniform backdrop"
                  >▢ Paper &amp; Mat</button>
                  <button
                    type="button"
                    class="studio-action-pill ${bMode === 'original' ? 'is-active' : ''}"
                    data-q-backdrop-mode="${esc(item.queueId)}"
                    data-mode="original"
                    ${item.studioBusy ? 'disabled' : ''}
                    title="Use original un-matted camera photo"
                  >Original</button>
                </div>
              </div>
              ${
                item.studioBusy && item.backdropStatus
                  ? `<div class="model3d-progress-bar">
                       <span class="model3d-spinner" aria-hidden="true"></span>
                       <span>${esc(item.backdropStatus)}</span>
                     </div>`
                  : ''
              }
              ${
                item.backdropError && !item.studioBusy
                  ? `<div class="backdrop-note-chip">${esc(item.backdropError)}</div>`
                  : item.backdropNote && !item.studioBusy
                  ? `<div class="backdrop-note-chip is-info">✓ ${esc(item.backdropNote)}</div>`
                  : ''
              }
              <div class="intake-studio-actions">
                <button
                  type="button"
                  class="studio-action-pill ${studio.autoPolished ? 'is-active' : ''}"
                  data-q-polish="${esc(item.queueId)}"
                  ${item.studioBusy ? 'disabled' : ''}
                  title="Auto white-balance, brighten paper & level contrast"
                >${item.studioBusy ? 'Working…' : studio.autoPolished ? '✦ Auto-Polished' : '✦ Auto Polish'}</button>
                <button
                  type="button"
                  class="studio-action-pill"
                  data-q-rotate="${esc(item.queueId)}"
                  ${item.studioBusy ? 'disabled' : ''}
                  title="Rotate 90° clockwise"
                >↻ 90°</button>
                ${
                  bMode !== 'ai-cutout'
                    ? `<button
                         type="button"
                         class="studio-action-pill ${studio.trim > 0 ? 'is-active' : ''}"
                         data-q-trim="${esc(item.queueId)}"
                         ${item.studioBusy ? 'disabled' : ''}
                         title="Cycle edge trim crop to remove messy table borders"
                       >Trim ${studio.trim || 0}%</button>`
                    : ''
                }
              </div>
              <div class="studio-preset-strip">
                ${STUDIO_PRESETS.map(
                  (p) => `
                  <button
                    type="button"
                    class="studio-preset-pill ${studio.preset === p.id ? 'is-active' : ''}"
                    data-q-preset="${esc(item.queueId)}"
                    data-preset-id="${esc(p.id)}"
                    title="${esc(p.desc)}"
                  >${esc(p.label)}</button>
                `
                ).join('')}
              </div>
            </div>
          `
          : '';

        const anglesBoxHtml = `
          <div class="intake-angles-box">
            <div class="intake-studio-head">
              <span class="mono edit-acquisition-label">3D MODEL &amp; ANGLES · ${item.model3dFile ? '3D .GLB ATTACHED' : totalAngles > 1 ? `${totalAngles} ANGLES (360°)` : 'SINGLE VIEW'}</span>
              <div class="intake-studio-actions">
                <label class="studio-action-pill is-file-trigger">
                  + Add 3D Angles
                  <input type="file" class="sr-only" multiple accept="image/*,.heic,.heif" data-q-add-angles="${esc(item.queueId)}" />
                </label>
                <label class="studio-action-pill is-file-trigger ${item.model3dFile ? 'is-active' : ''}" title="Attach an iPhone Scaniverse / Polycam .glb 3D model">
                  ${item.model3dFile ? '◇ .glb Attached' : '↑ Attach .glb'}
                  <input type="file" class="sr-only" accept=".glb,model/gltf-binary" data-q-add-glb="${esc(item.queueId)}" />
                </label>
              </div>
            </div>
            ${
              item.model3dFile
                ? `<div class="model3d-attached-chip">
                     <span class="mono">◇ ${esc(item.model3dFile.name)} (${esc(formatFileSize(item.model3dFile.size || 0))})</span>
                     <button type="button" class="editorial-link" style="font-size:0.7rem;" data-q-clear-glb="${esc(item.queueId)}">Remove</button>
                   </div>`
                : ''
            }
            ${
              angles.length
                ? `
              <div class="angle-filmstrip">
                <div class="angle-chip is-cover">
                  <img src="${esc(item.thumbDataUrl || item.imageSrc)}" alt="Cover angle" />
                  <span class="angle-chip-num">1</span>
                </div>
                ${angles
                  .map(
                    (a, aIdx) => `
                  <div class="angle-chip">
                    <img src="${esc(a.thumbDataUrl || a.imageSrc)}" alt="Angle ${aIdx + 2}" />
                    <span class="angle-chip-num">${aIdx + 2}</span>
                    <div class="angle-chip-ctrls">
                      ${aIdx > 0 ? `<button type="button" data-q-move-angle="${esc(item.queueId)}" data-angle-idx="${aIdx}" data-dir="-1" title="Move earlier">‹</button>` : ''}
                      ${aIdx < angles.length - 1 ? `<button type="button" data-q-move-angle="${esc(item.queueId)}" data-angle-idx="${aIdx}" data-dir="1" title="Move later">›</button>` : ''}
                      <button type="button" data-q-del-angle="${esc(item.queueId)}" data-angle-idx="${aIdx}" title="Remove angle">✕</button>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            `
                : `<p class="edit-acquisition-hint">Upload extra photos walked around a 3D piece (then generate a 3D model in 1 click after publishing), or attach a .glb scan from Scaniverse / Polycam.</p>`
            }
          </div>
        `;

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

            ${studioBarHtml}
            ${anglesBoxHtml}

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
              <div class="field">
                <label>Price (USD, optional)</label>
                <div class="price-input-wrap">
                  <span class="price-prefix" aria-hidden="true">$</span>
                  <input
                    class="input mono"
                    type="text"
                    inputmode="numeric"
                    data-q-field="customPrice"
                    data-qid="${esc(item.queueId)}"
                    value="${esc(item.customPrice || '')}"
                    placeholder="Auto (2,000–37,000)"
                  />
                </div>
              </div>
              <div class="field">
                <label>Availability</label>
                <select class="select" data-q-field="customSold" data-qid="${esc(item.queueId)}">
                  <option value="available" ${(item.customSold || 'available') === 'available' ? 'selected' : ''}>Available for Sale</option>
                  <option value="sold" ${item.customSold === 'sold' ? 'selected' : ''}>Sold (Private Collection)</option>
                  <option value="auto" ${item.customSold === 'auto' ? 'selected' : ''}>Auto</option>
                </select>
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

  for (const q of state.intakeQueue) {
    const parsedPrice = parseUsdPriceInput(q.customPrice || '');
    if (!parsedPrice.valid) {
      showToast(`Invalid price "${q.customPrice}" on "${q.title || 'Untitled'}". Enter a whole dollar amount like 2,500.`);
      return;
    }
  }

  state.publishing = true;
  const total = state.intakeQueue.length;
  renderIntakeQueue();

  const statusEl = document.getElementById('intake-status');
  let published = 0;

  try {
    for (let i = 0; i < state.intakeQueue.length; i += 1) {
      const q = state.intakeQueue[i];
      const parsedPrice = parseUsdPriceInput(q.customPrice || '');
      const soldChoice = q.customSold || 'available';
      const angleCount = Array.isArray(q.angles) ? q.angles.length : 0;
      statusEl.textContent = isCloudConfigured
        ? `Uploading ${i + 1} of ${total}${angleCount ? ` (+${angleCount} 3D angles)` : ''} to cloud storage…`
        : `Saving ${i + 1} of ${total}…`;

      const hasBackdrop = Boolean(q.studio?.backdropMode && q.studio.backdropMode !== 'original');
      const studioMeta =
        q.studio && (q.studio.preset !== 'museum' || q.studio.autoPolished || hasBackdrop)
          ? {
              preset: q.studio.preset || 'museum',
              autoPolished: Boolean(q.studio.autoPolished),
              ...(hasBackdrop
                ? {
                    backdrop: q.studio.backdrop || state.backdropPrefs.backdrop,
                    backdropMode: q.studio.backdropMode,
                    paperFlatness: q.studio.paperFlatness || state.backdropPrefs.paperFlatness || 'natural',
                    cutoutSensitivity: q.studio.cutoutSensitivity || state.backdropPrefs.cutoutSensitivity || 'high',
                    frame: q.studio.frame || state.backdropPrefs.frame || 'none',
                  }
                : {}),
            }
          : null;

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
          originalFullBlob: hasBackdrop ? q.rawVisuals?.fullBlob || null : null,
          originalImageSrc: hasBackdrop ? q.rawVisuals?.imageSrc || null : null,
          originalThumbSrc: hasBackdrop ? q.rawVisuals?.thumbDataUrl || null : null,
          angles: q.angles || [],
          model3dFile: q.model3dFile || null,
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
            fileSize: q.metadata.fileSize || null,
            fileSizeLabel: q.metadata.fileSizeLabel,
            colorSpace: q.metadata.colorSpace,
            orientation: q.metadata.orientation,
            gps: q.metadata.gps,
            ...(studioMeta ? { studio: studioMeta } : {}),
            ...(parsedPrice.value !== null ? { customPrice: parsedPrice.value } : {}),
            ...(soldChoice === 'sold' ? { customSold: true } : soldChoice === 'available' ? { customSold: false } : {}),
            ...(q.metadata.driveFileId ? { driveFileId: q.metadata.driveFileId } : {}),
            ...(q.metadata.driveFolderId ? { driveFolderId: q.metadata.driveFolderId } : {}),
            ...(q.metadata.source ? { source: q.metadata.source } : {}),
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
        ? `Published ${published} ${published === 1 ? 'artwork' : 'artworks'} live to The ${state.profile.childName} Archive.`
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
// Google Drive Shared Folder Sync (Curator Only)
// ============================================================================

function getConfiguredDriveFolderId() {
  return extractDriveFolderId(state.taxonomy.driveFolderId) || DEFAULT_DRIVE_FOLDER_ID;
}

function isDriveFileImported(driveFile) {
  return state.artworks.some((a) => {
    const m = a.metadata || {};
    if (m.driveFileId && m.driveFileId === driveFile.id) return true;
    if (
      driveFile.size > 0 &&
      m.fileName &&
      m.fileName === driveFile.name &&
      Number(m.fileSize) === Number(driveFile.size)
    ) {
      return true;
    }
    return false;
  });
}

function isDriveFileQueued(driveFile) {
  return state.intakeQueue.some((q) => q.metadata?.driveFileId === driveFile.id);
}

function parseDriveExifTime(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const m = raw.trim().match(/^(\d{4})[:\-](\d{2})[:\-](\d{2})(?:[ T](\d{2}:\d{2}:\d{2}))?/);
  if (!m) return null;
  return { date: `${m[1]}-${m[2]}-${m[3]}`, time: m[4] || '' };
}

function getDrivePreviewDate(driveFile) {
  const exif = parseDriveExifTime(driveFile.imageMediaMetadata?.time);
  if (exif) return { date: exif.date, time: exif.time, label: 'EXIF' };
  const iso = (driveFile.createdTime || driveFile.modifiedTime || '').slice(0, 10);
  return { date: iso || '', time: '', label: 'Drive' };
}

function formatDriveExposure(im) {
  if (!im) return null;
  const parts = [];
  if (typeof im.focalLength === 'number' && im.focalLength > 0) {
    parts.push(`${im.focalLength.toFixed(1).replace(/\.0$/, '')}mm`);
  }
  if (typeof im.aperture === 'number' && im.aperture > 0) {
    parts.push(`f/${im.aperture.toFixed(1).replace(/\.0$/, '')}`);
  }
  if (typeof im.exposureTime === 'number' && im.exposureTime > 0) {
    parts.push(im.exposureTime >= 1 ? `${im.exposureTime.toFixed(1).replace(/\.0$/, '')}s` : `1/${Math.round(1 / im.exposureTime)}s`);
  }
  if (typeof im.isoSpeed === 'number' && im.isoSpeed > 0) {
    parts.push(`ISO ${Math.round(im.isoSpeed)}`);
  }
  return parts.length ? parts.join(' · ') : null;
}

async function loadDriveThumbnails(files) {
  const queue = files.filter((f) => f.hasThumbnail && !state.driveThumbUrls.has(f.id) && !state.driveThumbLoading.has(f.id));
  const batchSize = 4;
  for (let i = 0; i < queue.length; i += batchSize) {
    const batch = queue.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (f) => {
        state.driveThumbLoading.add(f.id);
        try {
          const blob = await fetchDriveFileBytes(f.id, 'thumb');
          const url = URL.createObjectURL(blob);
          state.driveThumbUrls.set(f.id, url);
          const box = document.querySelector(`[data-drive-thumb="${CSS.escape(f.id)}"]`);
          if (box) {
            box.innerHTML = `<img src="${esc(url)}" alt="" />`;
          }
        } catch {
          // Keep extension fallback cleanly if thumbnail fails
        } finally {
          state.driveThumbLoading.delete(f.id);
        }
      })
    );
  }
}

async function scanDriveFolder(customInput = null) {
  if (state.driveLoading || state.driveImporting) return;

  let folderId = getConfiguredDriveFolderId();
  if (customInput !== null) {
    const parsed = extractDriveFolderId(customInput);
    if (!parsed) {
      showToast('Please paste a valid Google Drive folder URL or folder ID.');
      return;
    }
    folderId = parsed;
    if (folderId !== state.taxonomy.driveFolderId) {
      state.taxonomy.driveFolderId = folderId;
      saveSettingsAndTaxonomy(state.profile, state.taxonomy).catch(() => {});
    }
  }

  state.driveLoading = true;
  state.driveError = null;
  state.driveErrorCode = null;
  renderDrivePanel();

  try {
    const data = await listGoogleDriveFolder(folderId);
    state.driveFiles = Array.isArray(data.files) ? data.files : [];
    state.driveScanned = true;

    // Auto-select every new artwork that isn't already archived or queued
    state.driveSelected = new Set(
      state.driveFiles
        .filter((f) => !isDriveFileImported(f) && !isDriveFileQueued(f))
        .map((f) => f.id)
    );
  } catch (err) {
    state.driveError = err?.message || 'Could not scan Google Drive folder.';
    state.driveErrorCode = err?.code || 'DRIVE_ERROR';
    state.driveScanned = true;
  } finally {
    state.driveLoading = false;
    renderDrivePanel();
  }

  if (!state.driveError && state.driveFiles.length) {
    loadDriveThumbnails(state.driveFiles.slice(0, 24));
  }
}

async function downloadAndExamineDriveFile(driveFile) {
  const initialMode = Number(driveFile.size) > 4_000_000 ? 'jpeg' : 'media';
  const blob = await fetchDriveFileBytes(driveFile.id, initialMode);
  const ab = await blob.arrayBuffer();
  const modifiedMs = Date.parse(driveFile.modifiedTime || driveFile.createdTime || '') || Date.now();
  const mime = initialMode === 'jpeg' ? blob.type || 'image/jpeg' : driveFile.mimeType || blob.type || 'image/jpeg';
  const file = new File([ab], driveFile.name, { type: mime, lastModified: modifiedMs });

  const meta = parseImageBuffer(ab, driveFile.name, modifiedMs, mime);
  let visuals = await processImageVisuals(file, 2000, 640);

  // If browser cannot render raw HEIC/HEIF pixels directly, pull Drive's high-res JPEG render
  if (!visuals.previewable && initialMode !== 'jpeg') {
    try {
      const jpegBlob = await fetchDriveFileBytes(driveFile.id, 'jpeg');
      const jpegFile = new File([jpegBlob], `${driveFile.name}.jpg`, { type: jpegBlob.type || 'image/jpeg', lastModified: modifiedMs });
      const fallbackVisuals = await processImageVisuals(jpegFile, 2000, 640);
      if (fallbackVisuals.previewable) visuals = fallbackVisuals;
    } catch {
      // Keep original result if fallback fails
    }
  }

  // Merge Google Drive's server-parsed EXIF metadata (especially valuable for HEIC photos)
  const im = driveFile.imageMediaMetadata || {};
  const driveExif = parseDriveExifTime(im.time);
  if (driveExif && meta.dateConfidence !== 'high') {
    meta.date = driveExif.date;
    meta.time = driveExif.time;
    meta.dateSource = 'EXIF';
    meta.dateSourceLabel = 'Google Drive EXIF';
    meta.dateConfidence = 'high';
    meta.dateCandidates = [
      { label: 'Google Drive EXIF', code: 'EXIF', confidence: 'high', date: driveExif.date, time: driveExif.time, raw: im.time },
      ...(meta.dateCandidates || []),
    ];
  }

  if (!meta.camera && (im.cameraMake || im.cameraModel)) {
    const make = (im.cameraMake || '').trim();
    const model = (im.cameraModel || '').trim();
    meta.camera = model ? (make && !model.toLowerCase().startsWith(make.toLowerCase()) ? `${make} ${model}` : model) : make;
  }
  if (!meta.lens && im.lens) meta.lens = im.lens;
  if (!meta.exposure) meta.exposure = formatDriveExposure(im);

  const fileSize = Number(driveFile.size) || ab.byteLength;
  const defaultSubj = state.taxonomy.subjects[0]?.id || 'general';

  return {
    queueId: uid('drv'),
    title: suggestTitle(driveFile.name, meta.date, meta.embeddedTitle),
    date: meta.date,
    time: meta.time,
    subject: defaultSubj,
    medium: 'Tempera & Acrylic',
    paper: '',
    customPrice: '',
    customSold: 'available',
    story: driveFile.description || meta.embeddedDescription || '',
    tagsText: '',
    imageSrc: visuals.dataUrl,
    thumbDataUrl: visuals.thumbDataUrl,
    fullBlob: visuals.fullBlob || blob,
    thumbBlob: visuals.thumbBlob,
    previewable: visuals.previewable,
    palette: visuals.palette,
    showRaw: false,
    metadata: {
      ...meta,
      width: visuals.naturalWidth || meta.width || im.width || null,
      height: visuals.naturalHeight || meta.height || im.height || null,
      fileName: driveFile.name,
      fileSize,
      fileSizeLabel: formatFileSize(fileSize),
      driveFileId: driveFile.id,
      driveFolderId: getConfiguredDriveFolderId(),
      source: 'Google Drive',
    },
  };
}

async function importSelectedDriveFiles(mode = 'review') {
  if (state.driveImporting || state.driveLoading) return;
  const targets = state.driveFiles.filter((f) => state.driveSelected.has(f.id));
  if (!targets.length) {
    showToast('Select at least one image from Google Drive first.');
    return;
  }

  state.driveImporting = true;
  let succeeded = 0;
  let failed = 0;
  let lastError = '';

  try {
    for (let i = 0; i < targets.length; i += 1) {
      const f = targets[i];
      state.driveImportProgress =
        mode === 'publish'
          ? `Downloading, examining & publishing ${i + 1} of ${targets.length}: ${f.name}…`
          : `Downloading & examining metadata ${i + 1} of ${targets.length}: ${f.name}…`;
      renderDrivePanel();

      try {
        const draft = await downloadAndExamineDriveFile(f);
        if (mode === 'publish') {
          const created = await createArtworkRecord(
            {
              title: draft.title.trim() || 'Untitled Study',
              date: draft.date || new Date().toISOString().slice(0, 10),
              time: draft.time || '',
              subject: draft.subject || 'general',
              medium: draft.medium.trim(),
              paper: draft.paper.trim(),
              story: draft.story.trim(),
              tags: [],
              favorite: false,
              imageSrc: draft.imageSrc,
              thumbDataUrl: draft.thumbDataUrl,
              fullBlob: draft.fullBlob,
              thumbBlob: draft.thumbBlob,
              palette: draft.palette,
              metadata: {
                container: draft.metadata.container,
                dateSource: draft.metadata.dateSource,
                dateSourceLabel: draft.metadata.dateSourceLabel,
                dateConfidence: draft.metadata.dateConfidence,
                camera: draft.metadata.camera,
                lens: draft.metadata.lens,
                exposure: draft.metadata.exposure,
                width: draft.metadata.width,
                height: draft.metadata.height,
                fileName: draft.metadata.fileName,
                fileSize: draft.metadata.fileSize,
                fileSizeLabel: draft.metadata.fileSizeLabel,
                colorSpace: draft.metadata.colorSpace,
                orientation: draft.metadata.orientation,
                gps: draft.metadata.gps,
                driveFileId: draft.metadata.driveFileId,
                driveFolderId: draft.metadata.driveFolderId,
                source: 'Google Drive',
              },
            },
            state.artworks
          );
          state.artworks.unshift(created);
        } else {
          state.intakeQueue.push(draft);
        }
        state.driveSelected.delete(f.id);
        succeeded += 1;
      } catch (err) {
        failed += 1;
        lastError = err?.message || 'Import error';
      }
    }
  } finally {
    state.driveImporting = false;
    state.driveImportProgress = '';
  }

  if (mode === 'publish') {
    if (succeeded > 0) {
      state.filterAge = 'all';
      state.filterSubject = 'all';
      state.search = '';
      document.getElementById('search-input').value = '';
      renderApp();
    }
    renderDrivePanel();
    if (failed === 0) {
      showToast(`Published ${succeeded} ${succeeded === 1 ? 'artwork' : 'artworks'} from Google Drive.`);
    } else {
      showToast(`Published ${succeeded}; ${failed} failed (${lastError}).`);
    }
  } else {
    if (succeeded > 0) {
      switchDepositTab('files');
      showToast(
        failed === 0
          ? `Loaded ${succeeded} ${succeeded === 1 ? 'photo' : 'photos'} from Drive — review details and click Publish.`
          : `Loaded ${succeeded} from Drive (${failed} failed: ${lastError}).`
      );
    } else {
      renderDrivePanel();
      showToast(`Could not load selected Drive photos: ${lastError}`);
    }
  }
}

function renderDrivePanel() {
  const mount = document.getElementById('drive-sync-mount');
  if (!mount) return;

  const folderId = getConfiguredDriveFolderId();
  const folderUrl = `https://drive.google.com/drive/folders/${folderId}`;
  const busy = state.driveLoading || state.driveImporting;

  const folderBarHtml = `
    <form id="drive-folder-form" class="drive-folder-bar">
      <div class="field" style="gap:0.35rem;">
        <label for="drive-folder-input">Shared Google Drive Folder</label>
        <div class="drive-folder-input-row">
          <input
            id="drive-folder-input"
            class="input mono"
            type="text"
            value="${esc(folderUrl)}"
            placeholder="Paste Google Drive folder URL or ID"
            ${busy ? 'disabled' : ''}
          />
          <button id="drive-scan-btn" class="btn btn-sm" type="submit" ${busy ? 'disabled' : ''}>
            ${state.driveLoading ? 'Scanning…' : state.driveScanned ? 'Refresh' : 'Scan Folder'}
          </button>
        </div>
      </div>
      <div class="drive-folder-meta">
        <span>Folder ID: ${esc(folderId)}</span>
        <a class="editorial-link" href="${esc(folderUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:0.7rem;">
          Open in Google Drive ↗
        </a>
      </div>
    </form>
  `;

  if (state.driveImporting) {
    mount.innerHTML = `
      ${folderBarHtml}
      <div class="status-banner" style="border-color:var(--accent);">
        <strong>Pulling from Google Drive…</strong><br />
        <span class="mono" style="font-size:0.74rem;">${esc(state.driveImportProgress)}</span>
      </div>
    `;
    return;
  }

  if (state.driveLoading) {
    mount.innerHTML = `
      ${folderBarHtml}
      <div class="status-banner">
        <strong>Scanning Google Drive folder…</strong> Checking for new photos of ${esc(state.profile.childName)}’s artwork.
      </div>
    `;
    return;
  }

  if (state.driveError) {
    const needsSetup = state.driveErrorCode === 'MISSING_DRIVE_KEY' || state.driveErrorCode === 'API_UNAVAILABLE';
    mount.innerHTML = `
      ${folderBarHtml}
      <div class="drive-setup-card">
        <h3>${needsSetup ? 'One-time Google Drive connection' : 'Could not read Google Drive folder'}</h3>
        <p style="margin:0;color:var(--accent);font-size:0.8rem;">${esc(state.driveError)}</p>
        ${
          needsSetup
            ? `<ol>
                <li>In Google Drive, right-click your shared folder → <strong>Share</strong> → set General access to <strong>Anyone with the link → Viewer</strong> (keep yourself &amp; family as Editors to upload photos).</li>
                <li>Open <a class="editorial-link" href="https://console.cloud.google.com/apis/library/drive.googleapis.com" target="_blank" rel="noopener noreferrer">Google Cloud Console</a> (free, no billing required), enable <strong>Google Drive API</strong>, then go to <strong>Credentials → + Create Credentials → API key</strong>.</li>
                <li>In Vercel → your project → <strong>Settings → Environment Variables</strong>, add <code>GOOGLE_DRIVE_API_KEY</code> with that key and redeploy.</li>
              </ol>`
            : `<p style="margin:0;">Double-check that the folder is shared as <strong>Anyone with the link → Viewer</strong> and that <code>GOOGLE_DRIVE_API_KEY</code> has the Google Drive API enabled.</p>`
        }
        <div>
          <button id="drive-retry-btn" class="btn btn-sm btn-primary" type="button">Try scanning again</button>
        </div>
      </div>
    `;
    return;
  }

  if (state.driveScanned && !state.driveFiles.length) {
    mount.innerHTML = `
      ${folderBarHtml}
      <div class="status-banner">
        <strong>No images found in this folder yet.</strong><br />
        Upload photos of ${esc(state.profile.childName)}’s artwork into the Google Drive folder (from your phone or computer), then tap <strong>Refresh</strong> here to pull them in.
      </div>
    `;
    return;
  }

  const newFiles = state.driveFiles.filter((f) => !isDriveFileImported(f) && !isDriveFileQueued(f));
  const importedCount = state.driveFiles.filter((f) => isDriveFileImported(f)).length;
  const selectedCount = state.driveFiles.filter((f) => state.driveSelected.has(f.id)).length;

  const rowsHtml = state.driveFiles
    .map((f) => {
      const imported = isDriveFileImported(f);
      const queued = !imported && isDriveFileQueued(f);
      const selected = state.driveSelected.has(f.id);
      const thumbUrl = state.driveThumbUrls.get(f.id);
      const ext = (f.name.split('.').pop() || 'IMG').slice(0, 4).toUpperCase();
      const d = getDrivePreviewDate(f);
      const im = f.imageMediaMetadata || {};
      const dims = im.width && im.height ? `${im.width}×${im.height}` : '';
      const subParts = [
        d.date ? `${d.label} ${d.date}` : '',
        dims,
        f.size ? formatFileSize(f.size) : '',
        im.cameraModel || '',
      ].filter(Boolean);

      const badgeHtml = imported
        ? `<span class="source-badge is-high drive-row-badge">In Archive ✓</span>`
        : queued
        ? `<span class="source-badge is-medium drive-row-badge">In Queue</span>`
        : `<span class="source-badge drive-row-badge" style="border-color:var(--accent);color:var(--accent);">New</span>`;

      return `
        <label class="drive-row ${imported ? 'is-imported' : ''} ${selected ? 'is-selected' : ''}" data-drive-row="${esc(f.id)}">
          <input type="checkbox" data-drive-check="${esc(f.id)}" ${selected ? 'checked' : ''} />
          <div class="drive-thumb-box" data-drive-thumb="${esc(f.id)}">
            ${thumbUrl ? `<img src="${esc(thumbUrl)}" alt="" />` : esc(ext)}
          </div>
          <div class="drive-row-info">
            <span class="drive-row-name">${esc(f.name)}</span>
            <span class="drive-row-sub">${esc(subParts.join(' · ') || 'Image file')}</span>
          </div>
          ${badgeHtml}
        </label>
      `;
    })
    .join('');

  mount.innerHTML = `
    ${folderBarHtml}

    <div class="drive-summary-bar">
      <span>${state.driveFiles.length} ${state.driveFiles.length === 1 ? 'image' : 'images'} in folder · <strong>${newFiles.length} new</strong> · ${importedCount} already archived</span>
      <div style="display:flex;gap:0.65rem;">
        <button id="drive-select-new-btn" class="editorial-link" type="button" style="font-size:0.72rem;" ${newFiles.length === 0 ? 'disabled' : ''}>Select all new (${newFiles.length})</button>
        <button id="drive-clear-sel-btn" class="editorial-link" type="button" style="font-size:0.72rem;color:var(--ink-muted);" ${selectedCount === 0 ? 'disabled' : ''}>Clear</button>
      </div>
    </div>

    <div class="drive-list">
      ${rowsHtml}
    </div>

    <div class="drive-actions-bar">
      <span class="mono" style="font-size:0.72rem;color:var(--ink-muted);">
        ${selectedCount} selected · reads EXIF dates, age &amp; pigments automatically
      </span>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
        <button id="drive-load-examiner-btn" class="btn btn-sm" type="button" ${selectedCount === 0 ? 'disabled' : ''}>
          Review in Examiner (${selectedCount})
        </button>
        <button id="drive-quick-publish-btn" class="btn btn-sm btn-primary" type="button" ${selectedCount === 0 ? 'disabled' : ''}>
          Quick Publish (${selectedCount})
        </button>
      </div>
    </div>
  `;
}

// ============================================================================
// Plate Lightbox, Direct Sharing & Collector Acquisition Inquiry
// ============================================================================

function setLightboxScrollLock(locked) {
  document.documentElement.classList.toggle('is-lightbox-open', locked);
  document.body.classList.toggle('is-lightbox-open', locked);
}

function stopTurntableSpin() {
  if (turntableSpinTimer) {
    window.clearInterval(turntableSpinTimer);
    turntableSpinTimer = null;
  }
  state.lightboxAutoSpin = false;
  const spinBtn = document.querySelector('[data-lb-toggle-spin]');
  if (spinBtn) {
    spinBtn.classList.remove('is-spinning');
    spinBtn.innerHTML = `<span aria-hidden="true">↻</span> Spin 360°`;
  }
}

function preloadArtworkFrames(frames) {
  if (!Array.isArray(frames) || frames.length <= 1) return;
  for (const f of frames) {
    if (!f?.imageSrc) continue;
    const pre = new Image();
    pre.decoding = 'async';
    pre.src = f.imageSrc;
  }
}

function setLightboxAngle(nextIdx, item = null) {
  const activeItem = item || getIndexedArtworks().find((x) => x.id === state.lightboxId);
  if (!activeItem) return;
  const frames = getArtworkFrames(activeItem);
  if (frames.length <= 1) return;
  const idx = ((nextIdx % frames.length) + frames.length) % frames.length;
  state.lightboxAngleIdx = idx;
  const frame = frames[idx];

  const img = document.getElementById('lb-stage-img');
  if (img && frame?.imageSrc && img.getAttribute('src') !== frame.imageSrc) {
    img.src = frame.imageSrc;
  }

  const deg = Math.round((idx / frames.length) * 360);
  const readout = document.getElementById('lb-angle-readout');
  if (readout) {
    readout.textContent = `${idx + 1} / ${frames.length} · ${deg}°`;
  }

  const range = document.getElementById('lb-angle-scrubber');
  if (range) range.value = String(idx);

  document.querySelectorAll('#lightbox-panel [data-lb-angle]').forEach((btn) => {
    btn.classList.toggle('is-active', Number(btn.dataset.lbAngle) === idx);
  });
}

function toggleTurntableSpin() {
  const item = getIndexedArtworks().find((x) => x.id === state.lightboxId);
  const frames = getArtworkFrames(item);
  if (frames.length <= 1) return;

  if (state.lightboxAutoSpin) {
    stopTurntableSpin();
    return;
  }

  state.lightboxAutoSpin = true;
  const spinBtn = document.querySelector('[data-lb-toggle-spin]');
  if (spinBtn) {
    spinBtn.classList.add('is-spinning');
    spinBtn.innerHTML = `<span aria-hidden="true">⏸</span> Pause`;
  }

  const intervalMs = frames.length >= 10 ? 220 : frames.length >= 6 ? 340 : 520;
  turntableSpinTimer = window.setInterval(() => {
    if (!state.lightboxId || state.lightboxEditing) {
      stopTurntableSpin();
      return;
    }
    setLightboxAngle(state.lightboxAngleIdx + 1);
  }, intervalMs);
}

function applyLiveStudioPreviewToLightbox() {
  const img = document.getElementById('lb-stage-img');
  if (!img || !state.lightboxStudioDraft) return;
  const hasBackdropPreview = Boolean(
    state.lightboxBackdropDraft && state.lightboxBackdropDraft.itemId === state.lightboxId
  );
  const aspectRatio =
    img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : null;
  const st = getStudioImageStyle(state.lightboxStudioDraft, { aspectRatio });
  img.style.filter = st.filter === 'none' ? '' : st.filter;
  // When a framed Studio Backdrop preview is open on stage, Straighten & Edge Trim re-composite inside the frame on slider release
  if (!hasBackdropPreview && st.transform) {
    img.style.setProperty('--studio-transform', st.transform);
    img.classList.add('has-studio-transform');
  } else {
    img.style.removeProperty('--studio-transform');
    img.classList.remove('has-studio-transform');
  }
}

async function syncLightboxCropPreview(target, crop) {
  const cleanCrop = normalizeCropRect(crop);
  if (!target || !cleanCrop) {
    state.lightboxCropPreview = null;
    return null;
  }
  const cropKey = JSON.stringify(cleanCrop);
  if (
    state.lightboxCropPreview &&
    state.lightboxCropPreview.itemId === target.id &&
    state.lightboxCropPreview.cropKey === cropKey
  ) {
    return state.lightboxCropPreview;
  }
  const origUrl = getArtworkOriginalImageUrl(target) || target.imageSrc;
  const preview = await renderCroppedImagePreview(origUrl, cleanCrop, 1400);
  state.lightboxCropPreview = {
    itemId: target.id,
    cropKey,
    ...preview,
  };
  return state.lightboxCropPreview;
}

function updateCropOverlayDom(rect) {
  const overlay = document.getElementById('lb-crop-overlay');
  if (!overlay || !rect) return;
  const x = rect.x * 100;
  const y = rect.y * 100;
  const w = rect.w * 100;
  const h = rect.h * 100;
  const right = Math.max(0, 100 - (x + w));
  const bottom = Math.max(0, 100 - (y + h));

  const topC = overlay.querySelector('.crop-curtain-top');
  const botC = overlay.querySelector('.crop-curtain-bottom');
  const leftC = overlay.querySelector('.crop-curtain-left');
  const rightC = overlay.querySelector('.crop-curtain-right');
  const box = overlay.querySelector('.crop-box');

  if (topC) topC.style.height = `${y}%`;
  if (botC) botC.style.height = `${bottom}%`;
  if (leftC) {
    leftC.style.top = `${y}%`;
    leftC.style.height = `${h}%`;
    leftC.style.width = `${x}%`;
  }
  if (rightC) {
    rightC.style.top = `${y}%`;
    rightC.style.height = `${h}%`;
    rightC.style.width = `${right}%`;
  }
  if (box) {
    box.style.left = `${x}%`;
    box.style.top = `${y}%`;
    box.style.width = `${w}%`;
    box.style.height = `${h}%`;
  }

  const cropImg = document.getElementById('lb-crop-img');
  const dimsEl = document.getElementById('lb-crop-dims');
  if (cropImg && dimsEl && cropImg.naturalWidth && cropImg.naturalHeight) {
    const pxW = Math.max(1, Math.round(cropImg.naturalWidth * rect.w));
    const pxH = Math.max(1, Math.round(cropImg.naturalHeight * rect.h));
    dimsEl.textContent = `${pxW} × ${pxH} px`;
  }
}

async function generate3DModelForArtwork(target) {
  if (!target || state.lightboxGen3dBusy) return;
  const frames = getArtworkFrames(target);
  const publicUrls = frames
    .map((f) => f?.imageSrc || '')
    .filter((u) => /^https:\/\//i.test(u))
    .slice(0, 12);

  if (!publicUrls.length) {
    state.lightboxGen3dErrorCode = 'NO_PUBLIC_IMAGES';
    state.lightboxGen3dError =
      'AI 3D reconstruction needs publicly hosted Supabase photos. Publish this artwork on your live Vercel site first, or upload a .glb file directly.';
    renderLightbox();
    return;
  }

  const preset = getGen3dPreset(state.lightboxGen3dQuality);
  const usedCount = Math.min(publicUrls.length, preset.maxAngles);

  state.lightboxGen3dBusy = true;
  state.lightboxGen3dError = null;
  state.lightboxGen3dErrorCode = null;
  state.lightboxGen3dProgress =
    usedCount > 1
      ? `Starting ${preset.label} with ${usedCount} angles…`
      : `Starting ${preset.label} from cover photo…`;
  renderLightbox();

  try {
    const job = await start3DModelGeneration(publicUrls, preset.id);
    const engineLabel = job.engineLabel || preset.label;
    const jobInputs = job.inputCount || usedCount;
    let modelUrl = '';
    let fileSize = null;
    let fileName = 'model.glb';
    const maxAttempts = 120; // ~6 min cap for high-poly 500K / 4K PBR models

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      await new Promise((r) => window.setTimeout(r, attempt === 1 ? 2500 : 3000));
      const st = await poll3DModelGeneration(job.statusUrl, job.responseUrl);
      if (st.status === 'FAILED') {
        throw new Error(st.error || `${engineLabel} reconstruction failed on fal.ai.`);
      }
      if (st.status === 'COMPLETED' && st.modelUrl) {
        modelUrl = st.modelUrl;
        fileSize = st.fileSize || null;
        fileName = st.fileName || 'model.glb';
        break;
      }
      if (st.status === 'IN_QUEUE') {
        const posText = typeof st.queuePosition === 'number' ? ` (#${st.queuePosition + 1} in queue)` : '';
        state.lightboxGen3dProgress = `${engineLabel}: waiting for GPU runner${posText}…`;
      } else {
        state.lightboxGen3dProgress = `${engineLabel}: building high-fidelity mesh from ${jobInputs} ${jobInputs === 1 ? 'photo' : 'angles'} (${attempt * 3}s)…`;
      }
      if (state.lightboxId === target.id) renderLightbox();
    }

    if (!modelUrl) {
      throw new Error(`${engineLabel} timed out waiting for fal.ai. Please try again.`);
    }

    const sizeHint = fileSize ? ` (${formatFileSize(fileSize)})` : '';
    state.lightboxGen3dProgress = `Saving high-fidelity .glb mesh${sizeHint} to your archive…`;
    if (state.lightboxId === target.id) renderLightbox();

    const oldModelPath = target.metadata?.model3d?.path || null;
    const year = (target.date || new Date().toISOString().slice(0, 10)).slice(0, 4);
    const cleanFileName = `${(target.title || 'sculpture').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'model'}-${preset.id}.glb`;
    let storedModel = null;
    let bucketWarning = null;
    let bucketWarningCode = null;

    try {
      storedModel = await persistGenerated3DModel(target.id, year, modelUrl, {
        fileName: cleanFileName,
        fileSize,
        source: job.modelId || 'fal-ai/hyper3d/rodin/v2.5',
        quality: job.quality || preset.id,
        qualityLabel: job.qualityLabel || preset.label.toUpperCase(),
        inputCount: jobInputs,
      });
    } catch (uploadErr) {
      if (uploadErr?.code === 'BUCKET_MIME_BLOCKED' || uploadErr?.code === 'BUCKET_SIZE_LIMIT') {
        // Still attach temporary fal URL so user sees their high-poly 3D model immediately, and show the 1-line SQL fix!
        bucketWarningCode = uploadErr.code;
        bucketWarning =
          uploadErr.code === 'BUCKET_SIZE_LIMIT'
            ? `High-fidelity 3D model generated! It's larger than your bucket's current size limit — run the SQL below in Supabase to raise the limit to 100 MB, then regenerate to archive permanently.`
            : 'High-fidelity 3D model generated! To store .glb permanently in Supabase, enable model/gltf-binary on your "artworks" bucket (see SQL below).';
        storedModel = {
          path: null,
          url: modelUrl,
          source: job.modelId || 'fal-ai/hyper3d/rodin/v2.5',
          quality: job.quality || preset.id,
          qualityLabel: job.qualityLabel || preset.label.toUpperCase(),
          fileName: cleanFileName || fileName,
          fileSize: uploadErr?.fileSize || fileSize,
          inputCount: jobInputs,
          isTemporaryUrl: true,
          createdAt: new Date().toISOString(),
        };
      } else {
        throw uploadErr;
      }
    }

    const latestTarget = state.artworks.find((a) => a.id === target.id) || target;
    const nextMeta = { ...(latestTarget.metadata || {}), model3d: storedModel };
    const updated = await updateArtworkRecord(target.id, { metadata: nextMeta }, state.artworks);
    if (oldModelPath && storedModel.path && oldModelPath !== storedModel.path) {
      removeArtworkAngleFiles([oldModelPath]).catch(() => {});
    }
    state.artworks = state.artworks.map((a) => (a.id === target.id ? updated : a));
    await ensureModelViewerLoaded().catch(() => {});
    state.lightboxStageMode = '3d';
    state.lightboxModelAutoRotate = true;
    if (bucketWarning) {
      state.lightboxGen3dErrorCode = bucketWarningCode;
      state.lightboxGen3dError = bucketWarning;
    }
    renderApp();
    showToast(`${engineLabel} 3D model ready — drag to orbit & scroll to zoom!`);
  } catch (err) {
    state.lightboxGen3dErrorCode = err?.code || 'GEN3D_ERROR';
    state.lightboxGen3dError = err?.message || 'Could not generate 3D model.';
    showToast(state.lightboxGen3dError);
  } finally {
    state.lightboxGen3dBusy = false;
    state.lightboxGen3dProgress = '';
    if (state.lightboxId === target.id) renderLightbox();
  }
}

async function previewLightboxStudioBackdrop(target, mode, backdropId, flatnessId, frameId, sensitivityId) {
  if (!target || state.lightboxBackdropBusy || state.lightboxBakeBusy) return;
  const cfg = getStudioBackdropConfig(backdropId || state.lightboxBackdropChoice || state.backdropPrefs.backdrop);
  const flatCfg = getPaperFlatnessConfig(flatnessId || state.lightboxPaperFlatness || state.backdropPrefs.paperFlatness);
  const frameCfg = getStudioFrameConfig(frameId || state.lightboxFrameChoice || state.backdropPrefs.frame);
  const sensCfg = getCutoutSensitivityConfig(
    sensitivityId || state.lightboxCutoutSensitivity || state.backdropPrefs.cutoutSensitivity
  );
  const sd = state.lightboxStudioDraft || normalizeStudioSettings(target.metadata?.studio);
  const activeCrop = normalizeCropRect(sd.crop);
  const activeTilt = sd.tilt || 0;
  const activeTrim = sd.trim || 0;
  const geomKey = JSON.stringify({ crop: activeCrop, tilt: activeTilt, trim: activeTrim, sensitivity: sensCfg.id });

  state.lightboxBackdropChoice = cfg.id;
  state.lightboxPaperFlatness = flatCfg.id;
  state.lightboxCutoutSensitivity = sensCfg.id;
  state.lightboxFrameChoice = frameCfg.id;
  state.lightboxBackdropBusy = true;
  state.lightboxCropping = false;
  state.lightboxStageMode = 'photos';
  state.lightboxAngleIdx = 0;

  const hasCachedCutout = Boolean(
    state.lightboxCutoutCache &&
      state.lightboxCutoutCache.itemId === target.id &&
      state.lightboxCutoutCache.geomKey === geomKey &&
      state.lightboxCutoutCache.blob
  );
  const frameSuffix = frameCfg.id !== 'none' ? ` + ${frameCfg.shortLabel}` : '';
  state.lightboxBackdropStatus =
    mode === 'ai-cutout' && !hasCachedCutout
      ? `Isolating artwork (${sensCfg.shortLabel} edge sensitivity) for ${cfg.label}${frameSuffix}…`
      : `Rendering ${cfg.label}${frameSuffix} (${flatCfg.shortLabel}) preview…`;
  renderLightbox();

  try {
    // Always work from the untouched original camera photo if backed up
    const sourceUrl = getArtworkOriginalImageUrl(target) || target.imageSrc;
    let effectiveMode = mode;
    let compSource = sourceUrl;
    let sourceAlreadyCropped = false;
    let guideBoosted = false;

    if (effectiveMode === 'ai-cutout') {
      if (!hasCachedCutout) {
        try {
          const prepared = await prepareImageForBackdropApi(sourceUrl, 1600, {
            crop: activeCrop,
            tilt: activeTilt,
            trim: activeTrim,
            sensitivity: sensCfg.id,
          });
          const { blob } = await requestStudioCutoutBlob(prepared.imageUrl, { sensitivity: sensCfg.id });
          state.lightboxCutoutCache = {
            itemId: target.id,
            geomKey,
            blob,
            guideBoosted: Boolean(prepared.guideBoosted),
          };
        } catch (cutErr) {
          if (cutErr?.code === 'API_UNAVAILABLE' || cutErr?.code === 'MISSING_FAL_KEY') {
            effectiveMode = 'museum-mat';
            showToast(cutErr.message);
          } else {
            throw cutErr;
          }
        }
      }
      if (
        effectiveMode === 'ai-cutout' &&
        state.lightboxCutoutCache?.itemId === target.id &&
        state.lightboxCutoutCache?.geomKey === geomKey
      ) {
        compSource = state.lightboxCutoutCache.blob;
        sourceAlreadyCropped = true;
        guideBoosted = Boolean(state.lightboxCutoutCache.guideBoosted);
      }
    }

    let processed;
    try {
      processed = await compositeArtworkOnBackdrop(compSource, {
        mode: effectiveMode,
        originalSource: sourceUrl,
        crop: activeCrop,
        sourceAlreadyCropped,
        guideBoosted: effectiveMode === 'ai-cutout' ? guideBoosted : false,
        sensitivity: sensCfg.id,
        backdrop: cfg.id,
        paperFlatness: flatCfg.id,
        frame: frameCfg.id,
        autoBalance: true,
        tilt: activeTilt,
        trim: activeTrim,
        shadow: true,
      });
    } catch (compErr) {
      if (compErr?.code === 'EMPTY_CUTOUT') {
        effectiveMode = 'museum-mat';
        showToast(compErr.message);
        processed = await compositeArtworkOnBackdrop(sourceUrl, {
          mode: 'museum-mat',
          originalSource: sourceUrl,
          crop: activeCrop,
          sourceAlreadyCropped: false,
          guideBoosted: false,
          sensitivity: sensCfg.id,
          backdrop: cfg.id,
          paperFlatness: flatCfg.id,
          frame: frameCfg.id,
          autoBalance: true,
          tilt: activeTilt,
          trim: activeTrim,
          shadow: true,
        });
      } else {
        throw compErr;
      }
    }

    const palCanvas = processed.fgCanvas || processed.canvas;
    const palette = palCanvas ? extractPigmentPalette(palCanvas, 5) : target.palette;
    state.lightboxBackdropDraft = {
      itemId: target.id,
      mode: processed.backdropMode || effectiveMode,
      requestedMode: mode,
      backdrop: cfg.id,
      paperFlatness: flatCfg.id,
      cutoutSensitivity: sensCfg.id,
      frame: frameCfg.id,
      crop: activeCrop,
      paperProtected: Boolean(processed.paperProtected),
      protectionNote: processed.protectionNote || '',
      processed: { ...processed, palette },
    };
  } catch (err) {
    showToast(err?.message || 'Could not generate studio backdrop preview.');
  } finally {
    state.lightboxBackdropBusy = false;
    state.lightboxBackdropStatus = '';
    if (state.lightboxId === target.id) renderLightbox();
  }
}

function setCard3DAutoRotate(enabled) {
  document.querySelectorAll('model-viewer.card-model-viewer').forEach((el) => {
    if (enabled) el.setAttribute('auto-rotate', '');
    else el.removeAttribute('auto-rotate');
  });
}

function openLightbox(id, startEditing = false) {
  stopTurntableSpin();
  state.lightboxId = id;
  state.lightboxEditing = startEditing && state.auth.isCurator;
  state.lightboxAngleIdx = 0;
  state.lightboxGen3dError = null;
  state.lightboxGen3dErrorCode = null;
  state.lightboxBackdropDraft = null;
  state.lightboxBackdropStatus = '';
  state.lightboxCropping = false;
  state.lightboxCropRect = null;
  state.lightboxCropPreview = null;
  state.lightboxCropDirty = false;
  state.confirmDeleteId = null;
  const item = getIndexedArtworks().find((x) => x.id === id);
  const model3d = getArtworkModel3D(item);
  state.lightboxStageMode = model3d ? '3d' : 'photos';
  state.lightboxModelAutoRotate = true;
  state.lightboxStudioDraft = state.lightboxEditing ? normalizeStudioSettings(item?.metadata?.studio) : null;
  state.lightboxBackdropChoice = item?.metadata?.studio?.backdrop || state.backdropPrefs.backdrop || 'gallery';
  state.lightboxPaperFlatness = item?.metadata?.studio?.paperFlatness || state.backdropPrefs.paperFlatness || 'natural';
  state.lightboxCutoutSensitivity =
    item?.metadata?.studio?.cutoutSensitivity || state.backdropPrefs.cutoutSensitivity || 'high';
  state.lightboxFrameChoice = item?.metadata?.studio?.frame || state.backdropPrefs.frame || 'none';
  if (model3d) ensureModelViewerLoaded().catch(() => {});
  preloadArtworkFrames(getArtworkFrames(item));
  syncPlateUrl(id);
  const overlay = document.getElementById('lightbox-overlay');
  overlay.classList.add('is-open');
  overlay.setAttribute('aria-hidden', 'false');
  setLightboxScrollLock(true);
  setCard3DAutoRotate(false);
  renderLightbox();
  const panel = document.getElementById('lightbox-panel');
  if (panel) panel.scrollTop = 0;
}

function closeLightbox() {
  stopTurntableSpin();
  state.lightboxId = null;
  state.lightboxEditing = false;
  state.lightboxAngleIdx = 0;
  state.lightboxStudioDraft = null;
  state.lightboxBackdropDraft = null;
  state.lightboxBackdropStatus = '';
  state.lightboxCropping = false;
  state.lightboxCropRect = null;
  state.lightboxCropPreview = null;
  state.lightboxCropDirty = false;
  state.lightboxGen3dError = null;
  state.lightboxGen3dErrorCode = null;
  state.confirmDeleteId = null;
  syncPlateUrl(null);
  const lbModel = document.getElementById('lb-model-viewer');
  if (lbModel) lbModel.removeAttribute('auto-rotate');
  const overlay = document.getElementById('lightbox-overlay');
  overlay.classList.remove('is-open');
  overlay.setAttribute('aria-hidden', 'true');
  setLightboxScrollLock(false);
  setCard3DAutoRotate(true);
}

function navigateLightbox(delta) {
  const list = getFilteredArtworks();
  const idx = list.findIndex((x) => x.id === state.lightboxId);
  if (idx === -1 || list.length < 2) return;
  stopTurntableSpin();
  const next = list[(idx + delta + list.length) % list.length];
  const model3d = getArtworkModel3D(next);
  state.lightboxId = next.id;
  state.lightboxEditing = false;
  state.lightboxStageMode = model3d ? '3d' : 'photos';
  state.lightboxModelAutoRotate = true;
  state.lightboxAngleIdx = 0;
  state.lightboxStudioDraft = null;
  state.lightboxBackdropDraft = null;
  state.lightboxBackdropStatus = '';
  state.lightboxCropping = false;
  state.lightboxCropRect = null;
  state.lightboxCropPreview = null;
  state.lightboxCropDirty = false;
  state.lightboxBackdropChoice = next?.metadata?.studio?.backdrop || state.backdropPrefs.backdrop || 'gallery';
  state.lightboxPaperFlatness = next?.metadata?.studio?.paperFlatness || state.backdropPrefs.paperFlatness || 'natural';
  state.lightboxCutoutSensitivity =
    next?.metadata?.studio?.cutoutSensitivity || state.backdropPrefs.cutoutSensitivity || 'high';
  state.lightboxFrameChoice = next?.metadata?.studio?.frame || state.backdropPrefs.frame || 'none';
  state.lightboxGen3dError = null;
  state.lightboxGen3dErrorCode = null;
  state.confirmDeleteId = null;
  if (model3d) ensureModelViewerLoaded().catch(() => {});
  preloadArtworkFrames(getArtworkFrames(next));
  syncPlateUrl(next.id);
  renderLightbox();
  const panel = document.getElementById('lightbox-panel');
  if (panel) panel.scrollTop = 0;
}

function renderLightbox() {
  const panel = document.getElementById('lightbox-panel');
  const item = getIndexedArtworks().find((x) => x.id === state.lightboxId);
  if (!item) return;

  const isCurator = state.auth.isCurator;
  const list = getFilteredArtworks();
  const pos = list.findIndex((x) => x.id === item.id);
  const acq = item.acquisition;
  const frames = getArtworkFrames(item);
  const model3d = getArtworkModel3D(item);
  const backdropDraft =
    state.lightboxBackdropDraft && state.lightboxBackdropDraft.itemId === item.id ? state.lightboxBackdropDraft : null;
  const showingCrop = Boolean(state.lightboxEditing && isCurator && state.lightboxCropping);
  const showing3D = Boolean(model3d && state.lightboxStageMode === '3d' && !backdropDraft && !showingCrop);
  if (showing3D) ensureModelViewerLoaded().catch(() => {});

  const isTurntable = !showing3D && !showingCrop && frames.length > 1;
  const safeAngleIdx = Math.min(Math.max(0, state.lightboxAngleIdx || 0), frames.length - 1);
  state.lightboxAngleIdx = safeAngleIdx;
  const activeFrame = frames[safeAngleIdx] || frames[0];
  const cropPreview =
    state.lightboxEditing && isCurator && state.lightboxCropPreview && state.lightboxCropPreview.itemId === item.id
      ? state.lightboxCropPreview
      : null;
  const showUncroppedOrigPreview = Boolean(
    state.lightboxEditing &&
      isCurator &&
      state.lightboxCropDirty &&
      !cropPreview &&
      !backdropDraft &&
      safeAngleIdx === 0 &&
      hasSavedOriginalPhoto(item)
  );
  const stageImageSrc =
    backdropDraft && safeAngleIdx === 0
      ? backdropDraft.processed.dataUrl
      : cropPreview && safeAngleIdx === 0
      ? cropPreview.dataUrl
      : showUncroppedOrigPreview
      ? getArtworkOriginalImageUrl(item)
      : activeFrame.imageSrc;
  const origCropUrl = getArtworkOriginalImageUrl(item) || item.imageSrc;
  const activeDeg = isTurntable ? Math.round((safeAngleIdx / frames.length) * 360) : 0;

  const activeStudio = state.lightboxEditing && state.lightboxStudioDraft ? state.lightboxStudioDraft : item.metadata?.studio;
  const stageImgAspect =
    cropPreview && cropPreview.width && cropPreview.height ? cropPreview.width / cropPreview.height : null;

  const stageModeSwitchHtml = model3d && !showingCrop
    ? `
      <div class="stage-mode-switch" role="tablist" aria-label="Switch between 3D model and photos">
        <button type="button" class="stage-mode-pill ${showing3D ? 'is-active' : ''}" data-lb-stage-mode="3d">◇ 3D Model</button>
        <button type="button" class="stage-mode-pill ${!showing3D ? 'is-active' : ''}" data-lb-stage-mode="photos">Photos${frames.length > 1 ? ` (${frames.length})` : ''}</button>
      </div>
    `
    : '';

  const model3dEngineLabel = formatModel3DEngineLabel(model3d);
  const model3dDockMeta = [
    model3dEngineLabel,
    model3d?.inputCount ? `${model3d.inputCount} ${model3d.inputCount === 1 ? 'PHOTO' : 'ANGLES'}` : null,
    model3d?.fileSize ? formatFileSize(model3d.fileSize).toUpperCase() : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const model3dDockHtml = showing3D
    ? `
      <div class="turntable-dock" aria-label="Interactive 3D model controls">
        <div class="turntable-dock-left">
          <button class="turntable-spin-btn ${state.lightboxModelAutoRotate ? 'is-spinning' : ''}" type="button" data-lb-toggle-3d-rotate>
            <span aria-hidden="true">${state.lightboxModelAutoRotate ? '⏸' : '↻'}</span> ${state.lightboxModelAutoRotate ? 'Pause Spin' : 'Auto-Rotate'}
          </button>
          <button class="studio-action-pill" type="button" data-lb-reset-3d-view title="Reset camera angle & zoom">⌖ Reset View</button>
        </div>
        <span class="mono model3d-dock-meta">${esc(model3dDockMeta)}</span>
      </div>
    `
    : '';

  const turntableDockHtml = isTurntable
    ? `
      <div class="turntable-dock" aria-label="360-degree angle controls">
        <div class="turntable-dock-left">
          <button class="turntable-step-btn" type="button" data-lb-angle-step="-1" title="Previous angle" aria-label="Previous angle">‹</button>
          <button class="turntable-spin-btn ${state.lightboxAutoSpin ? 'is-spinning' : ''}" type="button" data-lb-toggle-spin>
            <span aria-hidden="true">${state.lightboxAutoSpin ? '⏸' : '↻'}</span> ${state.lightboxAutoSpin ? 'Pause' : 'Spin 360°'}
          </button>
          <button class="turntable-step-btn" type="button" data-lb-angle-step="1" title="Next angle" aria-label="Next angle">›</button>
        </div>
        ${
          frames.length <= 10
            ? `
          <div class="turntable-thumbs" role="tablist" aria-label="Select angle">
            ${frames
              .map(
                (f, i) => `
              <button
                type="button"
                class="turntable-thumb-btn ${i === safeAngleIdx ? 'is-active' : ''}"
                data-lb-angle="${i}"
                title="Angle ${i + 1} of ${frames.length}"
                aria-label="View angle ${i + 1}"
              >
                <img src="${esc(f.thumbSrc || f.imageSrc)}" alt="" draggable="false" />
              </button>
            `
              )
              .join('')}
          </div>
        `
            : `
          <div class="turntable-scrubber-wrap">
            <input
              id="lb-angle-scrubber"
              class="turntable-scrubber"
              type="range"
              min="0"
              max="${frames.length - 1}"
              value="${safeAngleIdx}"
              aria-label="Rotate angle"
            />
          </div>
        `
        }
      </div>
    `
    : '';

  const stageMainHtml = showingCrop
    ? `
      <div class="lightbox-image-area is-cropping">
        <div class="turntable-hint-pill is-crop-hint" aria-live="polite">
          <span aria-hidden="true">✂</span>
          <span>Drag to crop · <strong id="lb-crop-dims">Original</strong></span>
        </div>
        <div class="lightbox-frame-mount is-cropping">
          <div class="crop-stage-wrap">
            <img id="lb-crop-img" src="${esc(origCropUrl)}" alt="${esc(item.title)} — original photo" draggable="false" />
            <div id="lb-crop-overlay" class="crop-stage-overlay" role="application" aria-label="Crop selection on original photo">
              <div class="crop-curtain crop-curtain-top"></div>
              <div class="crop-curtain crop-curtain-bottom"></div>
              <div class="crop-curtain crop-curtain-left"></div>
              <div class="crop-curtain crop-curtain-right"></div>
              <div class="crop-box" data-crop-handle="move">
                <div class="crop-grid" aria-hidden="true">
                  <span class="crop-grid-v1"></span>
                  <span class="crop-grid-v2"></span>
                  <span class="crop-grid-h1"></span>
                  <span class="crop-grid-h2"></span>
                </div>
                <button type="button" class="crop-handle is-nw" data-crop-handle="nw" aria-label="Resize top-left corner"></button>
                <button type="button" class="crop-handle is-n" data-crop-handle="n" aria-label="Resize top edge"></button>
                <button type="button" class="crop-handle is-ne" data-crop-handle="ne" aria-label="Resize top-right corner"></button>
                <button type="button" class="crop-handle is-e" data-crop-handle="e" aria-label="Resize right edge"></button>
                <button type="button" class="crop-handle is-se" data-crop-handle="se" aria-label="Resize bottom-right corner"></button>
                <button type="button" class="crop-handle is-s" data-crop-handle="s" aria-label="Resize bottom edge"></button>
                <button type="button" class="crop-handle is-sw" data-crop-handle="sw" aria-label="Resize bottom-left corner"></button>
                <button type="button" class="crop-handle is-w" data-crop-handle="w" aria-label="Resize left edge"></button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `
    : showing3D
    ? `
      <div class="lightbox-3d-area">
        <div class="turntable-hint-pill">
          <span class="turntable-spin-glyph" aria-hidden="true">◇</span>
          <span>Drag to orbit 360° · Scroll to zoom</span>
        </div>
        ${stageModeSwitchHtml}
        <model-viewer
          id="lb-model-viewer"
          class="lightbox-model-viewer"
          src="${esc(model3d.url)}"
          poster="${esc(item.imageSrc)}"
          alt="${esc(item.title)} — Interactive 3D sculpture"
          camera-controls
          touch-action="pan-y"
          camera-orbit="0deg 72deg auto"
          min-camera-orbit="auto auto 35%"
          field-of-view="28deg"
          ${state.lightboxModelAutoRotate ? 'auto-rotate' : ''}
          auto-rotate-delay="1400"
          rotation-per-second="20deg"
          shadow-intensity="1.22"
          shadow-softness="0.82"
          environment-image="neutral"
          exposure="1.08"
          tone-mapping="neutral"
          interaction-prompt="auto"
          ar
          ar-modes="webxr scene-viewer quick-look"
        ></model-viewer>
      </div>
      ${model3dDockHtml}
    `
    : `
      <div class="lightbox-image-area protected-media${isTurntable ? ' is-turntable' : ''}${model3d || backdropDraft || cropPreview ? ' has-mode-switch' : ''}">
        ${
          backdropDraft
            ? `<div class="turntable-hint-pill is-backdrop-preview" aria-live="polite">
                 <span aria-hidden="true">✦</span>
                 <span>Previewing <strong>${esc(getStudioBackdropConfig(backdropDraft.backdrop).label)}${
                   backdropDraft.frame && backdropDraft.frame !== 'none'
                     ? ` · ${esc(getStudioFrameConfig(backdropDraft.frame).label)}`
                     : ''
                 }</strong> (${
                   backdropDraft.paperProtected
                     ? 'Paper Protected'
                     : backdropDraft.mode === 'ai-cutout'
                     ? 'Smart Cutout'
                     : 'Paper & Mat'
                 } · ${esc(getPaperFlatnessConfig(backdropDraft.paperFlatness).shortLabel)}${
                   backdropDraft.crop ? ' · Cropped' : ''
                 }) · Unsaved</span>
               </div>`
            : cropPreview && safeAngleIdx === 0
            ? `<div class="turntable-hint-pill is-backdrop-preview" aria-live="polite">
                 <span aria-hidden="true">✂</span>
                 <span>Cropped original preview · Straighten &amp; Edge Trim apply inside crop</span>
               </div>`
            : isTurntable
            ? `<div class="turntable-hint-pill" aria-live="polite">
                 <span class="turntable-spin-glyph" aria-hidden="true">↻</span>
                 <span>Drag to rotate · <strong id="lb-angle-readout">${safeAngleIdx + 1} / ${frames.length} · ${activeDeg}°</strong></span>
               </div>`
            : ''
        }
        ${stageModeSwitchHtml}
        <div class="lightbox-frame-mount">
          <img id="lb-stage-img" ${backdropDraft ? 'class="studio-plate-img"' : studioImgAttrs(item, activeStudio, stageImgAspect ? { aspectRatio: stageImgAspect } : null)} src="${esc(stageImageSrc)}" alt="${esc(item.title)}" draggable="false" />
        </div>
        <span class="img-protect-shield" aria-hidden="true"></span>
      </div>
      ${turntableDockHtml}
    `;

  const stageHtml = `
    <div class="lightbox-stage">
      ${stageMainHtml}
      ${
        showingCrop
          ? `
        <div class="lightbox-stage-bar is-cropping-bar">
          <span>CROP ORIGINAL PHOTO</span>
          <div class="crop-stage-actions">
            <button class="btn btn-sm" type="button" data-lb-crop-reset>Reset Full</button>
            <button class="btn btn-sm" type="button" data-lb-cancel-crop>Cancel</button>
            <button class="btn btn-primary btn-sm" type="button" data-lb-apply-crop>✓ Apply Crop</button>
          </div>
        </div>
      `
          : `
        <div class="lightbox-stage-bar">
          <span>${pos >= 0 ? `PLATE ${pos + 1} / ${list.length}` : esc(item.call.full)}${model3d ? ' · 3D MODEL' : frames.length > 1 ? ` · 3D (${frames.length} ANGLES)` : ''}</span>
          <div style="display:flex;gap:0.4rem;align-items:center;">
            <button class="btn btn-sm" type="button" data-lb-nav="-1" ${list.length < 2 ? 'disabled' : ''}>← Prev</button>
            <button class="btn btn-sm" type="button" data-lb-nav="1" ${list.length < 2 ? 'disabled' : ''}>Next →</button>
            <button class="btn btn-ghost btn-sm lb-mobile-close" type="button" data-lb-close aria-label="Close lightbox">✕</button>
          </div>
        </div>
      `
      }
    </div>
  `;

  if (state.lightboxEditing && isCurator) {
    if (!state.lightboxStudioDraft) {
      state.lightboxStudioDraft = normalizeStudioSettings(item.metadata?.studio);
    }
    const sd = state.lightboxStudioDraft;
    const extraAngles = Array.isArray(item.metadata?.angles) ? item.metadata.angles : [];
    const customPriceDisplay =
      item.metadata?.customPrice != null && item.metadata?.customPrice !== '' && Number.isFinite(Number(item.metadata.customPrice))
        ? Math.round(Number(item.metadata.customPrice)).toLocaleString('en-US')
        : '';
    const defaultPricePlain = Math.round(Number(acq?.defaultPrice || 5000)).toLocaleString('en-US');
    const customSoldVal = item.metadata?.customSold === true ? 'sold' : item.metadata?.customSold === false ? 'available' : 'auto';
    const selected3dPreset = getGen3dPreset(state.lightboxGen3dQuality);
    const usedAnglesCount = Math.min(frames.length, selected3dPreset.maxAngles);
    const activeBackdropId = backdropDraft?.backdrop || state.lightboxBackdropChoice || item.metadata?.studio?.backdrop || state.backdropPrefs.backdrop || 'gallery';
    const activeFlatnessId = backdropDraft?.paperFlatness || state.lightboxPaperFlatness || item.metadata?.studio?.paperFlatness || state.backdropPrefs.paperFlatness || 'natural';
    const activeSensitivityId = backdropDraft?.cutoutSensitivity || state.lightboxCutoutSensitivity || item.metadata?.studio?.cutoutSensitivity || state.backdropPrefs.cutoutSensitivity || 'high';
    const activeFrameId = backdropDraft?.frame || state.lightboxFrameChoice || item.metadata?.studio?.frame || state.backdropPrefs.frame || 'none';
    const draftActiveMode = backdropDraft ? backdropDraft.requestedMode || backdropDraft.mode : null;
    const savedOrigAvailable = hasSavedOriginalPhoto(item);
    const sqlBucketSnippet =
      state.lightboxGen3dErrorCode === 'BUCKET_SIZE_LIMIT'
        ? `update storage.buckets set file_size_limit = 104857600, allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','model/gltf-binary','application/octet-stream'] where id = 'artworks';`
        : `update storage.buckets set file_size_limit = 52428800, allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','model/gltf-binary','application/octet-stream'] where id = 'artworks';`;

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

          <div class="edit-backdrop-box">
            <div class="edit-acquisition-head">
              <span class="mono edit-acquisition-label">UNIFORM STUDIO BACKDROP &amp; FRAMING</span>
              <div class="edit-head-actions">
                <button
                  type="button"
                  class="editorial-link edit-reset-acq"
                  data-lb-start-crop
                  ${state.lightboxBackdropBusy || state.lightboxBakeBusy ? 'disabled' : ''}
                >${sd.crop ? '✂ Edit Crop' : '✂ Crop Original'}</button>
                ${
                  savedOrigAvailable && !backdropDraft
                    ? `<button type="button" class="editorial-link edit-reset-acq" data-lb-restore-original ${state.lightboxBackdropBusy || state.lightboxBakeBusy ? 'disabled' : ''}>Restore Original</button>`
                    : ''
                }
              </div>
            </div>
            <div class="backdrop-swatch-strip" role="radiogroup" aria-label="Choose uniform studio backdrop">
              ${STUDIO_BACKDROPS.map(
                (b) => `
                <button
                  type="button"
                  class="backdrop-swatch-pill ${activeBackdropId === b.id ? 'is-active' : ''}"
                  data-lb-backdrop-swatch="${esc(b.id)}"
                  role="radio"
                  aria-checked="${activeBackdropId === b.id ? 'true' : 'false'}"
                  title="${esc(b.desc)}"
                  ${state.lightboxBackdropBusy || state.lightboxBakeBusy ? 'disabled' : ''}
                >
                  <span class="backdrop-swatch-dot" style="background:linear-gradient(180deg, ${esc(b.top)}, ${esc(b.bottom)});"></span>
                  <span>${esc(b.shortLabel)}</span>
                </button>
              `
              ).join('')}
            </div>
            ${renderFrameSwatchStrip({
              activeId: activeFrameId,
              attrName: 'data-lb-frame',
              disabled: state.lightboxBackdropBusy || state.lightboxBakeBusy,
            })}
            <div class="edit-studio-bake-row">
              <button
                type="button"
                class="studio-action-pill ${draftActiveMode ? (draftActiveMode === 'ai-cutout' ? 'is-active' : '') : 'is-highlight'}"
                data-lb-apply-backdrop="ai-cutout"
                ${state.lightboxBackdropBusy || state.lightboxBakeBusy ? 'disabled' : ''}
                title="Removes white/cluttered backgrounds cleanly — tuned for white paper on white backgrounds"
              >✦ Smart Cutout</button>
              <button
                type="button"
                class="studio-action-pill ${draftActiveMode === 'museum-mat' ? 'is-active' : ''}"
                data-lb-apply-backdrop="museum-mat"
                ${state.lightboxBackdropBusy || state.lightboxBakeBusy ? 'disabled' : ''}
                title="Keeps the full textured paper sheet 100% intact, evens lighting & mounts evenly on the uniform backdrop"
              >▢ Paper &amp; Mat</button>
            </div>
            <div class="backdrop-flatness-row" role="radiogroup" aria-label="AI cutout edge sensitivity">
              <span class="mono backdrop-flatness-label">AI EDGE</span>
              <div class="backdrop-mode-toggle">
                ${STUDIO_CUTOUT_SENSITIVITY.map(
                  (cs) => `
                  <button
                    type="button"
                    class="backdrop-mode-pill ${activeSensitivityId === cs.id ? 'is-active' : ''}"
                    data-lb-cutout-sensitivity="${esc(cs.id)}"
                    role="radio"
                    aria-checked="${activeSensitivityId === cs.id ? 'true' : 'false'}"
                    title="${esc(cs.desc)}"
                    ${state.lightboxBackdropBusy || state.lightboxBakeBusy ? 'disabled' : ''}
                  >${esc(cs.shortLabel)}</button>
                `
                ).join('')}
              </div>
            </div>
            <div class="backdrop-flatness-row" role="radiogroup" aria-label="Paper lighting flatness and texture">
              <span class="mono backdrop-flatness-label">PAPER LIGHT</span>
              <div class="backdrop-mode-toggle">
                ${STUDIO_PAPER_FLATNESS.map(
                  (f) => `
                  <button
                    type="button"
                    class="backdrop-mode-pill ${activeFlatnessId === f.id ? 'is-active' : ''}"
                    data-lb-paper-flatness="${esc(f.id)}"
                    role="radio"
                    aria-checked="${activeFlatnessId === f.id ? 'true' : 'false'}"
                    title="${esc(f.desc)}"
                    ${state.lightboxBackdropBusy || state.lightboxBakeBusy ? 'disabled' : ''}
                  >${esc(f.shortLabel)}</button>
                `
                ).join('')}
              </div>
            </div>
            ${
              state.lightboxBackdropBusy && state.lightboxBackdropStatus
                ? `<div class="model3d-progress-bar">
                     <span class="model3d-spinner" aria-hidden="true"></span>
                     <span>${esc(state.lightboxBackdropStatus)}</span>
                   </div>`
                : ''
            }
            ${
              backdropDraft?.paperProtected && backdropDraft.protectionNote
                ? `<div class="backdrop-note-chip is-info">✓ ${esc(backdropDraft.protectionNote)}</div>`
                : ''
            }
            ${
              backdropDraft
                ? `<div class="backdrop-preview-confirm">
                     <button type="button" class="studio-action-pill is-highlight" data-lb-save-backdrop ${state.lightboxBakeBusy ? 'disabled' : ''}>
                       ${state.lightboxBakeBusy ? 'Saving…' : '✓ Save Studio Backdrop'}
                     </button>
                     <button type="button" class="studio-action-pill" data-lb-cancel-backdrop ${state.lightboxBakeBusy ? 'disabled' : ''}>
                       Cancel
                     </button>
                   </div>`
                : `<p class="edit-acquisition-hint">
                     Run <strong>Smart Cutout</strong> or <strong>Paper &amp; Mat</strong>, then tap any backdrop, matte, border, or frame to preview live — original photo stays safely backed up.
                   </p>`
            }
          </div>

          <div class="edit-model3d-box">
            <div class="edit-acquisition-head">
              <span class="mono edit-acquisition-label">INTERACTIVE 3D MODEL (.GLB)</span>
              ${
                model3d
                  ? `<button type="button" class="editorial-link edit-reset-acq" style="color:var(--danger);" data-lb-remove-3d>Remove 3D</button>`
                  : ''
              }
            </div>
            ${
              model3d
                ? `<div class="model3d-status-row">
                     <span class="source-badge is-high">◇ ${esc(model3dEngineLabel)}</span>
                     <span class="mono" style="font-size:0.68rem;color:var(--ink-muted);">
                       ${esc(model3d.fileName)}${model3d.fileSize ? ` · ${esc(formatFileSize(model3d.fileSize))}` : ''}
                     </span>
                   </div>`
                : ''
            }
            <div class="model3d-preset-grid" role="radiogroup" aria-label="3D mesh fidelity engine">
              ${GEN3D_QUALITY_PRESETS.map(
                (p) => `
                <button
                  type="button"
                  class="model3d-preset-btn ${p.id === selected3dPreset.id ? 'is-active' : ''}"
                  data-lb-3d-quality="${esc(p.id)}"
                  role="radio"
                  aria-checked="${p.id === selected3dPreset.id ? 'true' : 'false'}"
                  ${state.lightboxGen3dBusy || state.lightboxGlbBusy ? 'disabled' : ''}
                >
                  <span class="model3d-preset-top">
                    <strong>${esc(p.label)}</strong>
                    <span class="model3d-preset-tag">${esc(p.badge)}</span>
                  </span>
                  <span class="mono model3d-preset-spec">${esc(p.spec)}</span>
                </button>
              `
              ).join('')}
            </div>
            <div class="edit-studio-bake-row">
              <button
                type="button"
                class="studio-action-pill is-highlight"
                data-lb-generate-3d
                ${state.lightboxGen3dBusy || state.lightboxGlbBusy ? 'disabled' : ''}
              >
                ${
                  state.lightboxGen3dBusy
                    ? `Generating (${esc(selected3dPreset.label)})…`
                    : model3d
                    ? `✦ Regenerate · ${esc(selected3dPreset.label)} (${usedAnglesCount} ${usedAnglesCount === 1 ? 'photo' : 'angles'})`
                    : `✦ Generate · ${esc(selected3dPreset.label)} (${usedAnglesCount} ${usedAnglesCount === 1 ? 'photo' : 'angles'})`
                }
              </button>
              <label class="studio-action-pill is-file-trigger ${state.lightboxGlbBusy ? 'is-busy' : ''}" title="Upload a .glb 3D scan from iPhone Scaniverse or Polycam">
                ${state.lightboxGlbBusy ? 'Uploading .glb…' : '↑ Upload .glb Scan'}
                <input type="file" class="sr-only" accept=".glb,model/gltf-binary" data-lb-upload-glb ${state.lightboxGlbBusy || state.lightboxGen3dBusy ? 'disabled' : ''} />
              </label>
            </div>
            ${
              state.lightboxGen3dBusy && state.lightboxGen3dProgress
                ? `<div class="model3d-progress-bar">
                     <span class="model3d-spinner" aria-hidden="true"></span>
                     <span>${esc(state.lightboxGen3dProgress)}</span>
                   </div>`
                : ''
            }
            ${
              state.lightboxGen3dError
                ? `<div class="model3d-error-note">
                     <div>${esc(state.lightboxGen3dError)}</div>
                     ${
                       state.lightboxGen3dErrorCode === 'BUCKET_MIME_BLOCKED' ||
                       state.lightboxGen3dErrorCode === 'BUCKET_SIZE_LIMIT'
                         ? `<code class="model3d-sql-code">${esc(sqlBucketSnippet)}</code>`
                         : ''
                     }
                   </div>`
                : `<p class="edit-acquisition-hint">
                     ${esc(selected3dPreset.hint)} Or upload an exact LiDAR scan (.glb) from iPhone Scaniverse / Polycam.
                   </p>`
            }
          </div>

          <div class="edit-angles-box">
            <div class="edit-acquisition-head">
              <span class="mono edit-acquisition-label">3D TURNTABLE ANGLES (${frames.length})</span>
              <label class="studio-action-pill is-file-trigger ${state.lightboxAnglesBusy ? 'is-busy' : ''}">
                ${state.lightboxAnglesBusy ? 'Uploading…' : '+ Add Angles'}
                <input type="file" class="sr-only" multiple accept="image/*,.heic,.heif" data-lb-add-angles ${state.lightboxAnglesBusy ? 'disabled' : ''} />
              </label>
            </div>
            ${
              extraAngles.length
                ? `
              <div class="angle-filmstrip">
                <div class="angle-chip is-cover">
                  <img src="${esc(item.thumbSrc || item.imageSrc)}" alt="Cover angle" />
                  <span class="angle-chip-num">1</span>
                </div>
                ${extraAngles
                  .map(
                    (a, aIdx) => `
                  <div class="angle-chip">
                    <img src="${esc(a.thumbSrc || a.imageSrc)}" alt="Angle ${aIdx + 2}" />
                    <span class="angle-chip-num">${aIdx + 2}</span>
                    <div class="angle-chip-ctrls">
                      ${aIdx > 0 ? `<button type="button" data-lb-move-angle="${aIdx}" data-dir="-1" title="Move earlier">‹</button>` : ''}
                      ${aIdx < extraAngles.length - 1 ? `<button type="button" data-lb-move-angle="${aIdx}" data-dir="1" title="Move later">›</button>` : ''}
                      <button type="button" data-lb-del-angle="${aIdx}" title="Remove angle">✕</button>
                    </div>
                  </div>
                `
                  )
                  .join('')}
              </div>
            `
                : `<p class="edit-acquisition-hint">Upload extra photos walked around a 3D piece to power multi-view 3D generation and 360° photo rotation.</p>`
            }
          </div>

          <div class="edit-studio-box">
            <div class="edit-acquisition-head">
              <span class="mono edit-acquisition-label">STUDIO POLISH &amp; FRAMING</span>
              ${
                hasCustomStudioSettings(sd)
                  ? `<button type="button" class="editorial-link edit-reset-acq" data-lb-reset-studio>Reset grade</button>`
                  : ''
              }
            </div>
            <div class="studio-preset-strip">
              ${STUDIO_PRESETS.map(
                (p) => `
                <button
                  type="button"
                  class="studio-preset-pill ${sd.preset === p.id ? 'is-active' : ''}"
                  data-lb-studio-preset="${esc(p.id)}"
                  title="${esc(p.desc)}"
                >${esc(p.label)}</button>
              `
              ).join('')}
            </div>
            <div class="edit-studio-crop-row">
              <button
                type="button"
                class="studio-action-pill ${state.lightboxCropping || sd.crop ? 'is-active' : ''}"
                data-lb-start-crop
                ${state.lightboxBakeBusy || state.lightboxBackdropBusy ? 'disabled' : ''}
                title="Crop directly on the untouched original photo before straightening or edge trimming"
              >
                ${state.lightboxCropping ? '✂ Cropping Original…' : sd.crop ? '✂ Edit Original Crop' : '✂ Crop Original'}
              </button>
              ${
                sd.crop
                  ? `<button type="button" class="studio-action-pill" data-lb-clear-crop ${state.lightboxBakeBusy || state.lightboxBackdropBusy ? 'disabled' : ''}>Clear Crop</button>`
                  : ''
              }
            </div>
            ${
              sd.crop
                ? `<div class="backdrop-note-chip is-info">✓ Cropped to ${Math.round(sd.crop.w * 100)}% × ${Math.round(sd.crop.h * 100)}% of original — Straighten &amp; Edge Trim apply within this crop.</div>`
                : ''
            }
            <div class="studio-sliders-grid">
              <label class="studio-slider-field">
                <span>Exposure <strong id="lb-sv-exposure">${sd.exposure >= 0 ? `+${sd.exposure}` : sd.exposure}%</strong></span>
                <input type="range" min="-20" max="25" step="1" value="${sd.exposure}" data-lb-studio-slider="exposure" />
              </label>
              <label class="studio-slider-field">
                <span>Contrast <strong id="lb-sv-contrast">${sd.contrast >= 0 ? `+${sd.contrast}` : sd.contrast}%</strong></span>
                <input type="range" min="-15" max="30" step="1" value="${sd.contrast}" data-lb-studio-slider="contrast" />
              </label>
              <label class="studio-slider-field">
                <span>Straighten <strong id="lb-sv-tilt">${sd.tilt > 0 ? `+${sd.tilt}` : sd.tilt}°</strong></span>
                <input type="range" min="-8" max="8" step="0.5" value="${sd.tilt}" data-lb-studio-slider="tilt" />
              </label>
              <label class="studio-slider-field">
                <span>Edge Trim <strong id="lb-sv-trim">${sd.trim}%</strong></span>
                <input type="range" min="0" max="20" step="1" value="${sd.trim}" data-lb-studio-slider="trim" />
              </label>
            </div>
            <div class="edit-studio-bake-row">
              <button type="button" class="studio-action-pill is-highlight" data-lb-bake-studio ${state.lightboxBakeBusy ? 'disabled' : ''}>
                ${state.lightboxBakeBusy ? 'Polishing photo…' : '✦ Auto White-Balance & Bake'}
              </button>
              <button type="button" class="studio-action-pill" data-lb-rotate-90 ${state.lightboxBakeBusy ? 'disabled' : ''}>
                ↻ Rotate 90°
              </button>
            </div>
          </div>

          <div class="edit-acquisition-box">
            <div class="edit-acquisition-head">
              <span class="mono edit-acquisition-label">GALLERY PRICING &amp; STATUS</span>
              ${
                acq?.isCustomPrice || acq?.isCustomSold
                  ? `<button type="button" class="editorial-link edit-reset-acq" data-reset-edit-acq data-default-sold="${acq?.defaultSold ? 'sold' : 'available'}">Reset to auto</button>`
                  : ''
              }
            </div>
            <div class="intake-grid">
              <div class="field">
                <label for="lb-edit-price">Price (USD)</label>
                <div class="price-input-wrap">
                  <span class="price-prefix" aria-hidden="true">$</span>
                  <input
                    id="lb-edit-price"
                    class="input mono"
                    type="text"
                    inputmode="numeric"
                    name="customPrice"
                    value="${esc(customPriceDisplay)}"
                    placeholder="${esc(defaultPricePlain)} (auto)"
                  />
                </div>
              </div>
              <div class="field">
                <label>Availability</label>
                <div class="status-segmented" role="radiogroup" aria-label="Artwork availability">
                  <label class="status-seg-opt">
                    <input type="radio" name="customSoldChoice" value="available" ${!acq?.sold ? 'checked' : ''} />
                    <span class="status-seg-pill is-avail"><span class="avail-dot" aria-hidden="true"></span>Available</span>
                  </label>
                  <label class="status-seg-opt">
                    <input type="radio" name="customSoldChoice" value="sold" ${acq?.sold ? 'checked' : ''} />
                    <span class="status-seg-pill is-sold"><span class="sold-dot" aria-hidden="true"></span>Sold</span>
                  </label>
                </div>
                <input type="hidden" name="customSoldMode" value="${esc(customSoldVal)}" />
              </div>
            </div>
            <p class="edit-acquisition-hint">
              Leave price blank for auto (${esc(formatUsdPrice(acq?.defaultPrice || 5000))}), or type any dollar amount (e.g. 2,500).
            </p>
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
    if (showingCrop && state.lightboxCropRect) {
      updateCropOverlayDom(state.lightboxCropRect);
      const cropImg = document.getElementById('lb-crop-img');
      if (cropImg && !cropImg.complete) {
        cropImg.addEventListener(
          'load',
          () => {
            if (state.lightboxCropping && state.lightboxCropRect) {
              updateCropOverlayDom(state.lightboxCropRect);
            }
          },
          { once: true }
        );
      }
    } else if (state.lightboxStudioDraft) {
      const stageImg = document.getElementById('lb-stage-img');
      if (stageImg && !stageImg.complete) {
        stageImg.addEventListener('load', () => applyLiveStudioPreviewToLightbox(), { once: true });
      }
    }
    return;
  }

  const meta = item.metadata || {};
  const curatorAcqControls = isCurator
    ? `
      <div class="acquisition-curator-bar">
        <button
          class="btn btn-sm acquisition-curator-toggle ${acq?.sold ? 'is-available-action' : 'is-sold-action'}"
          type="button"
          data-toggle-sold="${esc(item.id)}"
        >
          ${
            acq?.sold
              ? `<span class="avail-dot" aria-hidden="true"></span>Mark Available`
              : `<span class="sold-dot" aria-hidden="true"></span>Mark as Sold`
          }
        </button>
        <button class="btn btn-sm btn-ghost" type="button" data-lb-start-edit="price">Edit Price &amp; Info</button>
      </div>
    `
    : '';

  const acquisitionHtml = acq?.sold
    ? `
      <div class="acquisition-card is-sold">
        <div class="acquisition-top">
          <span class="acquisition-status is-sold"><span class="sold-dot" aria-hidden="true"></span>SOLD</span>
          <span class="acquisition-price is-sold">${esc(acq.priceFormatted)}</span>
        </div>
        <p class="acquisition-note">Acquired · Held in private collection</p>
        <button class="btn btn-sm acquisition-btn" type="button" data-open-inquiry="${esc(item.id)}">Inquire About Similar Works</button>
        ${curatorAcqControls}
      </div>
    `
    : `
      <div class="acquisition-card">
        <div class="acquisition-top">
          <span class="acquisition-status is-available"><span class="avail-dot" aria-hidden="true"></span>AVAILABLE</span>
          <span class="acquisition-price">${esc(acq?.priceFormatted || '$2,000')} <span class="acquisition-currency">USD</span></span>
        </div>
        <p class="acquisition-note">Original work · Available for private acquisition</p>
        <button class="btn btn-primary acquisition-btn" type="button" data-open-inquiry="${esc(item.id)}">Inquire to Acquire ↗</button>
        ${curatorAcqControls}
      </div>
    `;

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

      ${acquisitionHtml}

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
          <dd class="meta-value">${renderSourceBadge(meta)} <span style="font-size:0.76rem;color:var(--ink-secondary);">${esc(meta.dateSourceLabel || 'Manual')}${meta.source ? ` · ${esc(meta.source)}` : ''}</span></dd>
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
          ${isCurator ? `<button class="btn btn-sm" type="button" data-lb-start-edit>Edit</button>` : ''}
        </div>
        ${
          isCurator
            ? state.confirmDeleteId === item.id
              ? `<div style="display:flex;gap:0.4rem;align-items:center;">
                  <button class="btn btn-sm btn-danger" type="button" data-confirm-delete="${esc(item.id)}">Confirm delete</button>
                  <button class="btn btn-sm" type="button" data-cancel-delete>Cancel</button>
                </div>`
              : `<button class="btn btn-sm btn-ghost" style="color:var(--danger);" type="button" data-ask-delete="${esc(item.id)}">Delete</button>`
            : ''
        }
      </div>
    </div>
  `;
}

// ============================================================================
// Collector Acquisition Inquiry Modal (Recipient Email Kept Hidden From UI)
// ============================================================================

function getInquiryRecipient() {
  // Assembled dynamically at send time so no email address is rendered in page markup or link hover
  return ['rebecca.schepps', 'gmail.com'].join('@');
}

function buildInquirySubject(item) {
  return `${item.title} — INQUIRY`;
}

function openInquiryModal(id) {
  const item = getIndexedArtworks().find((x) => x.id === id);
  if (!item) return;
  state.inquiryId = item.id;
  renderInquiryModal(item);
  const el = document.getElementById('inquiry-overlay');
  el.classList.add('is-open');
  el.setAttribute('aria-hidden', 'false');
}

function closeInquiryModal() {
  state.inquiryId = null;
  const el = document.getElementById('inquiry-overlay');
  if (!el) return;
  el.classList.remove('is-open');
  el.setAttribute('aria-hidden', 'true');
}

function renderInquiryModal(item) {
  const body = document.getElementById('inquiry-modal-body');
  if (!body || !item) return;
  const acq = item.acquisition;
  const subject = buildInquirySubject(item);

  body.innerHTML = `
    <div class="inquiry-artwork-strip">
      <div class="inquiry-thumb protected-media">
        <img src="${esc(item.thumbSrc || item.imageSrc)}" alt="${esc(item.title)}" draggable="false" />
        <span class="img-protect-shield" aria-hidden="true"></span>
      </div>
      <div style="min-width:0;display:flex;flex-direction:column;gap:0.2rem;">
        <span class="mono" style="font-size:0.68rem;color:var(--ink-muted);">${esc(item.call.full)}</span>
        <strong class="serif" style="font-size:1.1rem;font-weight:400;line-height:1.2;">${esc(item.title)}</strong>
        <span class="mono" style="font-size:0.74rem;color:var(--ink-secondary);">
          ${
            acq?.sold
              ? `<span class="inline-acq is-sold"><span class="sold-dot" aria-hidden="true"></span>Sold · <span class="acq-strike">${esc(acq.priceFormatted)}</span></span>`
              : `${esc(acq?.priceFormatted || '$2,000')} USD · Available`
          }
        </span>
      </div>
    </div>

    <form id="inquiry-form" style="display:flex;flex-direction:column;gap:0.9rem;">
      <div class="field">
        <label>Subject</label>
        <input class="input mono" type="text" name="subject" value="${esc(subject)}" readonly style="background:var(--surface);color:var(--ink-secondary);" />
      </div>
      <div class="field">
        <label for="inquiry-name">Your Name (Optional)</label>
        <input id="inquiry-name" class="input" type="text" name="senderName" placeholder="Collector or gallery name" autocomplete="name" />
      </div>
      <div class="field">
        <label for="inquiry-note">Note (Optional)</label>
        <textarea id="inquiry-note" class="textarea" name="note" rows="3" placeholder="${
          acq?.sold
            ? 'Ask about similar available pieces or future releases from The Dov Archive…'
            : 'Ask about acquisition, framing, provenance, or viewing this original piece…'
        }"></textarea>
      </div>
      <p class="mono" style="margin:0;font-size:0.69rem;color:var(--ink-muted);">
        Opens your email app with the inquiry subject and artwork details pre-filled.
      </p>
      <div style="display:flex;gap:0.5rem;justify-content:flex-end;">
        <button class="btn btn-sm" type="button" data-close-inquiry>Cancel</button>
        <button class="btn btn-primary" type="submit">Send Inquiry ↗</button>
      </div>
    </form>
  `;
}

function launchInquiryEmail(item, senderName, note) {
  const subject = buildInquirySubject(item);
  const acq = item.acquisition;
  const lines = [
    'Hello,',
    '',
    acq?.sold
      ? `I am writing to inquire about similar works to "${item.title}" (${item.call.full}), currently marked SOLD in The Dov Archive.`
      : `I would like to inquire about acquiring "${item.title}" (${item.call.full}), listed at ${acq?.priceFormatted || ''} USD in The Dov Archive.`,
    '',
  ];
  if (note) {
    lines.push(note, '');
  }
  lines.push(
    `Work: ${item.title}`,
    `Catalog No.: ${item.call.full}`,
    `Status: ${acq?.sold ? `Sold (${acq.priceFormatted})` : `Available (${acq?.priceFormatted || ''} USD)`}`,
    `Link: ${plateShareUrl(item)}`
  );
  if (senderName) {
    lines.push('', `Best regards,`, senderName);
  }

  const mailtoUrl = `mailto:${getInquiryRecipient()}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
  window.location.href = mailtoUrl;
  closeInquiryModal();
  showToast(`Opening email inquiry for “${item.title}”.`);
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
  document.getElementById('setting-drive-folder').value = `https://drive.google.com/drive/folders/${getConfiguredDriveFolderId()}`;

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

async function refreshAuthAndUI(sessionOverride = undefined) {
  state.auth = sessionOverride !== undefined
    ? await resolveAuthFromSession(sessionOverride)
    : await getAuthSession();
  renderApp();
  if (state.lightboxId) renderLightbox();
  if (document.getElementById('auth-overlay').classList.contains('is-open')) {
    renderAuthModal();
  }
}

async function seedCloudSamples() {
  if (!isCloudConfigured || !state.auth.isCurator || state.seedingSamples) return;
  state.seedingSamples = true;
  renderApp();
  let uploaded = 0;
  try {
    for (const s of SAMPLE_ARTWORKS) {
      const created = await createArtworkRecord(
        {
          title: s.title,
          date: s.date,
          time: s.time,
          subject: s.subject,
          medium: s.medium,
          paper: s.paper,
          story: s.story,
          tags: s.tags,
          favorite: s.favorite,
          imageSrc: s.imageSrc,
          palette: s.palette,
          metadata: s.metadata,
        },
        state.artworks
      );
      state.artworks.unshift(created);
      uploaded += 1;
    }
    showToast(`Uploaded ${uploaded} sample artworks to your live cloud gallery.`);
  } catch (err) {
    showToast(`Sample upload failed: ${err?.message || 'Check Storage RLS policies.'}`);
  } finally {
    state.seedingSamples = false;
    renderApp();
  }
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
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');
  const sidebarOpenBtn = document.getElementById('sidebar-open-btn');
  const sidebarCollapseBtn = document.getElementById('sidebar-collapse-btn');

  const closeMobileSidebar = () => {
    document.body.classList.remove('is-sidebar-mobile-open');
    sidebarBackdrop?.setAttribute('aria-hidden', 'true');
    if (window.innerWidth < 960) sidebarOpenBtn?.setAttribute('aria-expanded', 'false');
  };

  const syncSidebarAria = () => {
    const isDesktop = window.innerWidth >= 960;
    const isExpanded = isDesktop
      ? !document.body.classList.contains('is-sidebar-collapsed')
      : document.body.classList.contains('is-sidebar-mobile-open');
    sidebarOpenBtn?.setAttribute('aria-expanded', String(isExpanded));
  };

  if (localStorage.getItem('archive_sidebar_collapsed') === '1') {
    document.body.classList.add('is-sidebar-collapsed');
  }
  syncSidebarAria();

  sidebarCollapseBtn?.addEventListener('click', () => {
    if (window.innerWidth >= 960) {
      document.body.classList.add('is-sidebar-collapsed');
      localStorage.setItem('archive_sidebar_collapsed', '1');
      syncSidebarAria();
      if (state.view === 'exhibition') renderApp();
    } else {
      closeMobileSidebar();
    }
  });

  sidebarOpenBtn?.addEventListener('click', () => {
    if (window.innerWidth >= 960) {
      document.body.classList.remove('is-sidebar-collapsed');
      localStorage.setItem('archive_sidebar_collapsed', '0');
      syncSidebarAria();
      if (state.view === 'exhibition') renderApp();
    } else {
      const opening = !document.body.classList.contains('is-sidebar-mobile-open');
      document.body.classList.toggle('is-sidebar-mobile-open', opening);
      sidebarBackdrop?.setAttribute('aria-hidden', String(!opening));
      syncSidebarAria();
    }
  });

  sidebarBackdrop?.addEventListener('click', closeMobileSidebar);

  const goHome = () => {
    state.view = 'exhibition';
    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: 'instant' });
    renderApp();
  };
  document.getElementById('brand-home-btn').addEventListener('click', goHome);
  document.getElementById('topbar-home-btn')?.addEventListener('click', goHome);

  document.querySelectorAll('.nav-link').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.view = btn.dataset.view;
      closeMobileSidebar();
      window.scrollTo({ top: 0, behavior: 'instant' });
      renderApp();
    });
  });

  document.querySelectorAll('[data-sidebar-layout]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.view = 'exhibition';
      state.exhibitionLayout = btn.dataset.sidebarLayout;
      closeMobileSidebar();
      window.scrollTo({ top: 0, behavior: 'instant' });
      renderApp();
    });
  });

  document.getElementById('sidebar-status-pill')?.addEventListener('click', () => {
    state.view = 'exhibition';
    state.exhibitionLayout = 'canvas';
    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: 'instant' });
    renderApp();
  });

  const shareArchive = () => {
    copyText(plateShareUrl(null), `Copied link to The ${state.profile.childName} Archive.`);
    closeMobileSidebar();
  };
  document.getElementById('share-archive-btn').addEventListener('click', shareArchive);
  document.getElementById('topbar-share-btn')?.addEventListener('click', shareArchive);
  document.getElementById('topbar-deposit-btn')?.addEventListener('click', () => openDepositDrawer('files'));

  const applyTheme = (mode) => {
    const isDark = mode === 'dark';
    if (isDark) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    localStorage.setItem('archive_theme_v3', isDark ? 'dark' : 'light');
    document.getElementById('theme-day-btn')?.classList.toggle('is-active', !isDark);
    document.getElementById('theme-night-btn')?.classList.toggle('is-active', isDark);
  };

  applyTheme(localStorage.getItem('archive_theme_v3') === 'dark' ? 'dark' : 'light');
  document.getElementById('theme-toggle-btn').addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    applyTheme(isDark ? 'light' : 'dark');
  });
  document.querySelectorAll('[data-set-theme]').forEach((btn) => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.setTheme));
  });

  // Curator auth entry & sign-out
  const handleSignOut = async () => {
    closeMobileSidebar();
    await signOutCurator();
    closeDepositDrawer();
    closeSettingsDrawer();
    state.lightboxEditing = false;
    state.driveScanned = false;
    state.driveFiles = [];
    state.driveSelected.clear();
    state.driveError = null;
    await refreshAuthAndUI(null);
    showToast('Signed out of Curator Mode.');
  };
  document.getElementById('sign-out-btn').addEventListener('click', handleSignOut);
  document.getElementById('sidebar-curator-btn')?.addEventListener('click', () => {
    closeMobileSidebar();
    openAuthModal();
  });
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
    const copySql = e.target.closest('#auth-copy-sql-btn');
    if (copySql) {
      return copyText(copySql.dataset.copySql, 'Copied SQL — paste & run in Supabase SQL Editor.');
    }
    if (e.target.closest('#auth-recheck-btn')) {
      await refreshAuthAndUI();
      if (state.auth.isCurator) {
        closeAuthModal();
        showToast('Curator access verified — welcome!');
      } else {
        showToast('Still not listed in archive_curators yet.');
      }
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
        const { data, error } = await signInWithPassword(email, password);
        if (error) throw error;
        await refreshAuthAndUI(data?.session);
        if (state.auth.isCurator) {
          closeAuthModal();
          showToast('Signed in to Curator Mode.');
          return;
        }
      }
    } catch (err) {
      state.authMessage = { error: true, text: err?.message || 'Sign-in failed. Check your email and password.' };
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
  document.getElementById('sort-select').addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    if (state.sortBy === 'random') reseedShuffle(state.artworks);
    renderApp();
  });
  document.getElementById('search-input').addEventListener('input', (e) => {
    state.search = e.target.value;
    renderApp();
  });
  document.getElementById('mobile-filter-toggle').addEventListener('click', (e) => {
    const open = document.getElementById('filter-controls').classList.toggle('is-open');
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });

  // Floating translucent Cosmos dock (Exhibition homepage)
  const cosmosDock = document.getElementById('cosmos-dock');
  document.getElementById('cosmos-search-input').addEventListener('input', (e) => {
    state.search = e.target.value;
    const ribbonSearch = document.getElementById('search-input');
    if (ribbonSearch && ribbonSearch.value !== state.search) ribbonSearch.value = state.search;
    renderApp();
  });
  cosmosDock.addEventListener('change', (e) => {
    if (e.target.id === 'cosmos-age-select') {
      state.filterAge = e.target.value;
      renderApp();
    }
  });
  cosmosDock.addEventListener('click', (e) => {
    const layoutBtn = e.target.closest('[data-exhibition-layout]');
    if (layoutBtn) {
      const next = layoutBtn.dataset.exhibitionLayout;
      state.exhibitionLayout = ['canvas', 'timeline', 'editorial'].includes(next) ? next : 'canvas';
      renderApp();
      return;
    }

    const quickSortBtn = e.target.closest('[data-quick-sort]');
    if (quickSortBtn) {
      const nextSort = quickSortBtn.dataset.quickSort;
      state.sortBy = nextSort;
      if (nextSort === 'random') reseedShuffle(state.artworks);
      renderApp();
      return;
    }

    const quickSubjBtn = e.target.closest('[data-quick-subject]');
    if (quickSubjBtn) {
      const chosen = quickSubjBtn.dataset.quickSubject;
      if (chosen === 'all') {
        state.filterSubject = 'all';
        state.filterAge = 'all';
      } else {
        state.filterSubject = state.filterSubject === chosen ? 'all' : chosen;
      }
      renderApp();
      return;
    }

    const jumpYearBtn = e.target.closest('[data-jump-year]');
    if (jumpYearBtn) {
      const yr = jumpYearBtn.dataset.jumpYear;
      const target = document.getElementById(`timeline-year-${yr}`);
      if (target) {
        setActiveTimelineYear(yr);
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    if (e.target.closest('#reset-filters-btn')) {
      state.filterAge = 'all';
      state.filterSubject = 'all';
      state.search = '';
      document.getElementById('search-input').value = '';
      document.getElementById('cosmos-search-input').value = '';
      renderApp();
    }
  });

  const appView = document.getElementById('app-view');

  // Disambiguate dragging to orbit a live 3D card (>6px) from clicking it to open the Lightbox
  let card3dPointer = null;
  let card3dDraggedUntil = 0;

  appView.addEventListener(
    'pointerdown',
    (e) => {
      const viewer = e.target?.closest?.('model-viewer.card-model-viewer');
      if (!viewer) {
        card3dPointer = null;
        return;
      }
      card3dPointer = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        dragged: false,
      };
    },
    { capture: true, passive: true }
  );

  window.addEventListener(
    'pointermove',
    (e) => {
      if (!card3dPointer || e.pointerId !== card3dPointer.pointerId) return;
      if (!card3dPointer.dragged && Math.hypot(e.clientX - card3dPointer.startX, e.clientY - card3dPointer.startY) > 6) {
        card3dPointer.dragged = true;
        card3dDraggedUntil = Date.now() + 450;
      }
    },
    { capture: true, passive: true }
  );

  const finishCard3dPointer = (e) => {
    if (!card3dPointer || e.pointerId !== card3dPointer.pointerId) return;
    if (card3dPointer.dragged) {
      card3dDraggedUntil = Date.now() + 450;
    }
    card3dPointer = null;
  };
  window.addEventListener('pointerup', finishCard3dPointer, { capture: true, passive: true });
  window.addEventListener('pointercancel', finishCard3dPointer, { capture: true, passive: true });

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

    const inquiryBtn = e.target.closest('[data-open-inquiry]');
    if (inquiryBtn) {
      e.stopPropagation();
      return openInquiryModal(inquiryBtn.dataset.openInquiry);
    }

    const editBtn = e.target.closest('[data-open-edit]');
    if (editBtn) return openLightbox(editBtn.dataset.openEdit, true);

    const lbTrigger = e.target.closest('[data-open-lightbox]');
    if (lbTrigger) {
      if (lbTrigger.classList.contains('is-3d-plate') && Date.now() < card3dDraggedUntil) {
        return;
      }
      return openLightbox(lbTrigger.dataset.openLightbox, false);
    }

    const layoutBtn = e.target.closest('[data-exhibition-layout]');
    if (layoutBtn) {
      const next = layoutBtn.dataset.exhibitionLayout;
      state.exhibitionLayout = ['canvas', 'timeline', 'editorial'].includes(next) ? next : 'canvas';
      renderApp();
      return;
    }

    const quickSortBtn = e.target.closest('[data-quick-sort]');
    if (quickSortBtn) {
      const nextSort = quickSortBtn.dataset.quickSort;
      state.sortBy = nextSort;
      if (nextSort === 'random') reseedShuffle(state.artworks);
      renderApp();
      return;
    }

    const quickSubjBtn = e.target.closest('[data-quick-subject]');
    if (quickSubjBtn) {
      const chosen = quickSubjBtn.dataset.quickSubject;
      state.filterSubject = chosen === 'all' || state.filterSubject === chosen ? 'all' : chosen;
      renderApp();
      return;
    }

    const jumpYearBtn = e.target.closest('[data-jump-year]');
    if (jumpYearBtn) {
      const yr = jumpYearBtn.dataset.jumpYear;
      const target = document.getElementById(`timeline-year-${yr}`);
      if (target) {
        setActiveTimelineYear(yr);
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }

    const yearsOrderBtn = e.target.closest('[data-years-order]');
    if (yearsOrderBtn) { state.yearsOrder = yearsOrderBtn.dataset.yearsOrder; renderApp(); return; }

    const jumpAgeSecBtn = e.target.closest('[data-jump-age-section]');
    if (jumpAgeSecBtn) {
      const target = document.getElementById(`years-age-${jumpAgeSecBtn.dataset.jumpAgeSection}`);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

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
      const cosmosSearch = document.getElementById('cosmos-search-input');
      if (cosmosSearch) cosmosSearch.value = '';
      renderApp();
      return;
    }

    if (e.target.closest('#empty-deposit-btn')) return openDepositDrawer('files');
    if (e.target.closest('#empty-drive-btn')) return openDepositDrawer('drive');
    if (e.target.closest('#seed-cloud-samples-btn')) seedCloudSamples();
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
    const st = getStudioImageStyle(item.metadata?.studio);
    previewImg.style.filter = st.filter === 'none' ? '' : st.filter;
    previewCall.textContent = item.call.full;
    previewAge.textContent = item.age.short;
    previewCard.classList.add('is-visible');
  });

  appView.addEventListener('mouseout', (e) => {
    const row = e.target.closest('[data-preview-id]');
    if (row && !row.contains(e.relatedTarget)) previewCard.classList.remove('is-visible');
  });

  // Deposit drawer & Google Drive Sync
  document.getElementById('open-deposit-btn').addEventListener('click', () => openDepositDrawer('files'));
  document.getElementById('masthead-upload-btn').addEventListener('click', () => openDepositDrawer('files'));
  document.getElementById('masthead-drive-btn').addEventListener('click', () => openDepositDrawer('drive'));
  document.getElementById('close-deposit-btn').addEventListener('click', closeDepositDrawer);
  document.getElementById('deposit-overlay').addEventListener('click', (e) => {
    if (e.target.id === 'deposit-overlay') closeDepositDrawer();
  });
  document.querySelectorAll('[data-deposit-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchDepositTab(btn.dataset.depositTab));
  });

  const driveMount = document.getElementById('drive-sync-mount');
  driveMount.addEventListener('submit', (e) => {
    if (e.target.id !== 'drive-folder-form') return;
    e.preventDefault();
    const inputVal = document.getElementById('drive-folder-input')?.value || '';
    scanDriveFolder(inputVal);
  });
  driveMount.addEventListener('change', (e) => {
    const check = e.target.closest('[data-drive-check]');
    if (!check) return;
    const id = check.dataset.driveCheck;
    if (check.checked) state.driveSelected.add(id);
    else state.driveSelected.delete(id);
    renderDrivePanel();
  });
  driveMount.addEventListener('click', (e) => {
    if (e.target.closest('#drive-retry-btn')) return scanDriveFolder();
    if (e.target.closest('#drive-select-new-btn')) {
      state.driveSelected = new Set(
        state.driveFiles
          .filter((f) => !isDriveFileImported(f) && !isDriveFileQueued(f))
          .map((f) => f.id)
      );
      renderDrivePanel();
      return;
    }
    if (e.target.closest('#drive-clear-sel-btn')) {
      state.driveSelected.clear();
      renderDrivePanel();
      return;
    }
    if (e.target.closest('#drive-load-examiner-btn')) return importSelectedDriveFiles('review');
    if (e.target.closest('#drive-quick-publish-btn')) return importSelectedDriveFiles('publish');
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
  document.getElementById('clear-queue-btn').addEventListener('click', () => {
    state.intakeQueue = [];
    renderDepositBackdropBar();
    renderIntakeQueue();
  });
  document.getElementById('commit-intake-btn').addEventListener('click', commitIntakeQueue);

  const depositBackdropMount = document.getElementById('deposit-backdrop-bar');
  if (depositBackdropMount) {
    depositBackdropMount.addEventListener('click', async (e) => {
      if (e.target.closest('[data-deposit-toggle-auto-backdrop]')) {
        state.backdropPrefs = {
          ...state.backdropPrefs,
          autoApply: !state.backdropPrefs.autoApply,
        };
        saveBackdropPrefs(state.backdropPrefs);
        renderDepositBackdropBar();
        return;
      }

      const swatchBtn = e.target.closest('[data-deposit-backdrop]');
      if (swatchBtn) {
        const nextBackdrop = swatchBtn.getAttribute('data-deposit-backdrop');
        if (!nextBackdrop || state.intakeQueue.some((q) => q.studioBusy)) return;
        state.backdropPrefs = { ...state.backdropPrefs, backdrop: nextBackdrop };
        saveBackdropPrefs(state.backdropPrefs);
        renderDepositBackdropBar();
        // Instantly update all queued items that already have a studio backdrop active (uses cached cutout!)
        await applyStudioBackdropToAllQueued({ backdrop: nextBackdrop, forceAll: false });
        return;
      }

      const modeBtn = e.target.closest('[data-deposit-backdrop-mode]');
      if (modeBtn) {
        const nextMode = modeBtn.getAttribute('data-deposit-backdrop-mode');
        if (!nextMode || state.intakeQueue.some((q) => q.studioBusy)) return;
        state.backdropPrefs = { ...state.backdropPrefs, mode: nextMode };
        saveBackdropPrefs(state.backdropPrefs);
        renderDepositBackdropBar();
        return;
      }

      const sensBtn = e.target.closest('[data-deposit-cutout-sensitivity]');
      if (sensBtn) {
        const nextSens = sensBtn.getAttribute('data-deposit-cutout-sensitivity');
        if (!nextSens || state.intakeQueue.some((q) => q.studioBusy)) return;
        state.backdropPrefs = { ...state.backdropPrefs, cutoutSensitivity: nextSens };
        saveBackdropPrefs(state.backdropPrefs);
        renderDepositBackdropBar();
        await applyStudioBackdropToAllQueued({ cutoutSensitivity: nextSens, forceAll: false });
        return;
      }

      const flatBtn = e.target.closest('[data-deposit-paper-flatness]');
      if (flatBtn) {
        const nextFlat = flatBtn.getAttribute('data-deposit-paper-flatness');
        if (!nextFlat || state.intakeQueue.some((q) => q.studioBusy)) return;
        state.backdropPrefs = { ...state.backdropPrefs, paperFlatness: nextFlat };
        saveBackdropPrefs(state.backdropPrefs);
        renderDepositBackdropBar();
        // Instantly update active queued items with the new lighting flatness (uses cached cutout!)
        await applyStudioBackdropToAllQueued({ paperFlatness: nextFlat, forceAll: false });
        return;
      }

      const frameBtn = e.target.closest('[data-deposit-frame]');
      if (frameBtn) {
        const nextFrame = frameBtn.getAttribute('data-deposit-frame');
        if (!nextFrame || state.intakeQueue.some((q) => q.studioBusy)) return;
        state.backdropPrefs = { ...state.backdropPrefs, frame: nextFrame };
        saveBackdropPrefs(state.backdropPrefs);
        renderDepositBackdropBar();
        // Instantly re-frame active queued items reusing cached cutouts
        await applyStudioBackdropToAllQueued({ frame: nextFrame, forceAll: false });
        return;
      }

      if (e.target.closest('[data-deposit-apply-all-backdrop]')) {
        if (state.intakeQueue.some((q) => q.studioBusy)) return;
        await applyStudioBackdropToAllQueued({
          mode: state.backdropPrefs.mode,
          backdrop: state.backdropPrefs.backdrop,
          paperFlatness: state.backdropPrefs.paperFlatness,
          cutoutSensitivity: state.backdropPrefs.cutoutSensitivity,
          frame: state.backdropPrefs.frame,
          forceAll: true,
        });
        const cfg = getStudioBackdropConfig(state.backdropPrefs.backdrop);
        const fCfg = getStudioFrameConfig(state.backdropPrefs.frame);
        showToast(
          `Applied ${cfg.label}${fCfg.id !== 'none' ? ` + ${fCfg.label}` : ''} across all queued uploads.`
        );
      }
    });
  }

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
  intakeQueueEl.addEventListener('change', async (e) => {
    const addAnglesQid = e.target.dataset.qAddAngles;
    if (addAnglesQid) {
      const files = e.target.files;
      e.target.value = '';
      if (files?.length) await addAnglesToIntakeItem(addAnglesQid, files);
      return;
    }
    const addGlbQid = e.target.dataset.qAddGlb;
    if (addGlbQid) {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (file) {
        const it = state.intakeQueue.find((x) => x.queueId === addGlbQid);
        if (it) {
          it.model3dFile = file;
          if (it.medium === 'Tempera & Acrylic') it.medium = 'Clay & 3D Object';
          renderIntakeQueue();
          showToast(`Attached 3D scan "${file.name}".`);
        }
      }
      return;
    }
    const field = e.target.dataset.qField, qid = e.target.dataset.qid;
    if (!field || !qid) return;
    const item = state.intakeQueue.find((x) => x.queueId === qid);
    if (!item) return;
    item[field] = e.target.value;
    if (field === 'subject' || field === 'date') renderIntakeQueue();
  });
  intakeQueueEl.addEventListener('click', async (e) => {
    if (e.target.closest('#combine-3d-queue-btn')) {
      combineIntakeQueueInto3D();
      return;
    }

    const clearGlbBtn = e.target.closest('[data-q-clear-glb]');
    if (clearGlbBtn) {
      const it = state.intakeQueue.find((x) => x.queueId === clearGlbBtn.dataset.qClearGlb);
      if (it) {
        it.model3dFile = null;
        renderIntakeQueue();
      }
      return;
    }

    const backdropModeBtn = e.target.closest('[data-q-backdrop-mode]');
    if (backdropModeBtn) {
      const qid = backdropModeBtn.getAttribute('data-q-backdrop-mode');
      const nextMode = backdropModeBtn.getAttribute('data-mode') || 'original';
      const it = state.intakeQueue.find((x) => x.queueId === qid);
      if (it && !it.studioBusy) {
        it.studio = {
          ...(it.studio || { preset: 'museum', autoPolished: true, rotate90: 0, trim: 0 }),
          backdropMode: nextMode,
          backdrop: state.backdropPrefs.backdrop,
          autoPolished: nextMode === 'original' ? false : true,
        };
        await rebuildIntakeVisuals(it);
      }
      return;
    }

    const polishBtn = e.target.closest('[data-q-polish]');
    if (polishBtn) {
      const it = state.intakeQueue.find((x) => x.queueId === polishBtn.dataset.qPolish);
      if (it && !it.studioBusy) {
        it.studio = it.studio || { preset: 'museum', autoPolished: false, rotate90: 0, trim: 0, backdropMode: 'original' };
        it.studio.autoPolished = !it.studio.autoPolished;
        await rebuildIntakeVisuals(it);
      }
      return;
    }

    const rotBtn = e.target.closest('[data-q-rotate]');
    if (rotBtn) {
      const it = state.intakeQueue.find((x) => x.queueId === rotBtn.dataset.qRotate);
      if (it && !it.studioBusy) {
        it.studio = it.studio || { preset: 'museum', autoPolished: false, rotate90: 0, trim: 0 };
        it.studio.rotate90 = ((it.studio.rotate90 || 0) + 90) % 360;
        await rebuildIntakeVisuals(it);
      }
      return;
    }

    const trimBtn = e.target.closest('[data-q-trim]');
    if (trimBtn) {
      const it = state.intakeQueue.find((x) => x.queueId === trimBtn.dataset.qTrim);
      if (it && !it.studioBusy) {
        it.studio = it.studio || { preset: 'museum', autoPolished: false, rotate90: 0, trim: 0 };
        const steps = [0, 6, 12];
        const nextIdx = (steps.indexOf(it.studio.trim || 0) + 1) % steps.length;
        it.studio.trim = steps[nextIdx];
        await rebuildIntakeVisuals(it);
      }
      return;
    }

    const presetBtn = e.target.closest('[data-q-preset]');
    if (presetBtn) {
      const it = state.intakeQueue.find((x) => x.queueId === presetBtn.dataset.qPreset);
      if (it) {
        it.studio = it.studio || { preset: 'museum', autoPolished: false, rotate90: 0, trim: 0 };
        it.studio.preset = presetBtn.dataset.presetId || 'museum';
        renderIntakeQueue();
      }
      return;
    }

    const moveAngBtn = e.target.closest('[data-q-move-angle]');
    if (moveAngBtn) {
      const it = state.intakeQueue.find((x) => x.queueId === moveAngBtn.dataset.qMoveAngle);
      const idx = Number(moveAngBtn.dataset.angleIdx);
      const dir = Number(moveAngBtn.dataset.dir);
      if (it && Array.isArray(it.angles)) {
        const nextIdx = idx + dir;
        if (nextIdx >= 0 && nextIdx < it.angles.length) {
          const [moved] = it.angles.splice(idx, 1);
          it.angles.splice(nextIdx, 0, moved);
          renderIntakeQueue();
        }
      }
      return;
    }

    const delAngBtn = e.target.closest('[data-q-del-angle]');
    if (delAngBtn) {
      const it = state.intakeQueue.find((x) => x.queueId === delAngBtn.dataset.qDelAngle);
      const idx = Number(delAngBtn.dataset.angleIdx);
      if (it && Array.isArray(it.angles)) {
        it.angles.splice(idx, 1);
        renderIntakeQueue();
      }
      return;
    }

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

    const rawDriveInput = document.getElementById('setting-drive-folder').value.trim();
    if (rawDriveInput) {
      const parsedId = extractDriveFolderId(rawDriveInput);
      if (!parsedId) {
        return showToast('Google Drive folder link or ID looks invalid.');
      }
      if (parsedId !== state.taxonomy.driveFolderId) {
        state.taxonomy.driveFolderId = parsedId;
        state.driveScanned = false;
        state.driveFiles = [];
        state.driveSelected.clear();
      }
    } else {
      state.taxonomy.driveFolderId = DEFAULT_DRIVE_FOLDER_ID;
    }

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
        const keepDriveFolderId = getConfiguredDriveFolderId();
        state.taxonomy = normalizeTaxonomy({ ...DEFAULT_TAXONOMY, driveFolderId: keepDriveFolderId });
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

  // Lightbox events (incl. interactive original-photo crop, 360° turntable drag/swipe + live Studio Polish)
  const lbOverlay = document.getElementById('lightbox-overlay');

  let cropDrag = null;
  let ttDrag = null;
  lbOverlay.addEventListener('pointerdown', (e) => {
    const cropHandleEl = e.target.closest('[data-crop-handle]');
    if (cropHandleEl && state.lightboxCropping && state.lightboxCropRect && e.button <= 0) {
      const overlay = document.getElementById('lb-crop-overlay');
      const cropImg = document.getElementById('lb-crop-img');
      const bounds = (cropImg || overlay)?.getBoundingClientRect();
      if (!overlay || !bounds || bounds.width < 10 || bounds.height < 10) return;
      e.preventDefault();
      e.stopPropagation();
      const handle = cropHandleEl.getAttribute('data-crop-handle') || 'move';
      cropDrag = {
        overlay,
        pointerId: e.pointerId,
        handle,
        startX: e.clientX,
        startY: e.clientY,
        boxW: bounds.width,
        boxH: bounds.height,
        startRect: { ...state.lightboxCropRect },
      };
      overlay.classList.add('is-dragging');
      lbOverlay.classList.add('is-crop-dragging');
      try { window.getSelection?.()?.removeAllRanges?.(); } catch {}
      try { overlay.setPointerCapture(e.pointerId); } catch {}
      return;
    }

    const area = e.target.closest('.lightbox-image-area.is-turntable');
    if (!area || e.button > 0) return;
    const item = getIndexedArtworks().find((x) => x.id === state.lightboxId);
    const frames = getArtworkFrames(item);
    if (frames.length <= 1) return;
    stopTurntableSpin();
    ttDrag = {
      area,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startIdx: state.lightboxAngleIdx || 0,
      frameCount: frames.length,
      axis: null,
      item,
    };
    area.classList.add('is-dragging');
    try { area.setPointerCapture(e.pointerId); } catch {}
  });

  lbOverlay.addEventListener('pointermove', (e) => {
    if (cropDrag && e.pointerId === cropDrag.pointerId) {
      e.preventDefault();
      const dx = (e.clientX - cropDrag.startX) / cropDrag.boxW;
      const dy = (e.clientY - cropDrag.startY) / cropDrag.boxH;
      const sr = cropDrag.startRect;
      const minSize = 0.08;
      let next;
      if (cropDrag.handle === 'move') {
        const nx = Math.min(Math.max(0, sr.x + dx), Math.max(0, 1 - sr.w));
        const ny = Math.min(Math.max(0, sr.y + dy), Math.max(0, 1 - sr.h));
        next = { x: nx, y: ny, w: sr.w, h: sr.h };
      } else {
        let x1 = sr.x;
        let y1 = sr.y;
        let x2 = sr.x + sr.w;
        let y2 = sr.y + sr.h;
        if (cropDrag.handle.includes('w')) x1 = Math.min(Math.max(0, sr.x + dx), x2 - minSize);
        if (cropDrag.handle.includes('e')) x2 = Math.max(Math.min(1, sr.x + sr.w + dx), x1 + minSize);
        if (cropDrag.handle.includes('n')) y1 = Math.min(Math.max(0, sr.y + dy), y2 - minSize);
        if (cropDrag.handle.includes('s')) y2 = Math.max(Math.min(1, sr.y + sr.h + dy), y1 + minSize);
        next = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
      }
      state.lightboxCropRect = next;
      updateCropOverlayDom(next);
      return;
    }

    if (!ttDrag || e.pointerId !== ttDrag.pointerId) return;
    const dx = e.clientX - ttDrag.startX;
    const dy = e.clientY - ttDrag.startY;
    if (!ttDrag.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      ttDrag.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      if (ttDrag.axis === 'y') {
        ttDrag.area.classList.remove('is-dragging');
        ttDrag = null;
        return;
      }
    }
    e.preventDefault();
    const width = ttDrag.area.clientWidth || 420;
    const pxPerStep = Math.max(22, Math.min(62, Math.round(width / Math.max(ttDrag.frameCount * 1.35, 5))));
    const stepDelta = Math.round(dx / pxPerStep);
    setLightboxAngle(ttDrag.startIdx + stepDelta, ttDrag.item);
  });

  const endLightboxDrags = (e) => {
    if (cropDrag && (!e || cropDrag.pointerId === undefined || e.pointerId === cropDrag.pointerId)) {
      cropDrag.overlay?.classList.remove('is-dragging');
      lbOverlay.classList.remove('is-crop-dragging');
      cropDrag = null;
    }
    if (ttDrag && (!e || ttDrag.pointerId === undefined || e.pointerId === ttDrag.pointerId)) {
      ttDrag.area.classList.remove('is-dragging');
      ttDrag = null;
    }
  };
  lbOverlay.addEventListener('pointerup', endLightboxDrags);
  lbOverlay.addEventListener('pointercancel', endLightboxDrags);
  window.addEventListener('pointerup', endLightboxDrags);

  lbOverlay.addEventListener('input', (e) => {
    if (e.target.id === 'lb-angle-scrubber') {
      stopTurntableSpin();
      setLightboxAngle(Number(e.target.value));
      return;
    }
    const sliderKey = e.target.dataset.lbStudioSlider;
    if (sliderKey && state.auth.isCurator) {
      if (!state.lightboxStudioDraft) {
        const cur = state.artworks.find((x) => x.id === state.lightboxId);
        state.lightboxStudioDraft = normalizeStudioSettings(cur?.metadata?.studio);
      }
      const val = Number(e.target.value);
      state.lightboxStudioDraft[sliderKey] = val;
      const readoutEl = document.getElementById(`lb-sv-${sliderKey}`);
      if (readoutEl) {
        if (sliderKey === 'tilt') readoutEl.textContent = `${val > 0 ? `+${val}` : val}°`;
        else if (sliderKey === 'trim') readoutEl.textContent = `${val}%`;
        else readoutEl.textContent = `${val >= 0 ? `+${val}` : val}%`;
      }
      applyLiveStudioPreviewToLightbox();
    }
  });

  lbOverlay.addEventListener('click', async (e) => {
    if (e.target === lbOverlay || e.target.closest('[data-lb-close]')) return closeLightbox();
    const navBtn = e.target.closest('[data-lb-nav]');
    if (navBtn) return navigateLightbox(Number(navBtn.dataset.lbNav));

    if (e.target.closest('[data-lb-toggle-spin]')) {
      toggleTurntableSpin();
      return;
    }

    const stageModeBtn = e.target.closest('[data-lb-stage-mode]');
    if (stageModeBtn) {
      stopTurntableSpin();
      state.lightboxStageMode = stageModeBtn.dataset.lbStageMode === 'photos' ? 'photos' : '3d';
      renderLightbox();
      return;
    }

    if (e.target.closest('[data-lb-toggle-3d-rotate]')) {
      state.lightboxModelAutoRotate = !state.lightboxModelAutoRotate;
      const mv = document.getElementById('lb-model-viewer');
      if (mv) mv.autoRotate = state.lightboxModelAutoRotate;
      const btn = e.target.closest('[data-lb-toggle-3d-rotate]');
      if (btn) {
        btn.classList.toggle('is-spinning', state.lightboxModelAutoRotate);
        btn.innerHTML = `<span aria-hidden="true">${state.lightboxModelAutoRotate ? '⏸' : '↻'}</span> ${state.lightboxModelAutoRotate ? 'Pause Spin' : 'Auto-Rotate'}`;
      }
      return;
    }

    if (e.target.closest('[data-lb-reset-3d-view]')) {
      const mv = document.getElementById('lb-model-viewer');
      if (mv) {
        mv.cameraOrbit = '0deg 72deg auto';
        mv.fieldOfView = '28deg';
        if (typeof mv.jumpCameraToGoal === 'function') mv.jumpCameraToGoal();
      }
      return;
    }

    const qualityBtn = e.target.closest('[data-lb-3d-quality]');
    if (qualityBtn && state.auth.isCurator && !state.lightboxGen3dBusy) {
      const nextId = qualityBtn.getAttribute('data-lb-3d-quality');
      const preset = getGen3dPreset(nextId);
      state.lightboxGen3dQuality = preset.id;
      const box = qualityBtn.closest('.edit-model3d-box');
      if (box) {
        box.querySelectorAll('[data-lb-3d-quality]').forEach((btn) => {
          const active = btn.getAttribute('data-lb-3d-quality') === preset.id;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-checked', active ? 'true' : 'false');
        });
        const target = state.artworks.find((x) => x.id === state.lightboxId);
        const frames = getArtworkFrames(target);
        const hasModel = Boolean(getArtworkModel3D(target));
        const usedCount = Math.min(frames.length, preset.maxAngles);
        const genBtn = box.querySelector('[data-lb-generate-3d]');
        if (genBtn) {
          genBtn.textContent = `${hasModel ? '✦ Regenerate' : '✦ Generate'} · ${preset.label} (${usedCount} ${usedCount === 1 ? 'photo' : 'angles'})`;
        }
        const hintEl = box.querySelector('.edit-acquisition-hint');
        if (hintEl) {
          hintEl.textContent = `${preset.hint} Or upload an exact LiDAR scan (.glb) from iPhone Scaniverse / Polycam.`;
        }
      }
      return;
    }

    if (e.target.closest('[data-lb-generate-3d]') && state.auth.isCurator) {
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      if (target) await generate3DModelForArtwork(target);
      return;
    }

    if (e.target.closest('[data-lb-remove-3d]') && state.auth.isCurator) {
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      const oldPath = target?.metadata?.model3d?.path || null;
      if (target) {
        try {
          const nextMeta = { ...(target.metadata || {}) };
          delete nextMeta.model3d;
          const updated = await updateArtworkRecord(target.id, { metadata: nextMeta }, state.artworks);
          if (oldPath) removeArtworkAngleFiles([oldPath]).catch(() => {});
          state.artworks = state.artworks.map((a) => (a.id === target.id ? updated : a));
          state.lightboxStageMode = 'photos';
          state.lightboxGen3dError = null;
          state.lightboxGen3dErrorCode = null;
          renderApp();
          renderLightbox();
          showToast('Removed 3D model.');
        } catch (err) {
          showToast(err?.message || 'Could not remove 3D model.');
        }
      }
      return;
    }

    const angleStepBtn = e.target.closest('[data-lb-angle-step]');
    if (angleStepBtn) {
      stopTurntableSpin();
      setLightboxAngle((state.lightboxAngleIdx || 0) + Number(angleStepBtn.dataset.lbAngleStep));
      return;
    }

    const anglePickBtn = e.target.closest('[data-lb-angle]');
    if (anglePickBtn) {
      stopTurntableSpin();
      setLightboxAngle(Number(anglePickBtn.dataset.lbAngle));
      return;
    }

    const studioPresetBtn = e.target.closest('[data-lb-studio-preset]');
    if (studioPresetBtn && state.auth.isCurator) {
      const cur = state.artworks.find((x) => x.id === state.lightboxId);
      if (!state.lightboxStudioDraft) {
        state.lightboxStudioDraft = normalizeStudioSettings(cur?.metadata?.studio);
      }
      state.lightboxStudioDraft.preset = studioPresetBtn.dataset.lbStudioPreset;
      document.querySelectorAll('#lb-edit-form [data-lb-studio-preset]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.lbStudioPreset === state.lightboxStudioDraft.preset);
      });
      applyLiveStudioPreviewToLightbox();
      return;
    }

    if (e.target.closest('[data-lb-start-crop]') && state.auth.isCurator && !state.lightboxBackdropBusy && !state.lightboxBakeBusy) {
      stopTurntableSpin();
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      if (!target) return;
      if (!state.lightboxStudioDraft) {
        state.lightboxStudioDraft = normalizeStudioSettings(target.metadata?.studio);
      }
      const savedCrop = normalizeCropRect(state.lightboxStudioDraft.crop);
      state.lightboxCropping = true;
      state.lightboxStageMode = 'photos';
      state.lightboxAngleIdx = 0;
      state.lightboxCropRect = savedCrop ? { ...savedCrop } : { x: 0.06, y: 0.06, w: 0.88, h: 0.88 };
      renderLightbox();
      if (window.innerWidth < 900) {
        const panel = document.getElementById('lightbox-panel');
        if (panel) panel.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (e.target.closest('[data-lb-crop-reset]') && state.auth.isCurator && state.lightboxCropping) {
      state.lightboxCropRect = { x: 0, y: 0, w: 1, h: 1 };
      updateCropOverlayDom(state.lightboxCropRect);
      return;
    }

    if (e.target.closest('[data-lb-cancel-crop]') && state.auth.isCurator) {
      state.lightboxCropping = false;
      state.lightboxCropRect = null;
      renderLightbox();
      return;
    }

    if (e.target.closest('[data-lb-apply-crop]') && state.auth.isCurator) {
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      if (!target || !state.lightboxCropRect) return;
      if (!state.lightboxStudioDraft) {
        state.lightboxStudioDraft = normalizeStudioSettings(target.metadata?.studio);
      }
      const nextCrop = normalizeCropRect(state.lightboxCropRect);
      state.lightboxStudioDraft.crop = nextCrop;
      state.lightboxCropping = false;
      state.lightboxCropRect = null;
      state.lightboxCropDirty = !cropRectsEqual(nextCrop, target.metadata?.studio?.crop);
      state.lightboxCutoutCache = null;

      try {
        await syncLightboxCropPreview(target, nextCrop);
      } catch (err) {
        state.lightboxCropPreview = null;
        showToast(err?.message || 'Could not preview crop on original photo.');
      }

      if (state.lightboxBackdropDraft && state.lightboxBackdropDraft.itemId === target.id) {
        const previewMode = state.lightboxBackdropDraft.requestedMode || state.lightboxBackdropDraft.mode;
        await previewLightboxStudioBackdrop(
          target,
          previewMode,
          state.lightboxBackdropChoice,
          state.lightboxPaperFlatness,
          state.lightboxFrameChoice
        );
      } else {
        renderLightbox();
        showToast(
          nextCrop
            ? 'Crop applied — Straighten, Edge Trim & Studio Framing now work inside your crop.'
            : 'Reset crop to full original photo.'
        );
      }
      return;
    }

    if (e.target.closest('[data-lb-clear-crop]') && state.auth.isCurator && !state.lightboxBackdropBusy && !state.lightboxBakeBusy) {
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      if (!target) return;
      if (!state.lightboxStudioDraft) {
        state.lightboxStudioDraft = normalizeStudioSettings(target.metadata?.studio);
      }
      state.lightboxStudioDraft.crop = null;
      state.lightboxCropping = false;
      state.lightboxCropRect = null;
      state.lightboxCropPreview = null;
      state.lightboxCropDirty = !cropRectsEqual(null, target.metadata?.studio?.crop);
      state.lightboxCutoutCache = null;

      if (state.lightboxBackdropDraft && state.lightboxBackdropDraft.itemId === target.id) {
        const previewMode = state.lightboxBackdropDraft.requestedMode || state.lightboxBackdropDraft.mode;
        await previewLightboxStudioBackdrop(
          target,
          previewMode,
          state.lightboxBackdropChoice,
          state.lightboxPaperFlatness,
          state.lightboxFrameChoice
        );
      } else {
        renderLightbox();
        showToast('Cleared crop — showing full original photo.');
      }
      return;
    }

    if (e.target.closest('[data-lb-reset-studio]') && state.auth.isCurator) {
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      state.lightboxStudioDraft = normalizeStudioSettings({ preset: 'museum' });
      state.lightboxCropping = false;
      state.lightboxCropRect = null;
      state.lightboxCropPreview = null;
      state.lightboxCropDirty = !cropRectsEqual(null, target?.metadata?.studio?.crop);
      state.lightboxCutoutCache = null;
      if (target && state.lightboxBackdropDraft && state.lightboxBackdropDraft.itemId === target.id) {
        const previewMode = state.lightboxBackdropDraft.requestedMode || state.lightboxBackdropDraft.mode;
        await previewLightboxStudioBackdrop(
          target,
          previewMode,
          state.lightboxBackdropChoice,
          state.lightboxPaperFlatness,
          state.lightboxFrameChoice
        );
      } else {
        renderLightbox();
      }
      return;
    }

    const lbBackdropSwatchBtn = e.target.closest('[data-lb-backdrop-swatch]');
    if (lbBackdropSwatchBtn && state.auth.isCurator && !state.lightboxBackdropBusy && !state.lightboxBakeBusy) {
      const nextId = lbBackdropSwatchBtn.getAttribute('data-lb-backdrop-swatch');
      if (nextId) {
        state.lightboxBackdropChoice = nextId;
        state.backdropPrefs = { ...state.backdropPrefs, backdrop: nextId };
        saveBackdropPrefs(state.backdropPrefs);
        const target = state.artworks.find((x) => x.id === state.lightboxId);
        if (target && state.lightboxBackdropDraft && state.lightboxBackdropDraft.itemId === target.id) {
          const previewMode = state.lightboxBackdropDraft.requestedMode || state.lightboxBackdropDraft.mode;
          await previewLightboxStudioBackdrop(
            target,
            previewMode,
            nextId,
            state.lightboxPaperFlatness,
            state.lightboxFrameChoice
          );
        } else {
          const box = lbBackdropSwatchBtn.closest('.edit-backdrop-box');
          if (box) {
            box.querySelectorAll('[data-lb-backdrop-swatch]').forEach((b) => {
              const active = b.getAttribute('data-lb-backdrop-swatch') === nextId;
              b.classList.toggle('is-active', active);
              b.setAttribute('aria-checked', active ? 'true' : 'false');
            });
          }
        }
      }
      return;
    }

    const lbFrameBtn = e.target.closest('[data-lb-frame]');
    if (lbFrameBtn && state.auth.isCurator && !state.lightboxBackdropBusy && !state.lightboxBakeBusy) {
      const nextFrame = lbFrameBtn.getAttribute('data-lb-frame');
      if (nextFrame) {
        state.lightboxFrameChoice = nextFrame;
        state.backdropPrefs = { ...state.backdropPrefs, frame: nextFrame };
        saveBackdropPrefs(state.backdropPrefs);
        const target = state.artworks.find((x) => x.id === state.lightboxId);
        if (target && state.lightboxBackdropDraft && state.lightboxBackdropDraft.itemId === target.id) {
          const previewMode = state.lightboxBackdropDraft.requestedMode || state.lightboxBackdropDraft.mode;
          await previewLightboxStudioBackdrop(
            target,
            previewMode,
            state.lightboxBackdropChoice,
            state.lightboxPaperFlatness,
            nextFrame
          );
        } else if (target && state.lightboxCutoutCache && state.lightboxCutoutCache.itemId === target.id) {
          await previewLightboxStudioBackdrop(
            target,
            'ai-cutout',
            state.lightboxBackdropChoice,
            state.lightboxPaperFlatness,
            nextFrame
          );
        } else {
          const box = lbFrameBtn.closest('.edit-backdrop-box');
          if (box) {
            box.querySelectorAll('[data-lb-frame]').forEach((b) => {
              const active = b.getAttribute('data-lb-frame') === nextFrame;
              b.classList.toggle('is-active', active);
              b.setAttribute('aria-checked', active ? 'true' : 'false');
            });
          }
        }
      }
      return;
    }

    const lbCutoutSensBtn = e.target.closest('[data-lb-cutout-sensitivity]');
    if (lbCutoutSensBtn && state.auth.isCurator && !state.lightboxBackdropBusy && !state.lightboxBakeBusy) {
      const nextSens = lbCutoutSensBtn.getAttribute('data-lb-cutout-sensitivity');
      if (nextSens) {
        state.lightboxCutoutSensitivity = nextSens;
        state.backdropPrefs = { ...state.backdropPrefs, cutoutSensitivity: nextSens };
        saveBackdropPrefs(state.backdropPrefs);
        const target = state.artworks.find((x) => x.id === state.lightboxId);
        if (target && state.lightboxBackdropDraft && state.lightboxBackdropDraft.itemId === target.id) {
          await previewLightboxStudioBackdrop(
            target,
            'ai-cutout',
            state.lightboxBackdropChoice,
            state.lightboxPaperFlatness,
            state.lightboxFrameChoice,
            nextSens
          );
        } else {
          const box = lbCutoutSensBtn.closest('.edit-backdrop-box');
          if (box) {
            box.querySelectorAll('[data-lb-cutout-sensitivity]').forEach((b) => {
              const active = b.getAttribute('data-lb-cutout-sensitivity') === nextSens;
              b.classList.toggle('is-active', active);
              b.setAttribute('aria-checked', active ? 'true' : 'false');
            });
          }
        }
      }
      return;
    }

    const lbPaperFlatnessBtn = e.target.closest('[data-lb-paper-flatness]');
    if (lbPaperFlatnessBtn && state.auth.isCurator && !state.lightboxBackdropBusy && !state.lightboxBakeBusy) {
      const nextFlat = lbPaperFlatnessBtn.getAttribute('data-lb-paper-flatness');
      if (nextFlat) {
        state.lightboxPaperFlatness = nextFlat;
        state.backdropPrefs = { ...state.backdropPrefs, paperFlatness: nextFlat };
        saveBackdropPrefs(state.backdropPrefs);
        const target = state.artworks.find((x) => x.id === state.lightboxId);
        if (target && state.lightboxBackdropDraft && state.lightboxBackdropDraft.itemId === target.id) {
          const previewMode = state.lightboxBackdropDraft.requestedMode || state.lightboxBackdropDraft.mode;
          await previewLightboxStudioBackdrop(
            target,
            previewMode,
            state.lightboxBackdropChoice,
            nextFlat,
            state.lightboxFrameChoice
          );
        } else {
          const box = lbPaperFlatnessBtn.closest('.edit-backdrop-box');
          if (box) {
            box.querySelectorAll('[data-lb-paper-flatness]').forEach((b) => {
              const active = b.getAttribute('data-lb-paper-flatness') === nextFlat;
              b.classList.toggle('is-active', active);
              b.setAttribute('aria-checked', active ? 'true' : 'false');
            });
          }
        }
      }
      return;
    }

    const lbApplyBackdropBtn = e.target.closest('[data-lb-apply-backdrop]');
    if (lbApplyBackdropBtn && state.auth.isCurator) {
      const mode = lbApplyBackdropBtn.getAttribute('data-lb-apply-backdrop') || 'ai-cutout';
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      if (target) {
        await previewLightboxStudioBackdrop(
          target,
          mode,
          state.lightboxBackdropChoice,
          state.lightboxPaperFlatness,
          state.lightboxFrameChoice
        );
      }
      return;
    }

    if (e.target.closest('[data-lb-cancel-backdrop]') && state.auth.isCurator) {
      state.lightboxBackdropDraft = null;
      state.lightboxBackdropStatus = '';
      renderLightbox();
      return;
    }

    if (e.target.closest('[data-lb-save-backdrop]') && state.auth.isCurator) {
      const draft = state.lightboxBackdropDraft;
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      if (!draft || !target || draft.itemId !== target.id || state.lightboxBakeBusy) return;
      state.lightboxBakeBusy = true;
      renderLightbox();
      try {
        const updated = await replaceArtworkPrimaryImage(target, draft.processed, state.artworks);
        state.artworks = state.artworks.map((a) => (a.id === target.id ? updated : a));
        state.lightboxStudioDraft = normalizeStudioSettings(updated.metadata?.studio);
        state.lightboxBackdropDraft = null;
        state.lightboxCropping = false;
        state.lightboxCropRect = null;
        state.lightboxCropPreview = null;
        state.lightboxCropDirty = false;
        state.lightboxCutoutCache = null;
        state.lightboxAngleIdx = 0;
        renderApp();
        const cfg = getStudioBackdropConfig(draft.backdrop);
        const fCfg = getStudioFrameConfig(draft.frame);
        showToast(
          `Saved ${cfg.label}${fCfg.id !== 'none' ? ` + ${fCfg.label}` : ''} — original photo preserved safely.`
        );
      } catch (err) {
        showToast(err?.message || 'Could not save studio backdrop.');
      } finally {
        state.lightboxBakeBusy = false;
        renderLightbox();
      }
      return;
    }

    if (e.target.closest('[data-lb-restore-original]') && state.auth.isCurator) {
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      if (!target || state.lightboxBakeBusy || state.lightboxBackdropBusy) return;
      state.lightboxBakeBusy = true;
      renderLightbox();
      try {
        const updated = await restoreArtworkOriginalImage(target, state.artworks);
        state.artworks = state.artworks.map((a) => (a.id === target.id ? updated : a));
        state.lightboxStudioDraft = normalizeStudioSettings(updated.metadata?.studio);
        state.lightboxBackdropDraft = null;
        state.lightboxCropping = false;
        state.lightboxCropRect = null;
        state.lightboxCropPreview = null;
        state.lightboxCropDirty = false;
        state.lightboxCutoutCache = null;
        state.lightboxAngleIdx = 0;
        renderApp();
        showToast('Restored original untouched camera photo.');
      } catch (err) {
        showToast(err?.message || 'Could not restore original photo.');
      } finally {
        state.lightboxBakeBusy = false;
        renderLightbox();
      }
      return;
    }

    if ((e.target.closest('[data-lb-bake-studio]') || e.target.closest('[data-lb-rotate-90]')) && state.auth.isCurator) {
      if (state.lightboxBakeBusy) return;
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      if (!target) return;
      const isRot90 = Boolean(e.target.closest('[data-lb-rotate-90]'));
      const sd = state.lightboxStudioDraft || normalizeStudioSettings(target.metadata?.studio);
      const activeCrop = normalizeCropRect(sd.crop);
      const useOrig = !isRot90 && Boolean(state.lightboxCropDirty || (activeCrop && !target.metadata?.studio?.backdrop));
      const sourceUrl = useOrig ? getArtworkOriginalImageUrl(target) || target.imageSrc : target.imageSrc;
      state.lightboxBakeBusy = true;
      renderLightbox();
      try {
        const processed = await runStudioPolishOnImage(sourceUrl, {
          crop: useOrig ? activeCrop : null,
          autoBalance: !isRot90,
          rotate90: isRot90 ? 90 : 0,
          tilt: isRot90 ? 0 : sd.tilt || 0,
          trim: isRot90 ? 0 : sd.trim || 0,
        });
        const palette = processed.canvas ? extractPigmentPalette(processed.canvas, 5) : target.palette;
        const replacePayload = { ...processed, palette };
        if (!useOrig && !isRot90) {
          delete replacePayload.crop;
        }
        const updated = await replaceArtworkPrimaryImage(
          target,
          replacePayload,
          state.artworks
        );
        state.artworks = state.artworks.map((a) => (a.id === target.id ? updated : a));
        state.lightboxStudioDraft = normalizeStudioSettings(updated.metadata?.studio);
        state.lightboxBackdropDraft = null;
        state.lightboxCropping = false;
        state.lightboxCropRect = null;
        state.lightboxCropPreview = null;
        state.lightboxCropDirty = false;
        state.lightboxCutoutCache = null;
        state.lightboxAngleIdx = 0;
        renderApp();
        showToast(
          isRot90
            ? 'Rotated photo 90° and saved.'
            : activeCrop
            ? 'Baked crop, straighten & Auto White-Balance — original photo preserved.'
            : 'Applied Studio Auto White-Balance & saved crisp photo.'
        );
      } catch (err) {
        showToast(err?.message || 'Could not process photo for studio bake.');
      } finally {
        state.lightboxBakeBusy = false;
        renderLightbox();
      }
      return;
    }

    const moveLbAngBtn = e.target.closest('[data-lb-move-angle]');
    if (moveLbAngBtn && state.auth.isCurator) {
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      const idx = Number(moveLbAngBtn.dataset.lbMoveAngle);
      const dir = Number(moveLbAngBtn.dataset.dir);
      const curAngles = Array.isArray(target?.metadata?.angles) ? [...target.metadata.angles] : [];
      const nextIdx = idx + dir;
      if (target && nextIdx >= 0 && nextIdx < curAngles.length) {
        const [moved] = curAngles.splice(idx, 1);
        curAngles.splice(nextIdx, 0, moved);
        try {
          const nextMeta = { ...(target.metadata || {}), angles: curAngles };
          const updated = await updateArtworkRecord(target.id, { metadata: nextMeta }, state.artworks);
          state.artworks = state.artworks.map((a) => (a.id === target.id ? updated : a));
          renderApp();
          renderLightbox();
        } catch (err) {
          showToast(err?.message || 'Could not reorder angles.');
        }
      }
      return;
    }

    const delLbAngBtn = e.target.closest('[data-lb-del-angle]');
    if (delLbAngBtn && state.auth.isCurator) {
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      const idx = Number(delLbAngBtn.dataset.lbDelAngle);
      const curAngles = Array.isArray(target?.metadata?.angles) ? [...target.metadata.angles] : [];
      if (target && idx >= 0 && idx < curAngles.length) {
        const [removed] = curAngles.splice(idx, 1);
        try {
          const nextMeta = { ...(target.metadata || {}) };
          if (curAngles.length) nextMeta.angles = curAngles;
          else delete nextMeta.angles;
          const updated = await updateArtworkRecord(target.id, { metadata: nextMeta }, state.artworks);
          if (removed) {
            removeArtworkAngleFiles([removed.path, removed.thumbPath]).catch(() => {});
          }
          state.artworks = state.artworks.map((a) => (a.id === target.id ? updated : a));
          state.lightboxAngleIdx = 0;
          renderApp();
          renderLightbox();
          showToast('Removed 3D angle.');
        } catch (err) {
          showToast(err?.message || 'Could not remove angle.');
        }
      }
      return;
    }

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

    const toggleSoldBtn = e.target.closest('[data-toggle-sold]');
    if (toggleSoldBtn && state.auth.isCurator) {
      const targetId = toggleSoldBtn.dataset.toggleSold;
      const target = state.artworks.find((x) => x.id === targetId);
      const indexedItem = getIndexedArtworks().find((x) => x.id === targetId);
      if (target && indexedItem) {
        const nextSold = !indexedItem.acquisition?.sold;
        toggleSoldBtn.disabled = true;
        try {
          const nextMeta = { ...(target.metadata || {}), customSold: nextSold };
          const updated = await updateArtworkRecord(target.id, { metadata: nextMeta }, state.artworks);
          state.artworks = state.artworks.map((a) => (a.id === target.id ? updated : a));
          renderApp();
          renderLightbox();
          showToast(`Marked “${target.title}” as ${nextSold ? 'Sold' : 'Available'}.`);
        } catch (err) {
          toggleSoldBtn.disabled = false;
          showToast(err?.message || 'Could not update availability.');
        }
      }
      return;
    }

    const startEditBtn = e.target.closest('[data-lb-start-edit]');
    if (startEditBtn && state.auth.isCurator) {
      stopTurntableSpin();
      const focusTarget = startEditBtn.dataset.lbStartEdit;
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      state.lightboxEditing = true;
      state.lightboxStudioDraft = normalizeStudioSettings(target?.metadata?.studio);
      state.lightboxCropping = false;
      state.lightboxCropRect = null;
      state.lightboxCropPreview = null;
      state.lightboxCropDirty = false;
      renderLightbox();
      if (window.innerWidth < 900) {
        const side = document.querySelector('#lightbox-panel .lightbox-side');
        side?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      if (focusTarget === 'price') {
        const priceEl = document.getElementById('lb-edit-price');
        if (priceEl) {
          priceEl.focus({ preventScroll: window.innerWidth < 900 });
          priceEl.select();
        }
      }
      return;
    }
    if (e.target.closest('[data-lb-cancel-edit]')) {
      state.lightboxEditing = false;
      state.lightboxStudioDraft = null;
      state.lightboxBackdropDraft = null;
      state.lightboxCropping = false;
      state.lightboxCropRect = null;
      state.lightboxCropPreview = null;
      state.lightboxCropDirty = false;
      renderLightbox();
      return;
    }

    const resetAcqBtn = e.target.closest('[data-reset-edit-acq]');
    if (resetAcqBtn && state.auth.isCurator) {
      const form = document.getElementById('lb-edit-form');
      if (form) {
        const priceInput = form.querySelector('input[name="customPrice"]');
        const modeInput = form.querySelector('input[name="customSoldMode"]');
        const defSold = resetAcqBtn.dataset.defaultSold === 'sold' ? 'sold' : 'available';
        const radio = form.querySelector(`input[name="customSoldChoice"][value="${defSold}"]`);
        if (priceInput) priceInput.value = '';
        if (modeInput) modeInput.value = 'auto';
        if (radio) radio.checked = true;
        resetAcqBtn.textContent = 'Reset queued (save to apply)';
      }
      return;
    }

    const inquiryBtn = e.target.closest('[data-open-inquiry]');
    if (inquiryBtn) {
      return openInquiryModal(inquiryBtn.dataset.openInquiry);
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

  lbOverlay.addEventListener('change', async (e) => {
    if (e.target.name === 'customSoldChoice') {
      const form = e.target.closest('#lb-edit-form');
      const modeInput = form?.querySelector('input[name="customSoldMode"]');
      if (modeInput) modeInput.value = e.target.value === 'sold' ? 'sold' : 'available';
      return;
    }

    if (
      e.target.matches('[data-lb-studio-slider="tilt"], [data-lb-studio-slider="trim"]') &&
      state.auth.isCurator &&
      !state.lightboxBackdropBusy &&
      !state.lightboxBakeBusy
    ) {
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      if (target && state.lightboxBackdropDraft && state.lightboxBackdropDraft.itemId === target.id) {
        const previewMode = state.lightboxBackdropDraft.requestedMode || state.lightboxBackdropDraft.mode;
        await previewLightboxStudioBackdrop(
          target,
          previewMode,
          state.lightboxBackdropChoice,
          state.lightboxPaperFlatness,
          state.lightboxFrameChoice
        );
      }
      return;
    }

    if (e.target.matches('[data-lb-upload-glb]') && state.auth.isCurator) {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || state.lightboxGlbBusy) return;
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      if (!target) return;

      state.lightboxGlbBusy = true;
      state.lightboxGen3dError = null;
      state.lightboxGen3dErrorCode = null;
      renderLightbox();
      try {
        const oldPath = target.metadata?.model3d?.path || null;
        const year = (target.date || new Date().toISOString().slice(0, 10)).slice(0, 4);
        const uploadedModel = await uploadArtworkModel3D(target.id, year, file, {
          fileName: file.name,
          fileSize: file.size,
          source: 'upload',
        });
        const nextMeta = { ...(target.metadata || {}), model3d: uploadedModel };
        const updated = await updateArtworkRecord(target.id, { metadata: nextMeta }, state.artworks);
        if (oldPath && uploadedModel.path && oldPath !== uploadedModel.path) {
          removeArtworkAngleFiles([oldPath]).catch(() => {});
        }
        state.artworks = state.artworks.map((a) => (a.id === target.id ? updated : a));
        await ensureModelViewerLoaded().catch(() => {});
        state.lightboxStageMode = '3d';
        state.lightboxModelAutoRotate = true;
        renderApp();
        showToast(`Uploaded 3D model "${file.name}" — drag to orbit 360°!`);
      } catch (err) {
        state.lightboxGen3dErrorCode = err?.code || 'GLB_UPLOAD_ERROR';
        state.lightboxGen3dError = err?.message || 'Could not upload .glb 3D model.';
        showToast(state.lightboxGen3dError);
      } finally {
        state.lightboxGlbBusy = false;
        renderLightbox();
      }
      return;
    }

    if (e.target.matches('[data-lb-add-angles]') && state.auth.isCurator) {
      const files = Array.from(e.target.files || []).filter(
        (f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif|avif|gif)$/i.test(f.name)
      );
      e.target.value = '';
      if (!files.length || state.lightboxAnglesBusy) return;
      const target = state.artworks.find((x) => x.id === state.lightboxId);
      if (!target) return;

      state.lightboxAnglesBusy = true;
      renderLightbox();
      try {
        const curAngles = Array.isArray(target.metadata?.angles) ? [...target.metadata.angles] : [];
        const autoPol = Boolean(target.metadata?.studio?.autoPolished);
        const year = (target.date || new Date().toISOString().slice(0, 10)).slice(0, 4);
        for (const file of files) {
          const vis = autoPol
            ? await runStudioPolishOnImage(file, { autoBalance: true })
            : await processImageVisuals(file, 2000, 640);
          if (!vis.dataUrl) continue;
          const uploaded = await uploadArtworkAngle(target.id, year, {
            id: uid('ang'),
            label: `Angle ${curAngles.length + 2}`,
            imageSrc: vis.dataUrl,
            thumbDataUrl: vis.thumbDataUrl,
            fullBlob: vis.fullBlob,
            thumbBlob: vis.thumbBlob,
          });
          curAngles.push(uploaded);
        }
        const nextMeta = { ...(target.metadata || {}), angles: curAngles };
        const updated = await updateArtworkRecord(target.id, { metadata: nextMeta }, state.artworks);
        state.artworks = state.artworks.map((a) => (a.id === target.id ? updated : a));
        preloadArtworkFrames(getArtworkFrames(updated));
        renderApp();
        showToast(`Added ${files.length} 3D ${files.length === 1 ? 'angle' : 'angles'} — drag the artwork to spin 360°!`);
      } catch (err) {
        showToast(err?.message || 'Could not upload 3D angles.');
      } finally {
        state.lightboxAnglesBusy = false;
        renderLightbox();
      }
    }
  });

  lbOverlay.addEventListener('submit', async (e) => {
    if (e.target.id !== 'lb-edit-form' || !state.auth.isCurator) return;
    e.preventDefault();
    let target = state.artworks.find((x) => x.id === state.lightboxId);
    if (!target) return;
    const fd = new FormData(e.target);
    const newDate = String(fd.get('date') || '').trim();
    const rawPrice = String(fd.get('customPrice') || '').trim();
    const parsedPrice = parseUsdPriceInput(rawPrice);
    if (!parsedPrice.valid) {
      showToast('Please enter a valid whole-dollar price (e.g. 2,500), or leave blank for auto.');
      e.target.querySelector('input[name="customPrice"]')?.focus();
      return;
    }

    // If curator hit Save while crop overlay was still open, include that crop rect
    if (state.lightboxCropping && state.lightboxCropRect) {
      if (!state.lightboxStudioDraft) {
        state.lightboxStudioDraft = normalizeStudioSettings(target.metadata?.studio);
      }
      const nextCrop = normalizeCropRect(state.lightboxCropRect);
      state.lightboxStudioDraft.crop = nextCrop;
      state.lightboxCropDirty = !cropRectsEqual(nextCrop, target.metadata?.studio?.crop);
      state.lightboxCropping = false;
      state.lightboxCropRect = null;
    }

    const soldMode = String(fd.get('customSoldMode') || 'auto');
    let cleanStudio = state.lightboxStudioDraft ? normalizeStudioSettings(state.lightboxStudioDraft) : null;
    const cropChanged = Boolean(
      cleanStudio && (state.lightboxCropDirty || !cropRectsEqual(cleanStudio.crop, target.metadata?.studio?.crop))
    );

    try {
      let bakedCrop = false;
      if (cropChanged) {
        const origUrl = getArtworkOriginalImageUrl(target) || target.imageSrc;
        if (!cleanStudio.crop && !cleanStudio.tilt && !cleanStudio.trim && hasSavedOriginalPhoto(target)) {
          target = await restoreArtworkOriginalImage(target, state.artworks);
        } else {
          const processed = await runStudioPolishOnImage(origUrl, {
            crop: cleanStudio.crop,
            autoBalance: false,
            tilt: cleanStudio.tilt || 0,
            trim: cleanStudio.trim || 0,
          });
          const palette = processed.canvas ? extractPigmentPalette(processed.canvas, 5) : target.palette;
          target = await replaceArtworkPrimaryImage(target, { ...processed, palette }, state.artworks);
        }
        state.artworks = state.artworks.map((a) => (a.id === target.id ? target : a));
        cleanStudio = {
          ...cleanStudio,
          tilt: 0,
          trim: 0,
          autoPolished: Boolean(target.metadata?.studio?.autoPolished),
        };
        delete cleanStudio.backdrop;
        delete cleanStudio.backdropMode;
        delete cleanStudio.frame;
        bakedCrop = true;
      }

      const nextMeta = { ...(target.metadata || {}) };
      if (parsedPrice.empty) delete nextMeta.customPrice;
      else nextMeta.customPrice = parsedPrice.value;

      if (soldMode === 'sold') nextMeta.customSold = true;
      else if (soldMode === 'available') nextMeta.customSold = false;
      else delete nextMeta.customSold;

      if (cleanStudio) {
        if (hasCustomStudioSettings(cleanStudio) || cleanStudio.autoPolished) {
          nextMeta.studio = cleanStudio;
        } else {
          delete nextMeta.studio;
        }
      }

      if (newDate && newDate !== target.date) {
        nextMeta.dateSource = 'MANUAL';
        nextMeta.dateSourceLabel = 'Edited in catalog';
        nextMeta.dateConfidence = 'high';
      }

      const patch = {
        title: String(fd.get('title') || '').trim() || target.title,
        date: newDate || target.date,
        subject: String(fd.get('subject') || target.subject),
        medium: String(fd.get('medium') || '').trim(),
        paper: String(fd.get('paper') || '').trim(),
        story: String(fd.get('story') || '').trim(),
        tags: String(fd.get('tags') || '').split(',').map((t) => t.trim()).filter(Boolean),
        metadata: nextMeta,
      };

      const updated = await updateArtworkRecord(target.id, patch, state.artworks);
      state.artworks = state.artworks.map((a) => (a.id === target.id ? updated : a));
      state.lightboxEditing = false;
      state.lightboxStudioDraft = null;
      state.lightboxBackdropDraft = null;
      state.lightboxCropping = false;
      state.lightboxCropRect = null;
      state.lightboxCropPreview = null;
      state.lightboxCropDirty = false;
      state.lightboxCutoutCache = null;
      renderApp();
      renderLightbox();
      showToast(bakedCrop ? 'Crop, straighten & catalog card saved — original photo preserved.' : 'Catalog card & studio grade saved.');
    } catch (err) {
      showToast(err?.message || 'Could not save changes.');
    }
  });

  // Collector Acquisition Inquiry modal events
  const inquiryOverlay = document.getElementById('inquiry-overlay');
  document.getElementById('close-inquiry-btn').addEventListener('click', closeInquiryModal);
  inquiryOverlay.addEventListener('click', (e) => {
    if (e.target === inquiryOverlay || e.target.closest('[data-close-inquiry]')) closeInquiryModal();
  });
  inquiryOverlay.addEventListener('submit', (e) => {
    if (e.target.id !== 'inquiry-form') return;
    e.preventDefault();
    const item = getIndexedArtworks().find((x) => x.id === state.inquiryId);
    if (!item) return;
    const fd = new FormData(e.target);
    const senderName = String(fd.get('senderName') || '').trim();
    const note = String(fd.get('note') || '').trim();
    launchInquiryEmail(item, senderName, note);
  });

  // Deter casual right-click saving & dragging of artwork images
  const protectedSelector = '.protected-media, .ledger-mini-thumb, .floating-preview, .cosmos-chip-thumb';
  document.addEventListener('contextmenu', (e) => {
    if (e.target.closest?.(protectedSelector) || (e.target.tagName === 'IMG' && e.target.closest?.('main, #lightbox-overlay, #inquiry-overlay, #floating-preview'))) {
      e.preventDefault();
    }
  });
  document.addEventListener('dragstart', (e) => {
    if (e.target.tagName === 'IMG' || e.target.closest?.(protectedSelector)) {
      e.preventDefault();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state.inquiryId) closeInquiryModal();
      else if (state.lightboxCropping) {
        state.lightboxCropping = false;
        state.lightboxCropRect = null;
        renderLightbox();
      }
      else if (state.lightboxId) closeLightbox();
      else { closeMobileSidebar(); closeDepositDrawer(); closeSettingsDrawer(); closeAuthModal(); }
    } else if (state.lightboxId && !state.lightboxEditing && !state.inquiryId) {
      if (e.key === '[' || (e.shiftKey && e.key === 'ArrowLeft')) {
        stopTurntableSpin();
        setLightboxAngle((state.lightboxAngleIdx || 0) - 1);
      } else if (e.key === ']' || (e.shiftKey && e.key === 'ArrowRight')) {
        stopTurntableSpin();
        setLightboxAngle((state.lightboxAngleIdx || 0) + 1);
      } else if (e.key === 'ArrowLeft') {
        navigateLightbox(-1);
      } else if (e.key === 'ArrowRight') {
        navigateLightbox(1);
      }
    } else if (e.shiftKey && e.key === 'C' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      if (!state.auth.isCurator) openAuthModal();
    }
  });

  // Rebalance multi-column masonry smoothly when crossing viewport breakpoints
  let lastTier = getViewportTier();
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const tier = getViewportTier();
      if (tier !== lastTier) {
        lastTier = tier;
        if (state.view === 'exhibition' && (state.exhibitionLayout === 'timeline' || state.exhibitionLayout === 'canvas')) {
          renderApp();
        }
      }
    }, 120);
  });
}

async function init() {
  const layoutParam = new URLSearchParams(window.location.search).get('layout');
  if (layoutParam === 'editorial' || layoutParam === 'details') {
    state.exhibitionLayout = 'editorial';
  } else if (layoutParam === 'canvas' || layoutParam === 'wall') {
    state.exhibitionLayout = 'canvas';
  } else if (layoutParam === 'timeline') {
    state.exhibitionLayout = 'timeline';
  }
  bindEvents();
  state.auth = await getAuthSession();
  await loadData();
  onAuthChange((_event, session) => refreshAuthAndUI(session));

  if (state.auth.notAllowlisted || state.auth.error) {
    openAuthModal();
  } else if (new URLSearchParams(window.location.search).get('curator') === '1' && !state.auth.isCurator) {
    openAuthModal();
  }
}

init();
