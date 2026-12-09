import { createClient } from '@supabase/supabase-js';
import { DEFAULT_TAXONOMY, normalizeTaxonomy } from './exif.js';

export const DEFAULT_PROFILE = {
  childName: 'Dov',
  birthdate: '2021-03-14',
  subtitle:
    'Every drawing, painting, and collage filed under a personal Archival Taxonomy — automatically dated from photo metadata and indexed by age and theme.',
};

export const SAMPLE_ARTWORKS = [
  {
    id: 'sample-01',
    isSample: true,
    title: 'Yellow Storm & Blue Wheels',
    date: '2023-11-08',
    time: '15:24:10',
    subject: 'abstract',
    medium: 'Crayon & Wax',
    paper: 'Cream sketchbook paper, 9 × 12 in',
    story: '“Fast circles, fast circles!” Drawn standing at the kitchen table with two chunky wax crayons held in one fist.',
    tags: ['scribble', 'kitchen-table', 'early-marks'],
    favorite: false,
    imageSrc: '/assets/art_yellow_storm.jpg',
    thumbSrc: '/assets/art_yellow_storm.jpg',
    palette: ['#e9be3b', '#3862b2', '#d95338', '#418a4a', '#efe8d8'],
    metadata: {
      container: 'JPEG', dateSource: 'EXIF', dateSourceLabel: 'EXIF DateTimeOriginal', dateConfidence: 'high',
      camera: 'Apple iPhone 14 Pro', lens: 'iPhone 14 Pro 24mm f/1.78', exposure: '6.9mm · f/1.8 · 1/120s · ISO 125',
      width: 1100, height: 825, fileName: 'IMG_20231108_152410.jpg', fileSizeLabel: '233.0 KB', colorSpace: 'sRGB', orientation: 1,
    },
    createdAt: '2023-11-08T15:24:10Z',
  },
  {
    id: 'sample-02',
    isSample: true,
    title: 'Red House in the Rain',
    date: '2024-06-19',
    time: '10:42:05',
    subject: 'places',
    medium: 'Watercolor',
    paper: 'Cold-press watercolor sheet, 8 × 10 in',
    story: 'First painting where the house stayed dry inside a big pouring storm. He kept adding water until the blue clouds ran down the sides.',
    tags: ['house', 'rain', 'weather'],
    favorite: true,
    imageSrc: '/assets/art_rain_house.jpg',
    thumbSrc: '/assets/art_rain_house.jpg',
    palette: ['#9e4633', '#306a99', '#1e426c', '#dfd181', '#779cb4'],
    metadata: {
      container: 'JPEG', dateSource: 'EXIF', dateSourceLabel: 'EXIF DateTimeOriginal', dateConfidence: 'high',
      camera: 'Apple iPhone 14 Pro', lens: 'iPhone 14 Pro 24mm f/1.78', exposure: '6.9mm · f/1.8 · 1/250s · ISO 64',
      width: 825, height: 1100, fileName: 'IMG_20240619_104205.jpg', fileSizeLabel: '218.0 KB', colorSpace: 'sRGB', orientation: 1,
    },
    createdAt: '2024-06-19T10:42:05Z',
  },
  {
    id: 'sample-03',
    isSample: true,
    title: 'Tallest Dinosaur on Earth',
    date: '2025-01-27',
    time: '16:15:33',
    subject: 'creatures',
    medium: 'Marker & Ink',
    paper: 'Heavy white drawing pad, 11 × 14 in',
    story: '“He eats the purple clouds when he is hungry.” Counted out twenty orange spikes along its spine before signing off.',
    tags: ['dinosaur', 'creatures', 'green'],
    favorite: false,
    imageSrc: '/assets/art_tall_dino.jpg',
    thumbSrc: '/assets/art_tall_dino.jpg',
    palette: ['#0f6e49', '#cc5514', '#403b8c', '#4f8c45', '#ececeb'],
    metadata: {
      container: 'JPEG', dateSource: 'EXIF', dateSourceLabel: 'EXIF DateTimeOriginal', dateConfidence: 'high',
      camera: 'FUJIFILM X100V', lens: 'Fujinon 23mm f/2', exposure: '23mm · f/2.8 · 1/160s · ISO 400',
      width: 1100, height: 825, fileName: 'DSCF4102.JPG', fileSizeLabel: '193.6 KB', colorSpace: 'sRGB', orientation: 1,
    },
    createdAt: '2025-01-27T16:15:33Z',
  },
  {
    id: 'sample-04',
    isSample: true,
    title: 'Big Whale & Tiny Red Boat',
    date: '2025-09-14',
    time: '14:08:51',
    subject: 'creatures',
    medium: 'Tempera & Acrylic',
    paper: 'Heavy easel tempera paper, 12 × 18 in',
    story: 'Painted right after our aquarium afternoon. He mixed three blues straight on the paper and tapped the brush for the splashing spout.',
    tags: ['ocean', 'whale', 'boat', 'easel'],
    favorite: true,
    imageSrc: '/assets/art_ocean_whale.jpg',
    thumbSrc: '/assets/art_ocean_whale.jpg',
    palette: ['#134490', '#1d828c', '#a82a2c', '#82b6cc', '#d7d6cf'],
    metadata: {
      container: 'JPEG', dateSource: 'EXIF', dateSourceLabel: 'EXIF DateTimeOriginal', dateConfidence: 'high',
      camera: 'Apple iPhone 15 Pro', lens: 'iPhone 15 Pro 24mm f/1.78', exposure: '6.8mm · f/1.8 · 1/200s · ISO 80',
      width: 1100, height: 825, fileName: 'IMG_20250914_140851.jpg', fileSizeLabel: '197.3 KB', colorSpace: 'sRGB', orientation: 1,
    },
    createdAt: '2025-09-14T14:08:51Z',
  },
  {
    id: 'sample-05',
    isSample: true,
    title: 'Night Rocket to Saturn',
    date: '2026-04-22',
    time: '17:36:12',
    subject: 'space',
    medium: 'Collage & Cut Paper',
    paper: 'Cut construction & tissue paper on navy card, 9 × 12 in',
    story: 'Cut the two silver portholes all by himself and tore strips of yellow and orange tissue paper so the engine fire would look “crinkly.”',
    tags: ['space', 'rocket', 'scissors'],
    favorite: true,
    imageSrc: '/assets/art_paper_rocket.jpg',
    thumbSrc: '/assets/art_paper_rocket.jpg',
    palette: ['#2e3d57', '#d85c3f', '#e7bd48', '#b8b9b4', '#e3d4ad'],
    metadata: {
      container: 'JPEG', dateSource: 'EXIF', dateSourceLabel: 'EXIF DateTimeOriginal', dateConfidence: 'high',
      camera: 'FUJIFILM X100V', lens: 'Fujinon 23mm f/2', exposure: '23mm · f/4 · 1/125s · ISO 320',
      width: 825, height: 1100, fileName: 'DSCF6290.JPG', fileSizeLabel: '174.4 KB', colorSpace: 'sRGB', orientation: 1,
    },
    createdAt: '2026-04-22T17:36:12Z',
  },
  {
    id: 'sample-06',
    isSample: true,
    title: 'Sunflowers Taller Than Us',
    date: '2026-10-11',
    time: '11:19:44',
    subject: 'people',
    medium: 'Pastel & Chalk',
    paper: 'Kraft oatmeal drawing sheet, 11 × 14 in',
    story: 'He insisted the sunflowers had to reach the sky first, then drew all three of us holding hands, and added Milo the cat last so he wouldn’t feel left out.',
    tags: ['family', 'sunflowers', 'cat'],
    favorite: false,
    imageSrc: '/assets/art_family_garden.jpg',
    thumbSrc: '/assets/art_family_garden.jpg',
    palette: ['#e4a635', '#ad3e33', '#3675a4', '#4f7a3d', '#c7b59e'],
    metadata: {
      container: 'JPEG', dateSource: 'EXIF', dateSourceLabel: 'EXIF DateTimeOriginal', dateConfidence: 'high',
      camera: 'Apple iPhone 15 Pro', lens: 'iPhone 15 Pro 24mm f/1.78', exposure: '6.8mm · f/1.8 · 1/320s · ISO 50',
      width: 1100, height: 825, fileName: 'IMG_20261011_111944.jpg', fileSizeLabel: '319.1 KB', colorSpace: 'sRGB', orientation: 1,
    },
    createdAt: '2026-10-11T11:19:44Z',
  },
];

