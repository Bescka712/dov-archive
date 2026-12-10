/**
 * Archival Studio Polish & Gallery Presentation Engine.
 * - Provides cohesive museum lighting presets & non-destructive optical grades
 *   that apply immediately across every piece in the archive.
 * - Provides fast, zero-dependency browser Canvas Auto White-Balance, Levels,
 *   Straighten, 90° Rotate, and Edge-Trim cropping for new uploads & edits.
 */

export const STUDIO_PRESETS = [
  { id: 'museum', label: 'Museum', desc: 'Cohesive gallery daylight & crisp blacks' },
  { id: 'daylight', label: 'Daylight', desc: 'Bright north-window studio illumination' },
  { id: 'archival', label: 'Archival Flat', desc: 'Crisp white paper & flat-copy contrast' },
  { id: 'warm', label: 'Monograph', desc: 'Soft warm exhibition print tone' },
  { id: 'original', label: 'Original', desc: 'Untouched camera photo' },
];

export const STUDIO_BACKDROPS = [
  {
    id: 'gallery',
    label: 'Gallery Seamless',
    shortLabel: 'Gallery',
    desc: 'Warm-neutral museum seamless paper with soft overhead light',
    swatch: '#F3F1EC',
    top: '#F8F7F4',
    bottom: '#EAE7E0',
    spot: 'rgba(255, 255, 255, 0.56)',
    vignette: 'rgba(38, 34, 28, 0.045)',
    shadowRgb: '28, 24, 20',
  },
  {
    id: 'pure-white',
    label: 'Pure White',
    shortLabel: 'White',
    desc: 'Crisp editorial high-key studio backdrop',
    swatch: '#FFFFFF',
    top: '#FFFFFF',
    bottom: '#F3F3F1',
    spot: 'rgba(255, 255, 255, 0.72)',
    vignette: 'rgba(20, 20, 24, 0.032)',
    shadowRgb: '20, 20, 24',
  },
  {
    id: 'warm-linen',
    label: 'Warm Paper',
    shortLabel: 'Warm',
    desc: 'Soft archival cotton cream that flatters crayon, paint & clay',
    swatch: '#EFEAE0',
    top: '#F5F1E8',
    bottom: '#E4DDD0',
    spot: 'rgba(255, 252, 244, 0.48)',
    vignette: 'rgba(54, 42, 28, 0.055)',
    shadowRgb: '38, 30, 20',
  },
  {
    id: 'museum-stone',
    label: 'Studio Stone',
    shortLabel: 'Stone',
    desc: 'Cool gallery limestone cyclorama that makes bright pigments pop',
    swatch: '#E5E4E0',
    top: '#ECEBE8',
    bottom: '#D9D8D3',
    spot: 'rgba(255, 255, 255, 0.42)',
    vignette: 'rgba(26, 28, 32, 0.062)',
    shadowRgb: '22, 24, 28',
  },
];

export const STUDIO_BACKDROP_OPTIONS = [
  {
    id: 'none',
    label: 'Full Bleed',
    shortLabel: 'None',
    desc: 'Full-bleed artwork with no surrounding studio wall margin',
    swatch: null,
  },
  ...STUDIO_BACKDROPS,
];

export const STUDIO_PAPER_FLATNESS = [
  {
    id: 'natural',
    label: 'Natural Paper',
    shortLabel: 'Natural',
    strength: 0.65,
    targetLum: 242,
    desc: 'Gently evens phone shadows & cast while preserving full paper tooth & fiber texture',
  },
  {
    id: 'crisp',
    label: 'Flat Archival',
    shortLabel: 'Crisp Flat',
    strength: 0.86,
    targetLum: 246,
    desc: 'Brighter, flatter copy-stand illumination while keeping subtle paper texture',
  },
  {
    id: 'off',
    label: 'Raw Lighting',
    shortLabel: 'Raw Light',
    strength: 0,
    targetLum: 244,
    desc: 'Leaves original camera shadows and lighting unevenness untouched',
  },
];

export function getStudioBackdropConfig(id) {
  return STUDIO_BACKDROPS.find((b) => b.id === id) || STUDIO_BACKDROPS[0];
}

export function getPaperFlatnessConfig(id) {
  return STUDIO_PAPER_FLATNESS.find((f) => f.id === id) || STUDIO_PAPER_FLATNESS[0];
}

const PRESET_DEFAULTS = {
  museum: { brightness: 1.03, contrast: 1.055, saturate: 1.05, sepia: 0 },
  daylight: { brightness: 1.07, contrast: 1.07, saturate: 1.07, sepia: 0 },
  archival: { brightness: 1.09, contrast: 1.13, saturate: 1.08, sepia: 0 },
  warm: { brightness: 1.035, contrast: 1.06, saturate: 1.06, sepia: 0.06 },
  original: { brightness: 1, contrast: 1, saturate: 1, sepia: 0 },
};

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function normalizeCropRect(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rx = Number(raw.x);
  const ry = Number(raw.y);
  const rw = Number(raw.w);
  const rh = Number(raw.h);
  if (![rx, ry, rw, rh].every(Number.isFinite)) return null;
  const minSize = 0.08;
  const x = clamp(rx, 0, 1 - minSize);
  const y = clamp(ry, 0, 1 - minSize);
  const w = clamp(rw, minSize, 1 - x);
  const h = clamp(rh, minSize, 1 - y);
  if (x <= 0.002 && y <= 0.002 && w >= 0.996 && h >= 0.996) return null;
  return {
    x: +x.toFixed(4),
    y: +y.toFixed(4),
    w: +w.toFixed(4),
    h: +h.toFixed(4),
  };
}

export function cropRectsEqual(a, b) {
  const na = normalizeCropRect(a);
  const nb = normalizeCropRect(b);
  if (!na && !nb) return true;
  if (!na || !nb) return false;
  return (
    Math.abs(na.x - nb.x) < 0.0005 &&
    Math.abs(na.y - nb.y) < 0.0005 &&
    Math.abs(na.w - nb.w) < 0.0005 &&
    Math.abs(na.h - nb.h) < 0.0005
  );
}