// ---------------------------------------------------------------------------
// Supabase Client Setup (Activates Automatically When Env Vars Are Set)
// ---------------------------------------------------------------------------

function normalizeSupabaseUrl(raw) {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const dashMatch = trimmed.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  if (dashMatch) return `https://${dashMatch[1]}.supabase.co`;
  try {
    const u = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    return u.origin;
  } catch {
    return trimmed.replace(/\/+$/, '');
  }
}

const SUPABASE_URL = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isCloudConfigured = Boolean(
  SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_URL.includes('your-project-ref') &&
    !SUPABASE_ANON_KEY.includes('your-supabase')
);

export const supabase = isCloudConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

const BUCKET = 'artworks';

// ---------------------------------------------------------------------------
// Local IndexedDB Fallback (Used When Running Locally Without Supabase Keys)
// ---------------------------------------------------------------------------

const DB_NAME = 'dov_artwork_archive_local_v2';
const STORE_NAME = 'kv';

function openDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const req = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const raw = localStorage.getItem(`dov_local_${key}`);
      return raw ? JSON.parse(raw) : undefined;
    } catch {
      return undefined;
    }
  }
}

async function idbSet(key, value) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(`dov_local_${key}`, JSON.stringify(value));
    } catch {
      // Remain cleanly in memory
    }
  }
}

function publicStorageUrl(path) {
  if (!path) return '';
  if (/^(https?:|data:|\/)/i.test(path)) return path;
  if (!supabase) return path;
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data?.publicUrl || '';
}

function resolveStoredAngles(rawAngles) {
  if (!Array.isArray(rawAngles) || !rawAngles.length) return [];
  return rawAngles
    .filter((a) => a && (a.path || a.imageSrc))
    .map((a, idx) => {
      const imageSrc = a.path ? publicStorageUrl(a.path) : a.imageSrc;
      const thumbSrc = a.thumbPath ? publicStorageUrl(a.thumbPath) : a.thumbSrc || imageSrc;
      return {
        id: a.id || `angle-${idx + 2}`,
        path: a.path || null,
        thumbPath: a.thumbPath || null,
        imageSrc,
        thumbSrc,
        label: a.label || `Angle ${idx + 2}`,
      };
    });
}

export function serializeAnglesForStorage(angles) {
  if (!Array.isArray(angles) || !angles.length) return [];
  return angles
    .filter((a) => a && (a.path || a.imageSrc))
    .map((a, idx) => {
      if (a.path) {
        return {
          id: a.id || `angle-${idx + 2}`,
          path: a.path,
          ...(a.thumbPath ? { thumbPath: a.thumbPath } : {}),
          label: a.label || `Angle ${idx + 2}`,
        };
      }
      return {
        id: a.id || `angle-${idx + 2}`,
        imageSrc: a.imageSrc,
        thumbSrc: a.thumbSrc || a.imageSrc,
        label: a.label || `Angle ${idx + 2}`,
      };
    });
}

export function resolveStoredModel3D(rawModel) {
  if (!rawModel || typeof rawModel !== 'object') return null;
  const url = rawModel.path ? publicStorageUrl(rawModel.path) : rawModel.url || rawModel.dataUrl || '';
  if (!url) return null;
  return {
    path: rawModel.path || null,
    url,
    source: rawModel.source || 'upload',
    quality: rawModel.quality || null,
    qualityLabel: rawModel.qualityLabel || null,
    fileName: rawModel.fileName || 'model.glb',
    fileSize: rawModel.fileSize || null,
    inputCount: rawModel.inputCount || null,
    isTemporaryUrl: Boolean(!rawModel.path && rawModel.isTemporaryUrl),
    createdAt: rawModel.createdAt || null,
  };
}