export function normalizeStudioSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const preset = Object.prototype.hasOwnProperty.call(PRESET_DEFAULTS, s.preset) ? s.preset : 'museum';
  const exposure = Number.isFinite(Number(s.exposure)) ? clamp(Math.round(Number(s.exposure)), -20, 25) : 0;
  const contrast = Number.isFinite(Number(s.contrast)) ? clamp(Math.round(Number(s.contrast)), -15, 30) : 0;
  const warmth = Number.isFinite(Number(s.warmth)) ? clamp(Math.round(Number(s.warmth)), -15, 20) : 0;
  const rawRot = Number(s.rotate90) || 0;
  const rotate90 = ((Math.round(rawRot / 90) * 90) % 360 + 360) % 360;
  const tilt = Number.isFinite(Number(s.tilt)) ? clamp(Math.round(Number(s.tilt) * 2) / 2, -8, 8) : 0;
  const trim = Number.isFinite(Number(s.trim)) ? clamp(Math.round(Number(s.trim)), 0, 20) : 0;
  const perspectiveV = Number.isFinite(Number(s.perspectiveV)) ? clamp(Math.round(Number(s.perspectiveV)), -25, 25) : 0;
  const perspectiveH = Number.isFinite(Number(s.perspectiveH)) ? clamp(Math.round(Number(s.perspectiveH)), -25, 25) : 0;
  const autoPolished = Boolean(s.autoPolished);
  const backdrop = STUDIO_BACKDROPS.some((b) => b.id === s.backdrop) ? s.backdrop : 'none';
  const paperFlatness = STUDIO_PAPER_FLATNESS.some((f) => f.id === s.paperFlatness) ? s.paperFlatness : 'natural';
  const crop = normalizeCropRect(s.crop);
  const bakedUnified = Boolean(s.bakedUnified);
  return {
    preset,
    exposure,
    contrast,
    warmth,
    rotate90,
    tilt,
    trim,
    perspectiveV,
    perspectiveH,
    autoPolished,
    backdrop,
    paperFlatness,
    crop,
    bakedUnified,
  };
}

export function studioSettingsEqual(a, b) {
  const na = normalizeStudioSettings(a);
  const nb = normalizeStudioSettings(b);
  return (
    na.preset === nb.preset &&
    na.exposure === nb.exposure &&
    na.contrast === nb.contrast &&
    na.warmth === nb.warmth &&
    na.rotate90 === nb.rotate90 &&
    na.tilt === nb.tilt &&
    na.trim === nb.trim &&
    na.perspectiveV === nb.perspectiveV &&
    na.perspectiveH === nb.perspectiveH &&
    na.autoPolished === nb.autoPolished &&
    na.backdrop === nb.backdrop &&
    na.paperFlatness === nb.paperFlatness &&
    cropRectsEqual(na.crop, nb.crop)
  );
}

export function hasCustomStudioSettings(raw) {
  if (!raw || typeof raw !== 'object') return false;
  const n = normalizeStudioSettings(raw);
  return (
    n.preset !== 'museum' ||
    n.exposure !== 0 ||
    n.contrast !== 0 ||
    n.warmth !== 0 ||
    n.rotate90 !== 0 ||
    n.tilt !== 0 ||
    n.trim !== 0 ||
    n.perspectiveV !== 0 ||
    n.perspectiveH !== 0 ||
    n.autoPolished ||
    n.backdrop !== 'none' ||
    n.paperFlatness !== 'natural' ||
    Boolean(n.crop)
  );
}

/**
 * Computes inline CSS style string (`filter` + optional straighten/trim `transform`)
 * for an artwork image element. Artworks saved through the unified studio renderer
 * (`bakedUnified: true`) already have every adjustment baked cleanly into their pixels,
 * so no duplicate CSS filter or transform is applied on top.
 */
export function getStudioImageStyle(rawStudio, { aspectRatio = null } = {}) {
  if (rawStudio && typeof rawStudio === 'object' && rawStudio.bakedUnified) {
    return { filter: 'none', transform: '', cssText: '', hasTransform: false };
  }
  const s = normalizeStudioSettings(rawStudio);
  const base = PRESET_DEFAULTS[s.preset] || PRESET_DEFAULTS.museum;

  const brightness = +(base.brightness * (1 + s.exposure / 100)).toFixed(3);
  const contrast = +(base.contrast * (1 + s.contrast / 100)).toFixed(3);
  const saturate = +(base.saturate * (1 + (s.warmth > 0 ? s.warmth * 0.004 : 0))).toFixed(3);
  const sepia = +(base.sepia + (s.warmth > 0 ? s.warmth * 0.005 : 0)).toFixed(3);
  const hueRotate = s.warmth < 0 ? +(s.warmth * 0.45).toFixed(1) : 0;

  const filters = [];
  if (Math.abs(brightness - 1) > 0.004) filters.push(`brightness(${brightness})`);
  if (Math.abs(contrast - 1) > 0.004) filters.push(`contrast(${contrast})`);
  if (Math.abs(saturate - 1) > 0.004) filters.push(`saturate(${saturate})`);
  if (sepia > 0.004) filters.push(`sepia(${sepia})`);
  if (Math.abs(hueRotate) > 0.2) filters.push(`hue-rotate(${hueRotate}deg)`);

  const filterCss = filters.length ? filters.join(' ') : 'none';

  // Straighten tilt + tight edge trim crop (auto-scales strictly within the crop/frame aspect ratio)
  let transformCss = '';
  if (s.tilt !== 0 || s.trim > 0) {
    const rad = (Math.abs(s.tilt) * Math.PI) / 180;
    const ar = Number.isFinite(aspectRatio) && aspectRatio > 0 ? Math.max(aspectRatio, 1 / aspectRatio) : 1.5;
    const tiltScale = s.tilt !== 0 ? Math.cos(rad) + Math.sin(rad) * Math.max(1.48, ar) : 1;
    const trimScale = 1 / (1 - s.trim / 100);
    const totalScale = +(tiltScale * trimScale).toFixed(4);
    transformCss = `scale(${totalScale})${s.tilt !== 0 ? ` rotate(${s.tilt}deg)` : ''}`;
  }

  return {
    filter: filterCss,
    transform: transformCss,
    cssText: `${filterCss !== 'none' ? `filter:${filterCss};` : ''}${transformCss ? `--studio-transform:${transformCss};` : ''}`,
    hasTransform: Boolean(transformCss),
  };
}

/**
 * Loads an image from File, Blob, data URL, or CORS URL into an HTMLImageElement.
 */
function loadImageElement(source) {
  const decodeBlob = (blob) =>
    new Promise((resolve, reject) => {
      const objUrl = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        reject(new Error('Could not decode image for studio processing.'));
      };
      img.src = objUrl;
    });

  if (source instanceof Blob) return decodeBlob(source);

  return new Promise((resolve, reject) => {
    const img = new Image();
    let isCrossOriginHttp = false;
    let srcUrl = null;

    if (source instanceof HTMLImageElement) {
      if (source.complete && source.naturalWidth > 0) return resolve(source);
      srcUrl = source.src;
    } else if (typeof source === 'string') {
      srcUrl = source;
    } else {
      return reject(new Error('Unsupported image source.'));
    }

    if (srcUrl && !srcUrl.startsWith('data:') && !srcUrl.startsWith('blob:')) {
      try {
        const u = new URL(srcUrl, typeof window !== 'undefined' ? window.location.href : 'https://localhost/');
        if (typeof window !== 'undefined' && u.origin !== window.location.origin) {
          isCrossOriginHttp = u.protocol === 'http:' || u.protocol === 'https:';
          img.crossOrigin = 'anonymous';
        }
      } catch {
        img.crossOrigin = 'anonymous';
      }
    }

    img.onload = () => resolve(img);
    img.onerror = async () => {
      // Safari/Chrome can poison disk cache when an <img> was previously fetched without crossorigin="anonymous"
      if (isCrossOriginHttp && typeof fetch === 'function') {
        try {
          const res = await fetch(srcUrl, { mode: 'cors', cache: 'no-store' });
          if (res.ok) {
            const blob = await res.blob();
            return resolve(await decodeBlob(blob));
          }
        } catch {
          // Fall through to decode error
        }
      }
      reject(new Error('Could not decode image for studio processing.'));
    };
    img.src = srcUrl;
  });
}