export function serializeModel3DForStorage(model) {
  if (!model || typeof model !== 'object') return null;
  if (model.path) {
    return {
      path: model.path,
      source: model.source || 'upload',
      ...(model.quality ? { quality: model.quality } : {}),
      ...(model.qualityLabel ? { qualityLabel: model.qualityLabel } : {}),
      fileName: model.fileName || 'model.glb',
      ...(model.fileSize ? { fileSize: model.fileSize } : {}),
      ...(model.inputCount ? { inputCount: model.inputCount } : {}),
      ...(model.createdAt ? { createdAt: model.createdAt } : {}),
    };
  }
  const url = model.url || model.dataUrl || '';
  if (!url) return null;
  return {
    url,
    source: model.source || 'upload',
    ...(model.quality ? { quality: model.quality } : {}),
    ...(model.qualityLabel ? { qualityLabel: model.qualityLabel } : {}),
    fileName: model.fileName || 'model.glb',
    ...(model.fileSize ? { fileSize: model.fileSize } : {}),
    ...(model.inputCount ? { inputCount: model.inputCount } : {}),
    ...(model.isTemporaryUrl ? { isTemporaryUrl: true } : {}),
    ...(model.createdAt ? { createdAt: model.createdAt } : {}),
  };
}

export function getArtworkModel3D(item) {
  if (!item) return null;
  return resolveStoredModel3D(item.metadata?.model3d);
}

export function getArtworkFrames(item) {
  if (!item) return [];
  const primary = {
    id: 'primary',
    isPrimary: true,
    imageSrc: item.imageSrc,
    thumbSrc: item.thumbSrc || item.imageSrc,
    label: 'Front',
  };
  const extras = resolveStoredAngles(item.metadata?.angles);
  return [primary, ...extras];
}

function mapCloudRow(row) {
  const imageSrc = publicStorageUrl(row.image_path);
  const thumbSrc = row.thumb_path ? publicStorageUrl(row.thumb_path) : imageSrc;
  const rawMeta = row.metadata && typeof row.metadata === 'object' ? row.metadata : {};
  const angles = resolveStoredAngles(rawMeta.angles);
  const model3d = resolveStoredModel3D(rawMeta.model3d);
  const metadata = {
    ...rawMeta,
    ...(angles.length ? { angles } : {}),
    ...(model3d ? { model3d } : {}),
  };
  return {
    id: row.id,
    isSample: false,
    title: row.title,
    date: row.date,
    time: row.time || '',
    subject: row.subject || 'general',
    medium: row.medium || '',
    paper: row.paper || '',
    story: row.story || '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    favorite: Boolean(row.favorite),
    imageSrc,
    thumbSrc,
    imagePath: row.image_path,
    thumbPath: row.thumb_path || null,
    palette: Array.isArray(row.palette) ? row.palette : [],
    metadata,
    createdAt: row.created_at,
  };
}

function dataUrlToBlob(dataUrl) {
  const [header, b64] = dataUrl.split(',');
  const mime = header.match(/data:([^;]+)/)?.[1] || 'image/jpeg';
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

// ---------------------------------------------------------------------------
// Unified Archive Backend API
// ---------------------------------------------------------------------------

export async function resolveAuthFromSession(session) {
  if (!isCloudConfigured) {
    return {
      mode: 'local',
      user: null,
      isCurator: sessionStorage.getItem('dov_local_curator') === '1',
      notAllowlisted: false,
      error: null,
    };
  }
  if (!session?.user) {
    return { mode: 'cloud', user: null, isCurator: false, notAllowlisted: false, error: null };
  }
  const { data: curatorRow, error } = await supabase
    .from('archive_curators')
    .select('email')
    .limit(1)
    .maybeSingle();

  if (error) {
    return {
      mode: 'cloud',
      user: session.user,
      isCurator: false,
      notAllowlisted: false,
      error: error.message || 'Could not verify curator allowlist. Make sure supabase/schema.sql has been run.',
    };
  }

  return {
    mode: 'cloud',
    user: session.user,
    isCurator: Boolean(curatorRow),
    notAllowlisted: !curatorRow,
    error: null,
  };
}

export async function getAuthSession() {
  if (!isCloudConfigured) {
    return resolveAuthFromSession(null);
  }
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    return { mode: 'cloud', user: null, isCurator: false, notAllowlisted: false, error: error.message };
  }
  return resolveAuthFromSession(data?.session || null);
}

export function onAuthChange(callback) {
  if (!isCloudConfigured) return () => {};
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'INITIAL_SESSION') return;
    // Defer off Supabase GoTrue's internal auth lock to prevent deadlocks on subsequent queries
    window.setTimeout(() => {
      callback(event, session);
    }, 0);
  });
  return () => data.subscription.unsubscribe();
}

export async function signInWithPassword(email, password) {
  if (!isCloudConfigured) {
    sessionStorage.setItem('dov_local_curator', '1');
    return { data: { session: null }, error: null };
  }
  return supabase.auth.signInWithPassword({ email: email.trim(), password });
}

export async function sendMagicLink(email) {
  if (!isCloudConfigured) {
    sessionStorage.setItem('dov_local_curator', '1');
    return { error: null };
  }
  return supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
      shouldCreateUser: false,
    },
  });
}

export async function signOutCurator() {
  if (!isCloudConfigured) {
    sessionStorage.removeItem('dov_local_curator');
    return;
  }
  await supabase.auth.signOut();
}