function parseHexRgb(hex) {
  const clean = String(hex || '#F3F1EC').replace('#', '').trim();
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  if (!Number.isFinite(n)) return [243, 241, 236];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function softKneeHighlight(v, knee = 232, ceiling = 252) {
  if (v <= knee) return v < 0 ? 0 : v;
  const span = ceiling - knee;
  return knee + span * Math.tanh((v - knee) / (span * 1.15));
}

function rgbLum(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function rgbSat(r, g, b) {
  const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
  const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
  return maxC > 0 ? (maxC - minC) / maxC : 0;
}

function rgbDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function isLightPaperPixel(r, g, b) {
  return rgbLum(r, g, b) >= 148 && rgbSat(r, g, b) <= 0.23;
}

/**
 * Applies fast, artwork-faithful Studio Auto White-Balance & Gallery Levels
 * in-place on a Canvas 2D context (skips transparent alpha pixels cleanly,
 * with a soft highlight knee so fine paper texture never clips to flat #FFFFFF).
 */
function applyAutoStudioLevels(ctx, width, height, { preservePaperTexture = true } = {}) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const totalPixels = width * height;
  const stride = Math.max(1, Math.floor(totalPixels / 32000));

  const histR = new Uint32Array(256);
  const histG = new Uint32Array(256);
  const histB = new Uint32Array(256);
  let sampleCount = 0;

  for (let p = 0; p < totalPixels; p += stride) {
    const idx = p * 4;
    if (data[idx + 3] < 200) continue;
    histR[data[idx]] += 1;
    histG[data[idx + 1]] += 1;
    histB[data[idx + 2]] += 1;
    sampleCount += 1;
  }

  if (sampleCount < 64) return;

  const percentile = (hist, frac) => {
    const target = sampleCount * frac;
    let acc = 0;
    for (let i = 0; i < 256; i += 1) {
      acc += hist[i];
      if (acc >= target) return i;
    }
    return 255;
  };

  const hiR = Math.max(120, percentile(histR, 0.985));
  const hiG = Math.max(120, percentile(histG, 0.985));
  const hiB = Math.max(120, percentile(histB, 0.985));

  const loR = Math.min(72, percentile(histR, 0.015));
  const loG = Math.min(72, percentile(histG, 0.015));
  const loB = Math.min(72, percentile(histB, 0.015));

  const hiAvg = (hiR + hiG + hiB) / 3;
  const hiCeiling = preservePaperTexture ? 245 : 249;
  const targetHi = clamp(Math.max(hiAvg, preservePaperTexture ? 240 : 244), 232, hiCeiling);
  const wbGainR = clamp(1 + (hiAvg / hiR - 1) * 0.65, 0.86, 1.14);
  const wbGainG = clamp(1 + (hiAvg / hiG - 1) * 0.65, 0.86, 1.14);
  const wbGainB = clamp(1 + (hiAvg / hiB - 1) * 0.65, 0.86, 1.14);

  const blackFloor = Math.min(loR, loG, loB) * 0.55;
  const buildChannelLut = (wbGain) => {
    const lut = new Uint8ClampedArray(256);
    const span = Math.max(48, hiAvg - blackFloor);
    for (let v = 0; v < 256; v += 1) {
      let n = ((v - blackFloor) / span) * (targetHi / 255) * wbGain;
      n = clamp(n, 0, 1.06);
      const nClamped = clamp(n, 0, 1);
      const sCurve =
        nClamped < 0.5 ? 0.5 * Math.pow(2 * nClamped, 1.07) : 1 - 0.5 * Math.pow(2 * (1 - nClamped), 1.07);
      const rawOut = (n * 0.58 + sCurve * 0.42) * 255;
      lut[v] = Math.round(preservePaperTexture ? softKneeHighlight(rawOut, 232, 252) : clamp(rawOut, 0, 255));
    }
    return lut;
  };

  const lutR = buildChannelLut(wbGainR);
  const lutG = buildChannelLut(wbGainG);
  const lutB = buildChannelLut(wbGainB);

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    let r = lutR[data[i]];
    let g = lutG[data[i + 1]];
    let b = lutB[data[i + 2]];

    const max = r > g ? (r > b ? r : b) : g > b ? g : b;
    const min = r < g ? (r < b ? r : b) : g < b ? g : b;
    if (max > 12) {
      const sat = (max - min) / max;
      const boost = 0.08 * (1 - sat * 0.75);
      const avg = (r + g + b) / 3;
      r = r + (r - avg) * boost;
      g = g + (g - avg) * boost;
      b = b + (b - avg) * boost;
    }

    data[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Low-frequency flat-field illumination evening for drawings & paintings on paper.
 * Smoothly corrects uneven camera shadows, corner vignettes, and yellow/blue casts
 * while leaving 100% of fine high-frequency paper grain, fiber tooth, and strokes intact.
 * Automatically skips dark/full-bleed paintings and 3D objects lacking a light paper ground.
 */
export function flattenPaperIlluminationData(
  data,
  width,
  height,
  { backdropHex = '#F3F1EC', flatness = 'natural', strength: explicitStrength, targetLum: explicitTargetLum } = {}
) {
  const flatCfg = getPaperFlatnessConfig(flatness);
  const strength = explicitStrength != null ? clamp(Number(explicitStrength), 0, 1) : flatCfg.strength;
  const targetLum = explicitTargetLum != null ? clamp(Number(explicitTargetLum), 228, 250) : flatCfg.targetLum;
  if (strength <= 0.01 || width < 16 || height < 16) {
    return { applied: false, reason: 'disabled' };
  }

  const aspect = width / height;
  const cols = clamp(Math.round(Math.sqrt(aspect * 256)), 10, 20);
  const rows = clamp(Math.round(cols / aspect), 10, 20);
  const cellCount = cols * rows;

  const gridR = new Float32Array(cellCount);
  const gridG = new Float32Array(cellCount);
  const gridB = new Float32Array(cellCount);
  const isAnchor = new Uint8Array(cellCount);

  const anchorSamples = [];
  let opaqueCells = 0;

  for (let gy = 0; gy < rows; gy += 1) {
    const y0 = Math.floor((gy * height) / rows);
    const y1 = Math.max(y0 + 1, Math.floor(((gy + 1) * height) / rows));
    for (let gx = 0; gx < cols; gx += 1) {
      const x0 = Math.floor((gx * width) / cols);
      const x1 = Math.max(x0 + 1, Math.floor(((gx + 1) * width) / cols));
      const cellPixels = (x1 - x0) * (y1 - y0);
      const step = Math.max(1, Math.floor(Math.sqrt(cellPixels / 140)));

      const samples = [];
      for (let y = y0; y < y1; y += step) {
        const rowOff = y * width * 4;
        for (let x = x0; x < x1; x += step) {
          const idx = rowOff + x * 4;
          if (data[idx + 3] < 200) continue;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          samples.push({ r, g, b, lum: rgbLum(r, g, b) });
        }
      }

      if (samples.length < 8) continue;
      opaqueCells += 1;
      samples.sort((a, b) => b.lum - a.lum);
      const topN = Math.max(4, Math.ceil(samples.length * 0.2));
      const mid = Math.min(samples.length - 1, Math.floor(topN * 0.5));
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      const startI = Math.max(0, mid - Math.floor(topN * 0.35));
      const endI = Math.min(samples.length, startI + Math.max(3, Math.floor(topN * 0.7)));
      for (let i = startI; i < endI; i += 1) {
        sumR += samples[i].r;
        sumG += samples[i].g;
        sumB += samples[i].b;
      }
      const cnt = Math.max(1, endI - startI);
      const mr = sumR / cnt;
      const mg = sumG / cnt;
      const mb = sumB / cnt;
      const mlum = rgbLum(mr, mg, mb);
      const msat = rgbSat(mr, mg, mb);

      if (mlum >= 142 && msat <= 0.24) {
        const ci = gy * cols + gx;
        gridR[ci] = mr;
        gridG[ci] = mg;
        gridB[ci] = mb;
        isAnchor[ci] = 1;
        anchorSamples.push({ r: mr, g: mg, b: mb, lum: mlum });
      }
    }
  }

  const paperCellRatio = anchorSamples.length / Math.max(1, opaqueCells);
  if (anchorSamples.length < 4 || paperCellRatio < 0.2) {
    return { applied: false, reason: 'no-light-paper-ground', paperCellRatio };
  }

  anchorSamples.sort((a, b) => a.lum - b.lum);
  const p10 = anchorSamples[Math.floor(anchorSamples.length * 0.1)].lum;
  const p75Sample = anchorSamples[Math.min(anchorSamples.length - 1, Math.floor(anchorSamples.length * 0.75))];
  const p90 = anchorSamples[Math.min(anchorSamples.length - 1, Math.floor(anchorSamples.length * 0.9))].lum;

  // Initialize non-paper cells (painted areas/strokes) to global page paper reference
  for (let i = 0; i < cellCount; i += 1) {
    if (!isAnchor[i]) {
      gridR[i] = p75Sample.r;
      gridG[i] = p75Sample.g;
      gridB[i] = p75Sample.b;
    }
  }

  // Jacobi diffusion fills lighting smoothly across solid marker/paint regions
  const tmpR = new Float32Array(cellCount);
  const tmpG = new Float32Array(cellCount);
  const tmpB = new Float32Array(cellCount);

  for (let iter = 0; iter < 18; iter += 1) {
    for (let gy = 0; gy < rows; gy += 1) {
      for (let gx = 0; gx < cols; gx += 1) {
        const ci = gy * cols + gx;
        if (isAnchor[ci]) {
          tmpR[ci] = gridR[ci];
          tmpG[ci] = gridG[ci];
          tmpB[ci] = gridB[ci];
          continue;
        }
        let sr = 0;
        let sg = 0;
        let sb = 0;
        let w = 0;
        if (gx > 0) { sr += gridR[ci - 1]; sg += gridG[ci - 1]; sb += gridB[ci - 1]; w += 1; }
        if (gx + 1 < cols) { sr += gridR[ci + 1]; sg += gridG[ci + 1]; sb += gridB[ci + 1]; w += 1; }
        if (gy > 0) { sr += gridR[ci - cols]; sg += gridG[ci - cols]; sb += gridB[ci - cols]; w += 1; }
        if (gy + 1 < rows) { sr += gridR[ci + cols]; sg += gridG[ci + cols]; sb += gridB[ci + cols]; w += 1; }
        tmpR[ci] = sr / w;
        tmpG[ci] = sg / w;
        tmpB[ci] = sb / w;
      }
    }
    gridR.set(tmpR);
    gridG.set(tmpG);
    gridB.set(tmpB);
  }

  // Two gentle global smoothing passes eliminate any coarse grid seams
  for (let pass = 0; pass < 2; pass += 1) {
    for (let gy = 0; gy < rows; gy += 1) {
      for (let gx = 0; gx < cols; gx += 1) {
        const ci = gy * cols + gx;
        let sr = gridR[ci] * 2;
        let sg = gridG[ci] * 2;
        let sb = gridB[ci] * 2;
        let w = 2;
        if (gx > 0) { sr += gridR[ci - 1]; sg += gridG[ci - 1]; sb += gridB[ci - 1]; w += 1; }
        if (gx + 1 < cols) { sr += gridR[ci + 1]; sg += gridG[ci + 1]; sb += gridB[ci + 1]; w += 1; }
        if (gy > 0) { sr += gridR[ci - cols]; sg += gridG[ci - cols]; sb += gridB[ci - cols]; w += 1; }
        if (gy + 1 < rows) { sr += gridR[ci + cols]; sg += gridG[ci + cols]; sb += gridB[ci + cols]; w += 1; }
        tmpR[ci] = sr / w;
        tmpG[ci] = sg / w;
        tmpB[ci] = sb / w;
      }
    }
    gridR.set(tmpR);
    gridG.set(tmpG);
    gridB.set(tmpB);
  }

  // Target archival paper tone: keeps authentic paper whiteness softly harmonized (18%) toward backdrop warmth
  const [bdR, bdG, bdB] = parseHexRgb(backdropHex);
  const bdLum = Math.max(120, rgbLum(bdR, bdG, bdB));
  const bdNormR = bdR * (targetLum / bdLum);
  const bdNormG = bdG * (targetLum / bdLum);
  const bdNormB = bdB * (targetLum / bdLum);

  const refLum = Math.max(120, p75Sample.lum);
  const natR = p75Sample.r * (targetLum / refLum);
  const natG = p75Sample.g * (targetLum / refLum);
  const natB = p75Sample.b * (targetLum / refLum);

  // Neutralize heavy yellow/blue cast gently (65% neutral, 17% native tint, 18% studio backdrop harmony)
  const targetR = clamp(targetLum * 0.65 + natR * 0.17 + bdNormR * 0.18, 224, 249);
  const targetG = clamp(targetLum * 0.65 + natG * 0.17 + bdNormG * 0.18, 224, 249);
  const targetB = clamp(targetLum * 0.65 + natB * 0.17 + bdNormB * 0.18, 224, 249);

  // Direct bilinear upsampling & texture-preserving flat-field division
  for (let y = 0; y < height; y += 1) {
    const v = clamp(((y + 0.5) / height) * rows - 0.5, 0, rows - 1);
    const y0 = Math.floor(v);
    const y1 = Math.min(rows - 1, y0 + 1);
    const fy = v - y0;
    const rowOff = y * width * 4;
    const gRow0 = y0 * cols;
    const gRow1 = y1 * cols;

    for (let x = 0; x < width; x += 1) {
      const idx = rowOff + x * 4;
      if (data[idx + 3] === 0) continue;

      const u = clamp(((x + 0.5) / width) * cols - 0.5, 0, cols - 1);
      const x0 = Math.floor(u);
      const x1 = Math.min(cols - 1, x0 + 1);
      const fx = u - x0;

      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;

      const i00 = gRow0 + x0;
      const i10 = gRow0 + x1;
      const i01 = gRow1 + x0;
      const i11 = gRow1 + x1;

      const lr = gridR[i00] * w00 + gridR[i10] * w10 + gridR[i01] * w01 + gridR[i11] * w11;
      const lg = gridG[i00] * w00 + gridG[i10] * w10 + gridG[i01] * w01 + gridG[i11] * w11;
      const lb = gridB[i00] * w00 + gridB[i10] * w10 + gridB[i01] * w01 + gridB[i11] * w11;

      const gainR = 1 + (clamp(targetR / Math.max(96, lr), 0.84, 1.38) - 1) * strength;
      const gainG = 1 + (clamp(targetG / Math.max(96, lg), 0.84, 1.38) - 1) * strength;
      const gainB = 1 + (clamp(targetB / Math.max(96, lb), 0.84, 1.38) - 1) * strength;

      let r = data[idx] * gainR;
      let g = data[idx + 1] * gainG;
      let b = data[idx + 2] * gainB;

      // Subtle pigment vibrance on inks/crayons while keeping paper fibers natural & unclipped
      const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
      const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
      if (maxC > 14 && maxC < 240) {
        const sat = (maxC - minC) / maxC;
        if (sat > 0.14) {
          const boost = 0.065 * (1 - sat * 0.6);
          const avg = (r + g + b) / 3;
          r += (r - avg) * boost;
          g += (g - avg) * boost;
          b += (b - avg) * boost;
        }
      }

      data[idx] = Math.round(softKneeHighlight(r, 230, 252));
      data[idx + 1] = Math.round(softKneeHighlight(g, 230, 252));
      data[idx + 2] = Math.round(softKneeHighlight(b, 230, 252));
    }
  }

  return {
    applied: true,
    paperCellRatio,
    spreadBefore: Math.round(p90 - p10),
    paperLumBefore: Math.round(p75Sample.lum),
  };
}


function renderCanvasToBlobs(sourceCanvas, fullMaxEdge = 2000, thumbMaxEdge = 640) {
  const makeCopy = (maxEdge, quality) => {
    const sw = sourceCanvas.width;
    const sh = sourceCanvas.height;
    const scale = Math.min(1, maxEdge / Math.max(sw, sh));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(sw * scale));
    c.height = Math.max(1, Math.round(sh * scale));
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(sourceCanvas, 0, 0, c.width, c.height);
    return new Promise((resolve) => {
      c.toBlob(
        (blob) => resolve({ blob, dataUrl: c.toDataURL('image/jpeg', quality), width: c.width, height: c.height }),
        'image/jpeg',
        quality
      );
    });
  };
  return Promise.all([makeCopy(fullMaxEdge, 0.91), makeCopy(thumbMaxEdge, 0.85)]);
}

/**
 * Applies true 2D projective keystone / perspective correction (`perspectiveV` vertical
 * top/bottom tilt, `perspectiveH` horizontal left/right tilt, each in [-25..+25]) via
 * Paul Heckbert's closed-form square-to-quad homography with bilinear interpolation.
 * All four source quad corners remain strictly inside the cropped canvas bounds so
 * zero blank corner wedges ever appear and straight lines stay razor-straight.
 */
export function applyPerspectiveWarpData(srcData, dstData, width, height, perspectiveV = 0, perspectiveH = 0) {
  const pv = clamp(Number(perspectiveV) || 0, -25, 25);
  const ph = clamp(Number(perspectiveH) || 0, -25, 25);
  if ((pv === 0 && ph === 0) || width < 2 || height < 2) return false;

  const tv = (pv / 25) * 0.24;
  const th = (ph / 25) * 0.24;
  const maxX = width - 1;
  const maxY = height - 1;

  // Convex source quad strictly inside [0, maxX] x [0, maxY]
  const x0 = Math.max(0, tv) * maxX;
  const y0 = Math.max(0, th) * maxY;
  const x1 = (1 - Math.max(0, tv)) * maxX;
  const y1 = Math.max(0, -th) * maxY;
  const x2 = (1 - Math.max(0, -tv)) * maxX;
  const y2 = (1 - Math.max(0, -th)) * maxY;
  const x3 = Math.max(0, -tv) * maxX;
  const y3 = (1 - Math.max(0, th)) * maxY;

  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const sx = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(det) < 1e-8) return false;

  const g = (sx * dy2 - dx2 * sy) / det;
  const h = (dx1 * sy - sx * dy1) / det;
  const a = x1 - x0 + g * x1;
  const b = x3 - x0 + h * x3;
  const c = x0;
  const d = y1 - y0 + g * y1;
  const e = y3 - y0 + h * y3;
  const f = y0;

  const invW = 1 / maxX;
  const invH = 1 / maxY;
  const rowStride = width * 4;

  for (let y = 0; y < height; y += 1) {
    const v = y * invH;
    const numX0 = b * v + c;
    const numY0 = e * v + f;
    const den0 = h * v + 1;
    let dstIdx = y * rowStride;

    for (let x = 0; x < width; x += 1) {
      const u = x * invW;
      const invDen = 1 / (g * u + den0);
      let px = (a * u + numX0) * invDen;
      let py = (d * u + numY0) * invDen;
      if (px < 0) px = 0;
      else if (px > maxX) px = maxX;
      if (py < 0) py = 0;
      else if (py > maxY) py = maxY;

      const xFloor = px | 0;
      const yFloor = py | 0;
      const xCeil = xFloor < maxX ? xFloor + 1 : maxX;
      const yCeil = yFloor < maxY ? yFloor + 1 : maxY;
      const fx = px - xFloor;
      const fy = py - yFloor;
      const ifx = 1 - fx;
      const ify = 1 - fy;

      const w00 = ifx * ify;
      const w10 = fx * ify;
      const w01 = ifx * fy;
      const w11 = fx * fy;

      const r0 = yFloor * rowStride;
      const r1 = yCeil * rowStride;
      const i00 = r0 + (xFloor << 2);
      const i10 = r0 + (xCeil << 2);
      const i01 = r1 + (xFloor << 2);
      const i11 = r1 + (xCeil << 2);

      dstData[dstIdx] = Math.round(
        srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11
      );
      dstData[dstIdx + 1] = Math.round(
        srcData[i00 + 1] * w00 + srcData[i10 + 1] * w10 + srcData[i01 + 1] * w01 + srcData[i11 + 1] * w11
      );
      dstData[dstIdx + 2] = Math.round(
        srcData[i00 + 2] * w00 + srcData[i10 + 2] * w10 + srcData[i01 + 2] * w01 + srcData[i11 + 2] * w11
      );
      dstData[dstIdx + 3] = Math.round(
        srcData[i00 + 3] * w00 + srcData[i10 + 3] * w10 + srcData[i01 + 3] * w01 + srcData[i11 + 3] * w11
      );
      dstIdx += 4;
    }
  }
  return true;
}

function applyPerspectiveWarpCanvas(canvas, perspectiveV = 0, perspectiveH = 0) {
  const pv = clamp(Number(perspectiveV) || 0, -25, 25);
  const ph = clamp(Number(perspectiveH) || 0, -25, 25);
  if (pv === 0 && ph === 0) return canvas;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const w = canvas.width;
  const h = canvas.height;
  const srcImg = ctx.getImageData(0, 0, w, h);
  const dstImg = ctx.createImageData(w, h);
  if (applyPerspectiveWarpData(srcImg.data, dstImg.data, w, h, pv, ph)) {
    ctx.putImageData(dstImg, 0, 0);
  }
  return canvas;
}

/**
 * Crops an image strictly to `crop` first (in normalized [0..1] original photo coordinates),
 * then applies optional 90° rotation, Straighten (`tilt`), Edge Trim (`trim`), and
 * Perspective keystone skew (`perspectiveV`, `perspectiveH`) strictly WITHIN that cropped region.
 */
function renderCroppedTransformedCanvas(
  img,
  {
    crop = null,
    rotate90 = 0,
    tilt = 0,
    trim = 0,
    perspectiveV = 0,
    perspectiveH = 0,
    maxEdge = 2000,
    targetW = null,
    targetH = null,
    fillWhite = false,
  } = {}
) {
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  if (!nw || !nh) throw new Error('Image has zero dimensions.');

  const c = normalizeCropRect(crop);
  const sx = c ? Math.round(c.x * nw) : 0;
  const sy = c ? Math.round(c.y * nh) : 0;
  const sw = c ? Math.max(1, Math.min(nw - sx, Math.round(c.w * nw))) : nw;
  const sh = c ? Math.max(1, Math.min(nh - sy, Math.round(c.h * nh))) : nh;

  // Step 1: Isolate the exact cropped rectangle first so rotate/straighten/trim/perspective stay 100% within the crop
  let srcEl = img;
  let srcW = nw;
  let srcH = nh;
  if (c) {
    const capEdge = Math.max(maxEdge ? Math.round(maxEdge * 1.45) : 2600, 2400);
    const cScale = Math.min(1, capEdge / Math.max(sw, sh));
    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = Math.max(1, Math.round(sw * cScale));
    cropCanvas.height = Math.max(1, Math.round(sh * cScale));
    const cctx = cropCanvas.getContext('2d', { willReadFrequently: true });
    cctx.imageSmoothingEnabled = true;
    cctx.imageSmoothingQuality = 'high';
    cctx.drawImage(img, sx, sy, sw, sh, 0, 0, cropCanvas.width, cropCanvas.height);
    srcEl = cropCanvas;
    srcW = cropCanvas.width;
    srcH = cropCanvas.height;
  }

  // Step 2: Apply 90° rotate, Straighten (tilt), and Edge Trim (trim) strictly inside the cropped bounds
  const rotSteps = ((Math.round(rotate90 / 90) % 4) + 4) % 4;
  const swapped = rotSteps % 2 === 1;
  const baseW = swapped ? srcH : srcW;
  const baseH = swapped ? srcW : srcH;

  let outW;
  let outH;
  if (targetW && targetH) {
    outW = Math.max(1, Math.round(targetW));
    outH = Math.max(1, Math.round(targetH));
  } else {
    const scale = maxEdge ? Math.min(1, maxEdge / Math.max(baseW, baseH)) : 1;
    outW = Math.max(1, Math.round(baseW * scale));
    outH = Math.max(1, Math.round(baseH * scale));
  }

  const tiltDeg = clamp(Number(tilt) || 0, -12, 12);
  const trimPct = clamp(Number(trim) || 0, 0, 25);
  const totalRad = (rotSteps * Math.PI) / 2 + (tiltDeg * Math.PI) / 180;
  const tiltRadAbs = (Math.abs(tiltDeg) * Math.PI) / 180;
  const aspectRatio = Math.max(outW / outH, outH / outW);
  const tiltScale = tiltDeg !== 0 ? Math.cos(tiltRadAbs) + Math.sin(tiltRadAbs) * aspectRatio : 1;
  const trimScale = trimPct > 0 ? 1 / (1 - trimPct / 100) : 1;
  const sxScale = (swapped ? outH / srcW : outW / srcW) * tiltScale * trimScale;
  const syScale = (swapped ? outW / srcH : outH / srcH) * tiltScale * trimScale;

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  if (fillWhite) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, outW, outH);
  }
  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate(totalRad);
  ctx.scale(sxScale, syScale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(srcEl, -srcW / 2, -srcH / 2, srcW, srcH);
  ctx.restore();

  // Step 3: Apply projective keystone skew along visual screen axes (strictly inside cropped bounds)
  if (perspectiveV || perspectiveH) {
    applyPerspectiveWarpCanvas(out, perspectiveV, perspectiveH);
  }
  return out;
}