export async function loadArchive() {
  if (!isCloudConfigured) {
    const [profile, taxonomy, artworks] = await Promise.all([
      idbGet('profile'),
      idbGet('taxonomy'),
      idbGet('artworks'),
    ]);
    const finalProfile = profile ? { ...DEFAULT_PROFILE, ...profile } : { ...DEFAULT_PROFILE };
    const finalTax = taxonomy ? normalizeTaxonomy(taxonomy) : normalizeTaxonomy(DEFAULT_TAXONOMY);
    let finalArt = Array.isArray(artworks) ? artworks : null;
    if (!finalArt) {
      finalArt = SAMPLE_ARTWORKS.map((x) => ({ ...x }));
      await Promise.all([idbSet('profile', finalProfile), idbSet('taxonomy', finalTax), idbSet('artworks', finalArt)]);
    }
    return { profile: finalProfile, taxonomy: finalTax, artworks: finalArt };
  }

  const [settingsRes, artworksRes] = await Promise.all([
    supabase.from('archive_settings').select('*').eq('id', 1).maybeSingle(),
    supabase.from('artworks').select('*').order('date', { ascending: false }).order('created_at', { ascending: false }),
  ]);

  if (settingsRes.error) throw settingsRes.error;
  if (artworksRes.error) throw artworksRes.error;

  const row = settingsRes.data;
  const profile = row
    ? {
        childName: row.child_name || DEFAULT_PROFILE.childName,
        birthdate: row.birthdate || DEFAULT_PROFILE.birthdate,
        subtitle: row.subtitle || DEFAULT_PROFILE.subtitle,
      }
    : { ...DEFAULT_PROFILE };

  const taxonomy = normalizeTaxonomy(row?.taxonomy || DEFAULT_TAXONOMY);
  const artworks = (artworksRes.data || []).map(mapCloudRow);

  return { profile, taxonomy, artworks };
}

export async function saveSettingsAndTaxonomy(profile, taxonomy) {
  if (!isCloudConfigured) {
    await Promise.all([idbSet('profile', profile), idbSet('taxonomy', taxonomy)]);
    return;
  }
  const { error } = await supabase
    .from('archive_settings')
    .upsert(
      {
        id: 1,
        child_name: profile.childName,
        birthdate: profile.birthdate,
        subtitle: profile.subtitle,
        taxonomy,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
  if (error) throw error;
}

async function uploadBlobToStorage(path, blob) {
  const res = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: blob.type || 'image/jpeg',
    cacheControl: '31536000',
    upsert: false,
  });
  if (res.error) throw res.error;
  return path;
}