/**
 * Generates a fast, crisp data URL preview of the cropped original photo so live
 * Straighten & Edge Trim sliders operate strictly within the user's crop in real time.
 */
export async function renderCroppedImagePreview(source, crop, maxEdge = 1400) {
  const img = await loadImageElement(source);
  const canvas = renderCroppedTransformedCanvas(img, { crop, maxEdge, fillWhite: true });
  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.9),
    width: canvas.width,
    height: canvas.height,
    naturalWidth: img.naturalWidth,
    naturalHeight: img.naturalHeight,
  };
}

let cachedPaperGrainCanvas = null;
function getArchivalPaperGrainTile() {
  if (cachedPaperGrainCanvas) return cachedPaperGrainCanvas;
  const size = 128;
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const tctx = tile.getContext('2d');
  const img = tctx.createImageData(size, size);
  const d = img.data;
  let seed = 133791;
  const nextRand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < d.length; i += 4) {
    // Triangular noise gives silky organic cotton-rag micro-grain instead of digital harshness
    const n = (nextRand() + nextRand() - 1) * 0.5;
    const isLight = n >= 0;
    const v = isLight ? 255 : 42;
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = isLight ? 252 : 36;
    d[i + 3] = Math.round(Math.abs(n) * 14);
  }
  tctx.putImageData(img, 0, 0);
  cachedPaperGrainCanvas = tile;
  return tile;
}

/**
 * Paints a museum seamless cyclorama studio backdrop (vertical sweep + soft overhead key spotlight
 * + gentle perimeter falloff + tactile archival rag-paper grain) so every artwork shares the exact
 * same warm gallery environment.
 */
function paintStudioCyclorama(ctx, width, height, backdropId) {
  const cfg = getStudioBackdropConfig(backdropId);
  const maxDim = Math.max(width, height);

  // 1. Seamless cyclorama vertical sweep
  const sweep = ctx.createLinearGradient(0, 0, 0, height);
  sweep.addColorStop(0, cfg.top);
  sweep.addColorStop(0.68, cfg.swatch);
  sweep.addColorStop(1, cfg.bottom);
  ctx.fillStyle = sweep;
  ctx.fillRect(0, 0, width, height);

  // 2. Soft overhead gallery key spotlight
  const spot = ctx.createRadialGradient(
    width * 0.5,
    height * 0.28,
    maxDim * 0.04,
    width * 0.5,
    height * 0.34,
    maxDim * 0.72
  );
  spot.addColorStop(0, cfg.spot);
  spot.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, width, height);

  // 3. Delicate studio edge vignette for photographic depth
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.48,
    maxDim * 0.36,
    width * 0.5,
    height * 0.5,
    maxDim * 0.86
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, cfg.vignette);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  // 4. Ultra-delicate archival cotton-paper micro-tooth so the backdrop feels tactile rather than flat plastic
  try {
    const grainTile = getArchivalPaperGrainTile();
    const pat = ctx.createPattern(grainTile, 'repeat');
    if (pat) {
      ctx.save();
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  } catch {
    // Non-fatal in headless environments without pattern support
  }

  return cfg;
}