export async function uploadArtworkAngle(artworkId, year, angleDraft) {
  const angleId = angleDraft.id || `ang-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const label = angleDraft.label || 'Angle';
  if (!isCloudConfigured) {
    return {
      id: angleId,
      imageSrc: angleDraft.imageSrc,
      thumbSrc: angleDraft.thumbDataUrl || angleDraft.thumbSrc || angleDraft.imageSrc,
      label,
    };
  }

  let fullBlob = angleDraft.fullBlob;
  if (!fullBlob && angleDraft.imageSrc?.startsWith('data:')) {
    fullBlob = dataUrlToBlob(angleDraft.imageSrc);
  } else if (!fullBlob && angleDraft.imageSrc) {
    const res = await fetch(angleDraft.imageSrc);
    fullBlob = await res.blob();
  }
  if (!fullBlob) throw new Error('Missing image data for 3D angle.');

  const safeYear = String(year || new Date().toISOString().slice(0, 4)).slice(0, 4);
  const basePath = `${safeYear}/${artworkId}-${angleId}`;
  const fullPath = `${basePath}.jpg`;
  const thumbPath = `${basePath}-thumb.jpg`;

  await uploadBlobToStorage(fullPath, fullBlob);
  let uploadedThumbPath = null;
  if (angleDraft.thumbBlob) {
    try {
      await uploadBlobToStorage(thumbPath, angleDraft.thumbBlob);
      uploadedThumbPath = thumbPath;
    } catch {
      uploadedThumbPath = null;
    }
  }

  return {
    id: angleId,
    path: fullPath,
    thumbPath: uploadedThumbPath,
    imageSrc: publicStorageUrl(fullPath),
    thumbSrc: uploadedThumbPath ? publicStorageUrl(uploadedThumbPath) : publicStorageUrl(fullPath),
    label,
  };
}

export async function removeArtworkAngleFiles(paths) {
  if (!isCloudConfigured || !Array.isArray(paths) || !paths.length) return;
  const clean = paths.filter((p) => p && !/^(https?:|data:|\/)/i.test(p));
  if (clean.length) {
    await supabase.storage.from(BUCKET).remove(clean);
  }
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read 3D model file.'));
    reader.readAsDataURL(blob);
  });
}

export async function uploadArtworkModel3D(artworkId, year, fileOrBlob, info = {}) {
  if (!fileOrBlob) throw new Error('Missing 3D model file (.glb).');
  const fileName = info.fileName || fileOrBlob.name || 'model.glb';
  const fileSize = fileOrBlob.size || info.fileSize || null;
  const source = info.source || 'upload';
  const quality = info.quality || null;
  const qualityLabel = info.qualityLabel || null;
  const inputCount = info.inputCount || null;
  const createdAt = new Date().toISOString();

  if (!isCloudConfigured) {
    const dataUrl = await blobToDataUrl(fileOrBlob);
    return {
      path: null,
      url: dataUrl,
      source,
      quality,
      qualityLabel,
      fileName,
      fileSize,
      inputCount,
      createdAt,
    };
  }

  const safeYear = String(year || new Date().toISOString().slice(0, 4)).slice(0, 4);
  const stamp = Date.now().toString(36);
  const modelPath = `${safeYear}/${artworkId}-model-${stamp}.glb`;

  const uploadRes = await supabase.storage.from(BUCKET).upload(modelPath, fileOrBlob, {
    contentType: 'model/gltf-binary',
    cacheControl: '31536000',
    upsert: false,
  });

  if (uploadRes.error) {
    const msg = String(uploadRes.error.message || '');
    const sizeBlocked = /maximum allowed size|too large|payload|413|size limit/i.test(msg);
    const mimeBlocked = !sizeBlocked && /mime|type|not allowed|invalid/i.test(msg);
    const err = new Error(
      sizeBlocked
        ? `High-poly .glb (${((fileSize || 0) / (1024 * 1024)).toFixed(1)} MB) exceeds your Supabase bucket size limit.`
        : mimeBlocked
        ? 'Supabase storage bucket "artworks" needs model/gltf-binary enabled in allowed MIME types.'
        : msg || 'Could not upload 3D .glb model to storage.'
    );
    err.code = sizeBlocked ? 'BUCKET_SIZE_LIMIT' : mimeBlocked ? 'BUCKET_MIME_BLOCKED' : 'UPLOAD_FAILED';
    err.fileSize = fileSize;
    throw err;
  }

  return {
    path: modelPath,
    url: publicStorageUrl(modelPath),
    source,
    quality,
    qualityLabel,
    fileName,
    fileSize,
    inputCount,
    createdAt,
  };
}

export async function createArtworkRecord(draft, localList) {
  const queuedAngles = Array.isArray(draft.angles) ? draft.angles : [];
  if (!isCloudConfigured) {
    const storedAngles = queuedAngles.map((a, idx) => ({
      id: a.id || `ang-${idx + 2}`,
      imageSrc: a.imageSrc,
      thumbSrc: a.thumbDataUrl || a.thumbSrc || a.imageSrc,
      label: a.label || `Angle ${idx + 2}`,
    }));
    const meta = { ...(draft.metadata || {}) };
    if (draft.originalImageSrc && draft.originalImageSrc !== draft.imageSrc) {
      meta.originalImageSrc = draft.originalImageSrc;
      meta.originalThumbSrc = draft.originalThumbSrc || draft.originalImageSrc;
    }
    if (storedAngles.length) meta.angles = storedAngles;
    if (draft.model3dFile) {
      meta.model3d = await uploadArtworkModel3D('local', draft.date?.slice(0, 4), draft.model3dFile, {
        fileName: draft.model3dFile.name,
        source: 'upload',
      });
    }
    const record = {
      id: `art-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      isSample: false,
      title: draft.title,
      date: draft.date,
      time: draft.time || '',
      subject: draft.subject || 'general',
      medium: draft.medium || '',
      paper: draft.paper || '',
      story: draft.story || '',
      tags: draft.tags || [],
      favorite: Boolean(draft.favorite),
      imageSrc: draft.imageSrc,
      thumbSrc: draft.thumbDataUrl || draft.imageSrc,
      palette: draft.palette || [],
      metadata: meta,
      createdAt: new Date().toISOString(),
    };
    const next = [record, ...localList];
    await idbSet('artworks', next);
    return record;
  }

  const id = crypto.randomUUID();
  const year = (draft.date || new Date().toISOString().slice(0, 10)).slice(0, 4);
  const imagePath = `${year}/${id}.jpg`;
  const thumbPath = `${year}/${id}-thumb.jpg`;

  let fullBlob = draft.fullBlob;
  if (!fullBlob && draft.imageSrc?.startsWith('data:')) {
    fullBlob = dataUrlToBlob(draft.imageSrc);
  } else if (!fullBlob && draft.imageSrc) {
    const res = await fetch(draft.imageSrc);
    fullBlob = await res.blob();
  }
  if (!fullBlob) throw new Error('Missing image file data for upload.');

  const uploadedPaths = [];
  await uploadBlobToStorage(imagePath, fullBlob);
  uploadedPaths.push(imagePath);

  let uploadedThumbPath = null;
  if (draft.thumbBlob) {
    try {
      await uploadBlobToStorage(thumbPath, draft.thumbBlob);
      uploadedThumbPath = thumbPath;
      uploadedPaths.push(thumbPath);
    } catch {
      uploadedThumbPath = null;
    }
  }

  let uploadedOrigPath = null;
  if (draft.originalFullBlob && draft.originalFullBlob !== fullBlob) {
    const origPath = `${year}/${id}-orig.jpg`;
    try {
      await uploadBlobToStorage(origPath, draft.originalFullBlob);
      uploadedOrigPath = origPath;
      uploadedPaths.push(origPath);
    } catch {
      uploadedOrigPath = null;
    }
  }

  const uploadedAngles = [];
  let uploadedModel3d = null;
  try {
    for (let i = 0; i < queuedAngles.length; i += 1) {
      const uploaded = await uploadArtworkAngle(id, year, queuedAngles[i]);
      if (uploaded.path) uploadedPaths.push(uploaded.path);
      if (uploaded.thumbPath) uploadedPaths.push(uploaded.thumbPath);
      uploadedAngles.push(uploaded);
    }
    if (draft.model3dFile) {
      uploadedModel3d = await uploadArtworkModel3D(id, year, draft.model3dFile, {
        fileName: draft.model3dFile.name,
        source: 'upload',
      });
      if (uploadedModel3d.path) uploadedPaths.push(uploadedModel3d.path);
    }
  } catch (err) {
    if (uploadedPaths.length) await supabase.storage.from(BUCKET).remove(uploadedPaths);
    throw err;
  }

  const finalMetadata = { ...(draft.metadata || {}) };
  if (uploadedOrigPath) {
    finalMetadata.originalImagePath = uploadedOrigPath;
  }
  if (uploadedAngles.length) {
    finalMetadata.angles = serializeAnglesForStorage(uploadedAngles);
  }
  if (uploadedModel3d) {
    finalMetadata.model3d = serializeModel3DForStorage(uploadedModel3d);
  }

  const { data, error } = await supabase
    .from('artworks')
    .insert({
      id,
      title: draft.title,
      date: draft.date,
      time: draft.time || '',
      subject: draft.subject || 'general',
      medium: draft.medium || '',
      paper: draft.paper || '',
      story: draft.story || '',
      tags: draft.tags || [],
      favorite: Boolean(draft.favorite),
      image_path: imagePath,
      thumb_path: uploadedThumbPath,
      palette: draft.palette || [],
      metadata: finalMetadata,
    })
    .select()
    .single();

  if (error) {
    // Clean up orphaned storage objects if DB insert fails
    if (uploadedPaths.length) await supabase.storage.from(BUCKET).remove(uploadedPaths);
    throw error;
  }

  return mapCloudRow(data);
}