/**
 * Draws a two-layer physically grounded studio drop shadow from a foreground canvas
 * without double-drawing semi-transparent anti-aliased artwork edges.
 */
function drawTwoLayerStudioShadow(ctx, fgCanvas, drawX, drawY, drawW, drawH, shadowRgb, outMaxDim, strength = 1) {
  const offscreenShift = Math.max(outMaxDim * 2, 4096);

  // Pass 1: Soft ambient studio lift shadow
  ctx.save();
  ctx.shadowColor = `rgba(${shadowRgb}, ${(0.16 * strength).toFixed(3)})`;
  ctx.shadowBlur = Math.max(8, Math.round(outMaxDim * 0.036));
  ctx.shadowOffsetX = offscreenShift;
  ctx.shadowOffsetY = Math.max(4, Math.round(outMaxDim * 0.017));
  ctx.drawImage(fgCanvas, drawX - offscreenShift, drawY, drawW, drawH);
  ctx.restore();

  // Pass 2: Tight lower contact shadow to anchor piece in gallery light
  ctx.save();
  ctx.shadowColor = `rgba(${shadowRgb}, ${(0.12 * strength).toFixed(3)})`;
  ctx.shadowBlur = Math.max(3, Math.round(outMaxDim * 0.011));
  ctx.shadowOffsetX = offscreenShift;
  ctx.shadowOffsetY = Math.max(2, Math.round(outMaxDim * 0.005));
  ctx.drawImage(fgCanvas, drawX - offscreenShift, drawY, drawW, drawH);
  ctx.restore();
}