export async function updateArtworkRecord(id, patch, localList) {
  const cleanPatch = { ...patch };
  if (cleanPatch.metadata && typeof cleanPatch.metadata === 'object') {
    cleanPatch.metadata = { ...cleanPatch.metadata };
    if (Array.isArray(cleanPatch.metadata.angles)) {
      const serialized = serializeAnglesForStorage(cleanPatch.metadata.angles);
      if (serialized.length) cleanPatch.metadata.angles = serialized;
      else delete cleanPatch.metadata.angles;
    }
    if ('model3d' in cleanPatch.metadata) {
      const serializedModel = serializeModel3DForStorage(cleanPatch.metadata.model3d);
      if (serializedModel) cleanPatch.metadata.model3d = serializedModel;
      else delete cleanPatch.metadata.model3d;
    }
  }

  if (!isCloudConfigured) {
    const next = localList.map((a) => (a.id === id ? { ...a, ...cleanPatch } : a));
    await idbSet('artworks', next);
    return next.find((a) => a.id === id);
  }

  const payload = { updated_at: new Date().toISOString() };
  if ('title' in cleanPatch) payload.title = cleanPatch.title;
  if ('date' in cleanPatch) payload.date = cleanPatch.date;
  if ('subject' in cleanPatch) payload.subject = cleanPatch.subject;
  if ('medium' in cleanPatch) payload.medium = cleanPatch.medium;
  if ('paper' in cleanPatch) payload.paper = cleanPatch.paper;
  if ('story' in cleanPatch) payload.story = cleanPatch.story;
  if ('tags' in cleanPatch) payload.tags = cleanPatch.tags;
  if ('favorite' in cleanPatch) payload.favorite = cleanPatch.favorite;
  if ('palette' in cleanPatch) payload.palette = cleanPatch.palette;
  if ('metadata' in cleanPatch) payload.metadata = cleanPatch.metadata;

  const { data, error } = await supabase.from('artworks').update(payload).eq('id', id).select().single();
  if (error) throw error;
  return mapCloudRow(data);
}

export function getArtworkOriginalImageUrl(item) {
  if (!item) return '';
  if (item.metadata?.originalImagePath) {
    return publicStorageUrl(item.metadata.originalImagePath);
  }
  if (item.metadata?.originalImageSrc) {
    return item.metadata.originalImageSrc;
  }
  return item.imageSrc || '';
}

export function hasSavedOriginalPhoto(item) {
  return Boolean(item?.metadata?.originalImagePath || item?.metadata?.originalImageSrc);
}

export async function replaceArtworkPrimaryImage(item, processed, localList) {
  const studioPatch = {
    ...(item.metadata?.studio || {}),
    autoPolished: true,
    tilt: 0,
    trim: 0,
  };
  if (processed.backdrop) studioPatch.backdrop = processed.backdrop;
  if (processed.backdropMode) studioPatch.backdropMode = processed.backdropMode;
  if (processed.paperFlatness) studioPatch.paperFlatness = processed.paperFlatness;
  if (processed.cutoutSensitivity) studioPatch.cutoutSensitivity = processed.cutoutSensitivity;
  if (processed.frame) studioPatch.frame = processed.frame;
  if ('crop' in processed) {
    if (processed.crop) studioPatch.crop = processed.crop;
    else delete studioPatch.crop;
  }

  const nextMeta = {
    ...(item.metadata || {}),
    width: processed.width || item.metadata?.width,
    height: processed.height || item.metadata?.height,
    studio: studioPatch,
  };

  // Preserve the untouched original camera photo so the curator can always restore or re-frame later
  if (isCloudConfigured) {
    if (!nextMeta.originalImagePath && item.imagePath && !/^(https?:|data:|\/)/i.test(item.imagePath)) {
      nextMeta.originalImagePath = item.imagePath;
      if (item.thumbPath && !/^(https?:|data:|\/)/i.test(item.thumbPath)) {
        nextMeta.originalThumbPath = item.thumbPath;
      }
    }
  } else if (!nextMeta.originalImageSrc && item.imageSrc) {
    nextMeta.originalImageSrc = item.imageSrc;
    nextMeta.originalThumbSrc = item.thumbSrc || item.imageSrc;
  }

  if (Array.isArray(nextMeta.angles)) {
    const serialized = serializeAnglesForStorage(nextMeta.angles);
    if (serialized.length) nextMeta.angles = serialized;
    else delete nextMeta.angles;
  }
  if ('model3d' in nextMeta) {
    const serializedModel = serializeModel3DForStorage(nextMeta.model3d);
    if (serializedModel) nextMeta.model3d = serializedModel;
    else delete nextMeta.model3d;
  }

  if (!isCloudConfigured) {
    const next = localList.map((a) =>
      a.id === item.id
        ? {
            ...a,
            imageSrc: processed.dataUrl,
            thumbSrc: processed.thumbDataUrl || processed.dataUrl,
            palette: processed.palette?.length ? processed.palette : a.palette,
            metadata: nextMeta,
          }
        : a
    );
    await idbSet('artworks', next);
    return next.find((a) => a.id === item.id);
  }

  const year = (item.date || new Date().toISOString().slice(0, 10)).slice(0, 4);
  const stamp = Date.now().toString(36);
  const newImagePath = `${year}/${item.id}-studio-${stamp}.jpg`;
  const newThumbPath = `${year}/${item.id}-studio-${stamp}-thumb.jpg`;

  await uploadBlobToStorage(newImagePath, processed.fullBlob);
  let uploadedThumbPath = null;
  if (processed.thumbBlob) {
    try {
      await uploadBlobToStorage(newThumbPath, processed.thumbBlob);
      uploadedThumbPath = newThumbPath;
    } catch {
      uploadedThumbPath = null;
    }
  }

  const payload = {
    image_path: newImagePath,
    thumb_path: uploadedThumbPath,
    metadata: nextMeta,
    updated_at: new Date().toISOString(),
  };
  if (processed.palette?.length) payload.palette = processed.palette;

  const { data, error } = await supabase.from('artworks').update(payload).eq('id', item.id).select().single();
  if (error) {
    await supabase.storage.from(BUCKET).remove([newImagePath, ...(uploadedThumbPath ? [uploadedThumbPath] : [])]);
    throw error;
  }

  // Only remove intermediate replaced files — never delete the preserved originalImagePath backup!
  const protectedOriginals = new Set([nextMeta.originalImagePath, nextMeta.originalThumbPath].filter(Boolean));
  const oldPaths = [item.imagePath, item.thumbPath].filter(
    (p) => p && !/^(https?:|data:|\/)/i.test(p) && !protectedOriginals.has(p)
  );
  if (oldPaths.length) {
    supabase.storage.from(BUCKET).remove(oldPaths).catch(() => {});
  }

  return mapCloudRow(data);
}