/**
 * Applies preset + exposure + contrast + warmth directly to artwork pixel data (never to the
 * surrounding studio backdrop) using highlight-safe W3C filter math so paper grain never clips.
 */
export function applyVisualGradeData(data, width, height, rawSettings = {}) {
  const s = normalizeStudioSettings(rawSettings);
  const base = PRESET_DEFAULTS[s.preset] || PRESET_DEFAULTS.museum;

  const brightness = base.brightness * (1 + s.exposure / 100);
  const contrast = base.contrast * (1 + s.contrast / 100);
  const saturate = base.saturate * (1 + (s.warmth > 0 ? s.warmth * 0.004 : 0));
  const sepia = clamp(base.sepia + (s.warmth > 0 ? s.warmth * 0.005 : 0), 0, 1);

  const isNoop =
    Math.abs(brightness - 1) <= 0.003 &&
    Math.abs(contrast - 1) <= 0.003 &&
    Math.abs(saturate - 1) <= 0.003 &&
    sepia <= 0.003;
  if (isNoop) return false;

  const n = width * height;
  const doBrightness = Math.abs(brightness - 1) > 0.003;
  const doContrast = Math.abs(contrast - 1) > 0.003;
  const doSaturate = Math.abs(saturate - 1) > 0.003;
  const doSepia = sepia > 0.003;

  for (let i = 0; i < n; i += 1) {
    const idx = i * 4;
    if (data[idx + 3] === 0) continue;
    let r = data[idx];
    let g = data[idx + 1];
    let b = data[idx + 2];

    if (doBrightness) {
      r *= brightness;
      g *= brightness;
      b *= brightness;
      if (brightness > 1) {
        r = softKneeHighlight(r, 234, 254);
        g = softKneeHighlight(g, 234, 254);
        b = softKneeHighlight(b, 234, 254);
      }
    }

    if (doContrast) {
      r = (r - 127.5) * contrast + 127.5;
      g = (g - 127.5) * contrast + 127.5;
      b = (b - 127.5) * contrast + 127.5;
    }

    if (doSaturate) {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = lum + (r - lum) * saturate;
      g = lum + (g - lum) * saturate;
      b = lum + (b - lum) * saturate;
    }

    if (doSepia) {
      const sr = r * 0.393 + g * 0.769 + b * 0.189;
      const sg = r * 0.349 + g * 0.686 + b * 0.168;
      const sb = r * 0.272 + g * 0.534 + b * 0.131;
      r += (sr - r) * sepia;
      g += (sg - g) * sepia;
      b += (sb - b) * sepia;
    }

    data[idx] = r < 0 ? 0 : r > 255 ? 255 : Math.round(r);
    data[idx + 1] = g < 0 ? 0 : g > 255 ? 255 : Math.round(g);
    data[idx + 2] = b < 0 ? 0 : b > 255 ? 255 : Math.round(b);
  }
  return true;
}

/**
 * Single unified, composable studio pipeline rendered strictly from the untouched original photo.
 * Every adjustment composes cleanly together without overriding any other setting:
 *   1. Crop on original photo -> 90° Rotate -> Straighten (`tilt`) & Edge Trim (`trim`) within crop
 *   2. Paper Lighting evening (`paperFlatness`: Natural / Crisp Flat / Raw Light)
 *   3. Optional Auto White-Balance & Gallery Levels (`autoPolished`)
 *   4. Color Preset + Exposure + Contrast (applied strictly to artwork, never shifting the backdrop)
 *   5. Optional Uniform Studio Backdrop cyclorama + soft gallery shadow (`backdrop`: none | gallery | ...)
 */