export async function restoreArtworkOriginalImage(item, localList) {
  if (!hasSavedOriginalPhoto(item)) throw new Error('No saved original photo backup found for this artwork.');

  const nextMeta = { ...(item.metadata || {}) };
  const nextStudio = { ...(nextMeta.studio || {}) };
  delete nextStudio.backdrop;
  delete nextStudio.backdropMode;
  delete nextStudio.paperFlatness;
  delete nextStudio.cutoutSensitivity;
  delete nextStudio.frame;
  delete nextStudio.crop;
  nextStudio.autoPolished = false;
  nextStudio.tilt = 0;
  nextStudio.trim = 0;
  nextMeta.studio = nextStudio;

  if (Array.isArray(nextMeta.angles)) {
    const serialized = serializeAnglesForStorage(nextMeta.angles);
    if (serialized.length) nextMeta.angles = serialized;
    else delete nextMeta.angles;
  }
  if ('model3d' in nextMeta) {
    const serializedModel = serializeModel3DForStorage(nextMeta.model3d);
    if (serializedModel) nextMeta.model3d = serializedModel;
    else delete nextMeta.model3d;
  }

  if (!isCloudConfigured) {
    const origSrc = nextMeta.originalImageSrc;
    const origThumb = nextMeta.originalThumbSrc || origSrc;
    delete nextMeta.originalImageSrc;
    delete nextMeta.originalThumbSrc;
    const next = localList.map((a) =>
      a.id === item.id
        ? {
            ...a,
            imageSrc: origSrc,
            thumbSrc: origThumb,
            metadata: nextMeta,
          }
        : a
    );
    await idbSet('artworks', next);
    return next.find((a) => a.id === item.id);
  }

  const origImagePath = nextMeta.originalImagePath;
  const origThumbPath = nextMeta.originalThumbPath || null;
  delete nextMeta.originalImagePath;
  delete nextMeta.originalThumbPath;

  const { data, error } = await supabase
    .from('artworks')
    .update({
      image_path: origImagePath,
      thumb_path: origThumbPath,
      metadata: nextMeta,
      updated_at: new Date().toISOString(),
    })
    .eq('id', item.id)
    .select()
    .single();
  if (error) throw error;

  const studioPaths = [item.imagePath, item.thumbPath].filter(
    (p) => p && !/^(https?:|data:|\/)/i.test(p) && p !== origImagePath && p !== origThumbPath
  );
  if (studioPaths.length) {
    supabase.storage.from(BUCKET).remove(studioPaths).catch(() => {});
  }

  return mapCloudRow(data);
}

export async function deleteArtworkRecord(item, localList) {
  if (!isCloudConfigured) {
    const next = localList.filter((a) => a.id !== item.id);
    await idbSet('artworks', next);
    return;
  }
  const { error } = await supabase.from('artworks').delete().eq('id', item.id);
  if (error) throw error;

  const anglePaths = (item.metadata?.angles || []).flatMap((a) => [a.path, a.thumbPath]);
  const modelPath = item.metadata?.model3d?.path || null;
  const origPaths = [item.metadata?.originalImagePath, item.metadata?.originalThumbPath];
  const paths = [...new Set([item.imagePath, item.thumbPath, modelPath, ...origPaths, ...anglePaths])].filter(
    (p) => p && !/^(https?:|data:|\/)/i.test(p)
  );
  if (paths.length) {
    await supabase.storage.from(BUCKET).remove(paths);
  }
}

export async function reassignSubjectInStore(removedSubjectId, localList) {
  if (!isCloudConfigured) {
    const next = localList.map((a) => (a.subject === removedSubjectId ? { ...a, subject: 'general' } : a));
    await idbSet('artworks', next);
    return;
  }
  const { error } = await supabase.from('artworks').update({ subject: 'general' }).eq('subject', removedSubjectId);
  if (error) throw error;
}

export async function saveLocalArtworksList(artworks) {
  if (!isCloudConfigured) {
    await idbSet('artworks', artworks);
  }
}

// ---------------------------------------------------------------------------
// Google Drive Folder Sync & 3D Reconstruction Clients (Vercel Serverless /api/*)
// ---------------------------------------------------------------------------

async function getCuratorAuthHeaders() {
  if (!isCloudConfigured || !supabase) return {};
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function listGoogleDriveFolder(folderInput) {
  const headers = await getCuratorAuthHeaders();
  const params = new URLSearchParams({ folderId: String(folderInput || '').trim() });
  const res = await fetch(`/api/drive-list?${params.toString()}`, { headers, cache: 'no-store' });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const err = new Error(
      'Google Drive sync endpoints (/api/drive-list) run automatically once deployed on Vercel (or locally with `npx vercel dev`).'
    );
    err.code = 'API_UNAVAILABLE';
    throw err;
  }

  const body = await res.json();
  if (!res.ok) {
    const err = new Error(body?.error || `Drive scan failed (HTTP ${res.status})`);
    err.code = body?.code || 'DRIVE_ERROR';
    throw err;
  }
  return body;
}