export async function renderUnifiedStudioArtwork(
  source,
  rawSettings = {},
  {
    previewOnly = false,
    fullMaxEdge = 2000,
    thumbMaxEdge = 640,
    shadow = true,
  } = {}
) {
  const s = normalizeStudioSettings(rawSettings);
  const img = await loadImageElement(source);
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  if (!nw || !nh) throw new Error('Image has zero dimensions.');

  const hasBackdrop = s.backdrop !== 'none';
  const backdropCfg = hasBackdrop ? getStudioBackdropConfig(s.backdrop) : null;
  const targetMaxEdge = previewOnly ? Math.min(fullMaxEdge, 960) : fullMaxEdge;
  const fgMaxEdge = hasBackdrop ? Math.round(targetMaxEdge * 0.84) : targetMaxEdge;

  // 1. Crop -> 90° Rotate -> Straighten, Edge Trim & Perspective strictly inside the cropped region
  const fgCanvas = renderCroppedTransformedCanvas(img, {
    crop: s.crop,
    rotate90: s.rotate90,
    tilt: s.tilt,
    trim: s.trim,
    perspectiveV: s.perspectiveV,
    perspectiveH: s.perspectiveH,
    maxEdge: fgMaxEdge,
    fillWhite: true,
  });
  const fgW = fgCanvas.width;
  const fgH = fgCanvas.height;
  const fctx = fgCanvas.getContext('2d', { willReadFrequently: true });

  // 2. Texture-preserving paper illumination evening (strictly on artwork)
  let lightingFlattened = false;
  if (s.paperFlatness !== 'off') {
    const fImgData = fctx.getImageData(0, 0, fgW, fgH);
    const flatRes = flattenPaperIlluminationData(fImgData.data, fgW, fgH, {
      backdropHex: backdropCfg ? backdropCfg.swatch : '#F3F1EC',
      flatness: s.paperFlatness,
    });
    if (flatRes.applied) {
      fctx.putImageData(fImgData, 0, 0);
      lightingFlattened = true;
    }
  }

  // 3. Optional Auto White-Balance & Gallery Levels (blends cleanly if flat-field already ran)
  if (s.autoPolished) {
    if (lightingFlattened) {
      const before = fctx.getImageData(0, 0, fgW, fgH);
      const beforeCopy = new Uint8ClampedArray(before.data);
      applyAutoStudioLevels(fctx, fgW, fgH, { preservePaperTexture: true });
      const after = fctx.getImageData(0, 0, fgW, fgH);
      const ad = after.data;
      for (let i = 0; i < ad.length; i += 4) {
        ad[i] = Math.round(beforeCopy[i] * 0.55 + ad[i] * 0.45);
        ad[i + 1] = Math.round(beforeCopy[i + 1] * 0.55 + ad[i + 1] * 0.45);
        ad[i + 2] = Math.round(beforeCopy[i + 2] * 0.55 + ad[i + 2] * 0.45);
      }
      fctx.putImageData(after, 0, 0);
    } else {
      applyAutoStudioLevels(fctx, fgW, fgH, { preservePaperTexture: true });
    }
  }

  // 4. Visual Preset + Exposure + Contrast (strictly on artwork pixels so studio backdrop stays 100% uniform)
  const gradeImg = fctx.getImageData(0, 0, fgW, fgH);
  if (applyVisualGradeData(gradeImg.data, fgW, fgH, s)) {
    fctx.putImageData(gradeImg, 0, 0);
  }

  // 5. Optional Uniform Studio Backdrop Cyclorama + soft grounded gallery shadow
  let out = fgCanvas;
  if (hasBackdrop && backdropCfg) {
    const fgMax = Math.max(fgW, fgH);
    const padX = Math.round(fgMax * 0.1);
    const padTop = Math.round(fgMax * 0.095);
    const padBot = Math.round(fgMax * 0.112);

    let outW = fgW + padX * 2;
    let outH = fgH + padTop + padBot;
    const outScale = Math.min(1, targetMaxEdge / Math.max(outW, outH));
    outW = Math.max(1, Math.round(outW * outScale));
    outH = Math.max(1, Math.round(outH * outScale));
    const drawW = Math.max(1, Math.round(fgW * outScale));
    const drawH = Math.max(1, Math.round(fgH * outScale));
    const drawX = Math.round((outW - drawW) / 2);
    const drawY = Math.round((outH - drawH) * 0.47);
    const outMaxDim = Math.max(outW, outH);

    out = document.createElement('canvas');
    out.width = outW;
    out.height = outH;
    const ctx = out.getContext('2d', { willReadFrequently: true });

    paintStudioCyclorama(ctx, outW, outH, backdropCfg.id);

    if (shadow) {
      drawTwoLayerStudioShadow(ctx, fgCanvas, drawX, drawY, drawW, drawH, backdropCfg.shadowRgb, outMaxDim, 0.92);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(fgCanvas, drawX, drawY, drawW, drawH);

    // Subtle hairline edge definition so white cotton paper stays crisp against bright backdrops
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.065)';
    ctx.lineWidth = Math.max(1, outMaxDim * 0.0008);
    ctx.strokeRect(drawX + 0.5, drawY + 0.5, Math.max(1, drawW - 1), Math.max(1, drawH - 1));
    ctx.restore();
  }

  const savedStudio = {
    ...s,
    bakedUnified: true,
  };

  if (previewOnly) {
    return {
      dataUrl: out.toDataURL('image/jpeg', 0.88),
      width: out.width,
      height: out.height,
      canvas: out,
      fgCanvas,
      lightingFlattened,
      studio: savedStudio,
    };
  }

  const [fullRes, thumbRes] = await renderCanvasToBlobs(out, fullMaxEdge, thumbMaxEdge);
  return {
    fullBlob: fullRes.blob,
    thumbBlob: thumbRes.blob,
    dataUrl: fullRes.dataUrl,
    thumbDataUrl: thumbRes.dataUrl,
    width: fullRes.width,
    height: fullRes.height,
    canvas: out,
    fgCanvas,
    lightingFlattened,
    studio: savedStudio,
  };
}

/**
 * Convenience wrapper for single-shot studio polish (used by 3D extra-angle uploads).
 */
export async function runStudioPolishOnImage(
  source,
  { crop = null, autoBalance = true, rotate90 = 0, tilt = 0, trim = 0, fullMaxEdge = 2000, thumbMaxEdge = 640 } = {}
) {
  return renderUnifiedStudioArtwork(
    source,
    {
      crop,
      autoPolished: autoBalance,
      rotate90,
      tilt,
      trim,
      preset: 'original',
      paperFlatness: 'off',
      backdrop: 'none',
    },
    { fullMaxEdge, thumbMaxEdge, previewOnly: false }
  );
}