export async function fetchDriveFileBytes(fileId, mode = 'media') {
  const headers = await getCuratorAuthHeaders();
  const params = new URLSearchParams({ fileId, mode });
  const res = await fetch(`/api/drive-file?${params.toString()}`, { headers });
  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    throw new Error(msg || `Could not download file from Google Drive (HTTP ${res.status})`);
  }
  const blob = await res.blob();
  return blob;
}

export async function start3DModelGeneration(imageUrls, quality = 'rodin-pro') {
  const headers = {
    'Content-Type': 'application/json',
    ...(await getCuratorAuthHeaders()),
  };
  const res = await fetch('/api/generate-3d', {
    method: 'POST',
    headers,
    body: JSON.stringify({ action: 'start', imageUrls, quality }),
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const err = new Error(
      '3D reconstruction endpoint (/api/generate-3d) runs on your deployed Vercel site. You can also upload a .glb file directly from Scaniverse or Polycam!'
    );
    err.code = 'API_UNAVAILABLE';
    throw err;
  }

  const body = await res.json();
  if (!res.ok) {
    const err = new Error(body?.error || `Could not start 3D reconstruction (HTTP ${res.status})`);
    err.code = body?.code || 'GEN3D_ERROR';
    throw err;
  }
  return body;
}

export async function poll3DModelGeneration(statusUrl, responseUrl) {
  const headers = {
    'Content-Type': 'application/json',
    ...(await getCuratorAuthHeaders()),
  };
  const res = await fetch('/api/generate-3d', {
    method: 'POST',
    headers,
    body: JSON.stringify({ action: 'status', statusUrl, responseUrl }),
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(body?.error || `Could not check 3D job status (HTTP ${res.status})`);
    err.code = body?.code || 'GEN3D_POLL_ERROR';
    throw err;
  }
  return body;
}

export async function downloadGenerated3DBlob(modelUrl) {
  // Try direct fetch from fal.media CDN first (supports >4.5 MB high-poly meshes)
  try {
    const directRes = await fetch(modelUrl, { mode: 'cors' });
    if (directRes.ok) {
      return await directRes.blob();
    }
  } catch {
    // Fall back to small-file server proxy below
  }

  const headers = await getCuratorAuthHeaders();
  const params = new URLSearchParams({ action: 'download', url: modelUrl });
  const res = await fetch(`/api/generate-3d?${params.toString()}`, { headers });
  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    throw new Error(msg || `Could not download generated 3D .glb file (HTTP ${res.status})`);
  }
  return res.blob();
}

export async function persistGenerated3DModel(artworkId, year, modelUrl, info = {}) {
  const fileName = info.fileName || 'model.glb';
  const source = info.source || 'fal-ai/hyper3d/rodin/v2.5';
  const quality = info.quality || null;
  const qualityLabel = info.qualityLabel || null;
  const inputCount = info.inputCount || null;
  const createdAt = new Date().toISOString();

  // Preferred path on cloud: server-to-server transfer from fal.media -> Supabase Storage.
  // Bypasses Vercel's 4.5 MB response limit, browser CORS, and client upload bandwidth.
  if (isCloudConfigured) {
    try {
      const headers = {
        'Content-Type': 'application/json',
        ...(await getCuratorAuthHeaders()),
      };
      const res = await fetch('/api/generate-3d', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'persist', artworkId, year, modelUrl }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const body = await res.json();
        if (res.ok && body?.path) {
          return {
            path: body.path,
            url: publicStorageUrl(body.path),
            source,
            quality,
            qualityLabel,
            fileName,
            fileSize: body.fileSize || info.fileSize || null,
            inputCount,
            createdAt,
          };
        }
        if (body?.code === 'BUCKET_MIME_BLOCKED' || body?.code === 'BUCKET_SIZE_LIMIT') {
          const err = new Error(body.error || 'Supabase bucket rejected the .glb file.');
          err.code = body.code;
          err.fileSize = body.fileSize || info.fileSize || null;
          throw err;
        }
      }
    } catch (err) {
      if (err?.code === 'BUCKET_MIME_BLOCKED' || err?.code === 'BUCKET_SIZE_LIMIT') {
        throw err;
      }
      // Fall through to direct browser download + upload if server persist timed out or failed
    }
  }

  const glbBlob = await downloadGenerated3DBlob(modelUrl);
  return uploadArtworkModel3D(artworkId, year, glbBlob, {
    fileName,
    fileSize: glbBlob.size || info.fileSize || null,
    source,
    quality,
    qualityLabel,
    inputCount,
  });
}

export async function requestStudioCutoutBlob(imageUrl, { sensitivity = 'high' } = {}) {
  const authHeaders = await getCuratorAuthHeaders();
  const res = await fetch('/api/studio-backdrop', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
    },
    body: JSON.stringify({ imageUrl, sensitivity }),
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const err = new Error(
      'AI background isolation (/api/studio-backdrop) runs on your deployed Vercel site. Using Uniform Mat mode locally.'
    );
    err.code = 'API_UNAVAILABLE';
    throw err;
  }

  const body = await res.json();
  if (!res.ok || !body?.cutoutUrl) {
    const err = new Error(body?.error || `Could not isolate artwork background (HTTP ${res.status}).`);
    err.code = body?.code || 'CUTOUT_ERROR';
    throw err;
  }

  // Fetch transparent cutout PNG directly from fal.media (CORS-enabled), with server proxy fallback
  try {
    const directRes = await fetch(body.cutoutUrl, { mode: 'cors' });
    if (directRes.ok) {
      return { blob: await directRes.blob(), model: body.model || 'fal-ai/birefnet/v2' };
    }
  } catch {
    // Fall through to proxy
  }

  const params = new URLSearchParams({ action: 'proxy', url: body.cutoutUrl });
  const proxyRes = await fetch(`/api/studio-backdrop?${params.toString()}`, { headers: authHeaders });
  if (!proxyRes.ok) {
    throw new Error(`Could not download cutout image (HTTP ${proxyRes.status}).`);
  }
  return { blob: await proxyRes.blob(), model: body.model || 'fal-ai/birefnet/v2' };
}



