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

export const STUDIO_BACKDROP_MODES = [
  {
    id: 'ai-cutout',
    label: 'Smart Cutout',
    desc: 'Removes tables & clutter cleanly — automatically guards paper drawings against clipping',
  },
  {
    id: 'museum-mat',
    label: 'Paper & Mat',
    desc: 'Keeps the full textured paper sheet 100% intact, evens lighting & mounts on the uniform backdrop',
  },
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

export const STUDIO_CUTOUT_SENSITIVITY = [
  {
    id: 'standard',
    label: 'Standard',
    shortLabel: 'Standard',
    desc: 'Classic AI cutout for high-contrast tables, dark surfaces & 3D objects',
    guideBoost: 0,
    alphaCut: 24,
    edgeBarrier: 26,
    colorTol: 28,
    haloTrim: 0,
  },
  {
    id: 'high',
    label: 'High (White-on-White)',
    shortLabel: 'High',
    desc: 'Boosts subtle white-on-white paper shadows & warm/cool tints before AI cutout so white paper separates cleanly from white backgrounds',
    guideBoost: 0.82,
    alphaCut: 56,
    edgeBarrier: 13.5,
    colorTol: 18,
    haloTrim: 1,
  },
  {
    id: 'max',
    label: 'Ultra Sensitive',
    shortLabel: 'Ultra',
    desc: 'Maximum micro-contrast + BiRefNet Matting + strict shadow-edge lock for nearly invisible white paper edges on white backgrounds',
    guideBoost: 1.0,
    alphaCut: 90,
    edgeBarrier: 9.2,
    colorTol: 13,
    haloTrim: 2,
  },
];

export const STUDIO_FRAMES = [
  {
    id: 'none',
    label: 'No Frame',
    shortLabel: 'None',
    desc: 'Pure uniform studio backdrop with soft gallery shadow',
  },
  {
    id: 'archival-border',
    label: 'Archival Border',
    shortLabel: 'Border',
    desc: 'Minimalist Swiss double-hairline exhibition plate border',
  },
  {
    id: 'museum-matte',
    label: 'Beveled Matte',
    shortLabel: 'Matte',
    desc: 'Thick 8-ply museum conservation mat with crisp 45° bevel cut',
  },
  {
    id: 'natural-oak',
    label: 'Natural Oak',
    shortLabel: 'Oak',
    desc: 'Mitered blond gallery oak hardwood frame with beveled conservation mat',
  },
  {
    id: 'gallery-black',
    label: 'Gallery Black',
    shortLabel: 'Black',
    desc: 'Architectural matte-satin black museum box frame with beveled mat',
  },
  {
    id: 'walnut-fillet',
    label: 'Walnut & Gold',
    shortLabel: 'Walnut',
    desc: 'Classic dark American walnut molding with metallic gold inner fillet & beveled mat',
  },
  {
    id: 'ornate-gold',
    label: 'Ornate Gilded',
    shortLabel: 'Ornate Gold',
    desc: 'Baroque carved gold-leaf museum frame with corner acanthus scrolls, pearl liner & mat',
  },
];

export function getStudioBackdropConfig(id) {
  return STUDIO_BACKDROPS.find((b) => b.id === id) || STUDIO_BACKDROPS[0];
}

export function getPaperFlatnessConfig(id) {
  return STUDIO_PAPER_FLATNESS.find((f) => f.id === id) || STUDIO_PAPER_FLATNESS[0];
}

export function getCutoutSensitivityConfig(id) {
  return STUDIO_CUTOUT_SENSITIVITY.find((s) => s.id === id) || STUDIO_CUTOUT_SENSITIVITY[1];
}

export function getStudioFrameConfig(id) {
  return STUDIO_FRAMES.find((f) => f.id === id) || STUDIO_FRAMES[0];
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
  const tilt = Number.isFinite(Number(s.tilt)) ? clamp(Math.round(Number(s.tilt) * 2) / 2, -8, 8) : 0;
  const trim = Number.isFinite(Number(s.trim)) ? clamp(Math.round(Number(s.trim)), 0, 20) : 0;
  const autoPolished = Boolean(s.autoPolished);
  const backdrop = STUDIO_BACKDROPS.some((b) => b.id === s.backdrop) ? s.backdrop : null;
  const backdropMode = s.backdropMode === 'ai-cutout' || s.backdropMode === 'museum-mat' ? s.backdropMode : null;
  const paperFlatness = STUDIO_PAPER_FLATNESS.some((f) => f.id === s.paperFlatness) ? s.paperFlatness : 'natural';
  const cutoutSensitivity = STUDIO_CUTOUT_SENSITIVITY.some((cs) => cs.id === s.cutoutSensitivity)
    ? s.cutoutSensitivity
    : 'high';
  const frame = STUDIO_FRAMES.some((f) => f.id === s.frame) ? s.frame : 'none';
  const crop = normalizeCropRect(s.crop);
  return {
    preset,
    exposure,
    contrast,
    warmth,
    tilt,
    trim,
    autoPolished,
    backdrop,
    backdropMode,
    paperFlatness,
    cutoutSensitivity,
    frame,
    crop,
  };
}

export function hasCustomStudioSettings(raw) {
  if (!raw || typeof raw !== 'object') return false;
  const n = normalizeStudioSettings(raw);
  return (
    n.preset !== 'museum' ||
    n.exposure !== 0 ||
    n.contrast !== 0 ||
    n.warmth !== 0 ||
    n.tilt !== 0 ||
    n.trim !== 0 ||
    Boolean(n.crop)
  );
}

/**
 * Computes inline CSS style string (`filter` + optional straighten/trim `transform`)
 * for an artwork image element so every view renders consistent museum polish.
 */
export function getStudioImageStyle(rawStudio, { aspectRatio = null } = {}) {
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

/**
 * Flood-fills outer table pixels away from a paper sheet so 100% of the intact textured paper
 * sheet is recovered even when an AI background remover accidentally chewed into white paper.
 */
function recoverPaperSheetAlpha(origData, cutData, width, height, tableRGB, paperRGB) {
  const n = width * height;
  const isTable = new Uint8Array(n);
  const queue = new Int32Array(n);
  let qHead = 0;
  let qTail = 0;

  const paperLum = rgbLum(paperRGB[0], paperRGB[1], paperRGB[2]);
  const [tr, tg, tb] = tableRGB;
  const [pr, pg, pb] = paperRGB;

  const isSeedTablePixel = (idx4) => {
    const r = origData[idx4];
    const g = origData[idx4 + 1];
    const b = origData[idx4 + 2];
    if (isLightPaperPixel(r, g, b) && rgbDist(r, g, b, pr, pg, pb) <= 42) return false;
    return rgbDist(r, g, b, tr, tg, tb) < rgbDist(r, g, b, pr, pg, pb);
  };

  const pushIfSeed = (x, y) => {
    const p = y * width + x;
    if (isTable[p]) return;
    if (isSeedTablePixel(p * 4)) {
      isTable[p] = 1;
      queue[qTail++] = p;
    }
  };

  for (let x = 0; x < width; x += 1) {
    pushIfSeed(x, 0);
    pushIfSeed(x, height - 1);
  }
  for (let y = 1; y < height - 1; y += 1) {
    pushIfSeed(0, y);
    pushIfSeed(width - 1, y);
  }

  if (qTail === 0) return null;

  const dx = [1, -1, 0, 0];
  const dy = [0, 0, 1, -1];

  while (qHead < qTail) {
    const p = queue[qHead++];
    const px = p % width;
    const py = (p - px) / width;
    const p4 = p * 4;
    const parR = origData[p4];
    const parG = origData[p4 + 1];
    const parB = origData[p4 + 2];

    for (let d = 0; d < 4; d += 1) {
      const nx = px + dx[d];
      const ny = py + dy[d];
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
      const np = ny * width + nx;
      if (isTable[np]) continue;
      const n4 = np * 4;

      // Never cross into confident interior strokes kept by BiRefNet
      const onOuterMargin = nx <= 1 || ny <= 1 || nx >= width - 2 || ny >= height - 2;
      if (!onOuterMargin && cutData[n4 + 3] >= 215 && !isLightPaperPixel(origData[n4], origData[n4 + 1], origData[n4 + 2])) {
        continue;
      }

      const r = origData[n4];
      const g = origData[n4 + 1];
      const b = origData[n4 + 2];
      const lum = rgbLum(r, g, b);
      const sat = rgbSat(r, g, b);

      // Stop immediately at textured light paper boundary
      if (lum >= paperLum - 32 && sat <= 0.24) continue;

      const dTable = rgbDist(r, g, b, tr, tg, tb);
      const dPaper = rgbDist(r, g, b, pr, pg, pb);
      const dParent = rgbDist(r, g, b, parR, parG, parB);

      if (dTable < dPaper * 0.9 || (dParent < 20 && lum < paperLum - 26 && dTable < 64)) {
        isTable[np] = 1;
        queue[qTail++] = np;
      }
    }
  }

  // Initial sheet mask = inverse of outer table
  let mask = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) mask[i] = isTable[i] ? 0 : 1;

  // 1-pass 3x3 morphological closing (dilate -> erode) to heal tiny edge notches
  const dilate = (src) => {
    const dst = new Uint8Array(n);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        let on = 0;
        for (let oy = -1; oy <= 1 && !on; oy += 1) {
          const yy = y + oy;
          if (yy < 0 || yy >= height) continue;
          const ro = yy * width;
          for (let ox = -1; ox <= 1; ox += 1) {
            const xx = x + ox;
            if (xx >= 0 && xx < width && src[ro + xx]) {
              on = 1;
              break;
            }
          }
        }
        dst[y * width + x] = on;
      }
    }
    return dst;
  };
  const erode = (src) => {
    const dst = new Uint8Array(n);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        let all = 1;
        for (let oy = -1; oy <= 1 && all; oy += 1) {
          const yy = y + oy;
          if (yy < 0 || yy >= height) { all = 0; break; }
          const ro = yy * width;
          for (let ox = -1; ox <= 1; ox += 1) {
            const xx = x + ox;
            if (xx < 0 || xx >= width || !src[ro + xx]) {
              all = 0;
              break;
            }
          }
        }
        dst[y * width + x] = all;
      }
    }
    return dst;
  };

  mask = erode(dilate(mask));

  // Keep largest connected component (the paper sheet)
  const visited = new Uint8Array(n);
  let bestPixels = null;
  for (let i = 0; i < n; i += 1) {
    if (!mask[i] || visited[i]) continue;
    let h = 0;
    let t = 0;
    visited[i] = 1;
    queue[t++] = i;
    while (h < t) {
      const p = queue[h++];
      const px = p % width;
      const py = (p - px) / width;
      if (px > 0 && mask[p - 1] && !visited[p - 1]) { visited[p - 1] = 1; queue[t++] = p - 1; }
      if (px + 1 < width && mask[p + 1] && !visited[p + 1]) { visited[p + 1] = 1; queue[t++] = p + 1; }
      if (py > 0 && mask[p - width] && !visited[p - width]) { visited[p - width] = 1; queue[t++] = p - width; }
      if (py + 1 < height && mask[p + width] && !visited[p + width]) { visited[p + width] = 1; queue[t++] = p + width; }
    }
    if (!bestPixels || t > bestPixels.length) {
      bestPixels = queue.slice(0, t);
    }
  }
  if (!bestPixels || bestPixels.length < n * 0.14) return null;

  const clean = new Uint8Array(n);
  for (let i = 0; i < bestPixels.length; i += 1) clean[bestPixels[i]] = 1;

  // Fill ALL enclosed interior holes inside the recovered paper sheet
  const exterior = new Uint8Array(n);
  qHead = 0;
  qTail = 0;
  const seedExt = (p) => {
    if (!clean[p] && !exterior[p]) {
      exterior[p] = 1;
      queue[qTail++] = p;
    }
  };
  for (let x = 0; x < width; x += 1) {
    seedExt(x);
    seedExt((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y += 1) {
    seedExt(y * width);
    seedExt(y * width + (width - 1));
  }
  while (qHead < qTail) {
    const p = queue[qHead++];
    const px = p % width;
    const py = (p - px) / width;
    if (px > 0) seedExt(p - 1);
    if (px + 1 < width) seedExt(p + 1);
    if (py > 0) seedExt(p - width);
    if (py + 1 < height) seedExt(p + width);
  }

  let sheetArea = 0;
  let cutConfidentTotal = 0;
  let cutConfidentPreserved = 0;
  const alphaMask = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) {
    const inside = exterior[i] ? 0 : 1;
    alphaMask[i] = inside ? 255 : 0;
    if (inside) sheetArea += 1;
    if (cutData[i * 4 + 3] >= 220) {
      cutConfidentTotal += 1;
      if (inside) cutConfidentPreserved += 1;
    }
  }

  const coverage = sheetArea / n;
  const strokeRecall = cutConfidentTotal > 0 ? cutConfidentPreserved / cutConfidentTotal : 1;
  if (coverage < 0.16 || coverage > 0.985 || strokeRecall < 0.85) return null;

  return alphaMask;
}

/**
 * Fills accidental transparent holes punched inside an artwork (e.g. bright paper spots or white eyes)
 * while preserving genuine background openings (like inside a 3D ring/handle) that match the outer table.
 */
function fillSpuriousInteriorHoles(origData, cutData, width, height, borderRGB) {
  const n = width * height;
  const exterior = new Uint8Array(n);
  const queue = new Int32Array(n);
  let qHead = 0;
  let qTail = 0;
  let fgCount = 0;

  for (let i = 0; i < n; i += 1) {
    if (cutData[i * 4 + 3] >= 128) fgCount += 1;
  }

  const seedExt = (p) => {
    if (cutData[p * 4 + 3] < 128 && !exterior[p]) {
      exterior[p] = 1;
      queue[qTail++] = p;
    }
  };
  for (let x = 0; x < width; x += 1) {
    seedExt(x);
    seedExt((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y += 1) {
    seedExt(y * width);
    seedExt(y * width + (width - 1));
  }
  while (qHead < qTail) {
    const p = queue[qHead++];
    const px = p % width;
    const py = (p - px) / width;
    if (px > 0) seedExt(p - 1);
    if (px + 1 < width) seedExt(p + 1);
    if (py > 0) seedExt(p - width);
    if (py + 1 < height) seedExt(p + width);
  }

  const visitedHole = new Uint8Array(n);
  const fillMask = new Uint8Array(n);
  let filledPixels = 0;
  const [br, bg, bb] = borderRGB;

  for (let i = 0; i < n; i += 1) {
    if (cutData[i * 4 + 3] >= 128 || exterior[i] || visitedHole[i]) continue;
    let h = 0;
    let t = 0;
    visitedHole[i] = 1;
    queue[t++] = i;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let lightCount = 0;

    while (h < t) {
      const p = queue[h++];
      const p4 = p * 4;
      const r = origData[p4];
      const g = origData[p4 + 1];
      const b = origData[p4 + 2];
      sumR += r;
      sumG += g;
      sumB += b;
      if (isLightPaperPixel(r, g, b)) lightCount += 1;

      const px = p % width;
      const py = (p - px) / width;
      const tryNb = (np) => {
        if (cutData[np * 4 + 3] < 128 && !exterior[np] && !visitedHole[np]) {
          visitedHole[np] = 1;
          queue[t++] = np;
        }
      };
      if (px > 0) tryNb(p - 1);
      if (px + 1 < width) tryNb(p + 1);
      if (py > 0) tryNb(p - width);
      if (py + 1 < height) tryNb(p + width);
    }

    const mr = sumR / t;
    const mg = sumG / t;
    const mb = sumB / t;
    const holeMatchesTable = rgbDist(mr, mg, mb, br, bg, bb) <= 34;
    const isTinySpeck = t < Math.max(12, fgCount * 0.015);
    const isPaperHole = lightCount / t >= 0.55 && !holeMatchesTable;

    if (isTinySpeck || isPaperHole || !holeMatchesTable) {
      for (let k = 0; k < t; k += 1) {
        fillMask[queue[k]] = 1;
      }
      filledPixels += t;
    }
  }

  return { fillMask, filledPixels };
}

/**
 * Extracts a white/light paper sheet sitting on a white/light table or wall by flood-filling
 * inward from the outer perimeter and stopping cleanly on subtle paper-edge cast shadows,
 * brightness steps, or warm-vs-cool tint boundaries. Strict contour-contrast validation prevents
 * false positives on full-bleed textured paper sheets that fill the frame edge-to-edge.
 */
function recoverWhiteOnWhiteSheetAlpha(origData, cutData, width, height, sensCfg) {
  const n = width * height;
  if (width < 24 || height < 24) return null;

  const lumArr = new Float32Array(n);
  const rgArr = new Float32Array(n);
  const bgArr = new Float32Array(n);

  for (let i = 0; i < n; i += 1) {
    const idx = i * 4;
    const r = origData[idx];
    const g = origData[idx + 1];
    const b = origData[idx + 2];
    lumArr[i] = rgbLum(r, g, b);
    rgArr[i] = r - g;
    bgArr[i] = b - g;
  }

  // Sample each of the 4 outer border edges separately (so gentle table lighting gradients stay smooth)
  const sampleEdge = (coords) => {
    let sr = 0;
    let sg = 0;
    let sb = 0;
    let cnt = 0;
    for (let k = 0; k < coords.length; k += 1) {
      const idx = coords[k] * 4;
      const r = origData[idx];
      const g = origData[idx + 1];
      const b = origData[idx + 2];
      if (!isLightPaperPixel(r, g, b)) continue;
      sr += r;
      sg += g;
      sb += b;
      cnt += 1;
    }
    return cnt > 0 ? { rgb: [sr / cnt, sg / cnt, sb / cnt], cnt } : null;
  };

  const margin = Math.max(1, Math.round(Math.min(width, height) * 0.02));
  const topCoords = [];
  const botCoords = [];
  const leftCoords = [];
  const rightCoords = [];
  for (let y = 0; y < margin; y += 1) {
    for (let x = 0; x < width; x += 1) {
      topCoords.push(y * width + x);
      botCoords.push((height - 1 - y) * width + x);
    }
  }
  for (let y = margin; y < height - margin; y += 1) {
    for (let x = 0; x < margin; x += 1) {
      leftCoords.push(y * width + x);
      rightCoords.push(y * width + (width - 1 - x));
    }
  }

  const sideSamples = [sampleEdge(topCoords), sampleEdge(botCoords), sampleEdge(leftCoords), sampleEdge(rightCoords)];
  const validSides = sideSamples.filter(Boolean);
  if (validSides.length < 2) return null;

  // Compute robust median RGB across valid sides so a sheet touching 1 edge can't skew the table reference
  const medCh = (ch) => {
    const vals = validSides.map((s) => s.rgb[ch]).sort((a, b) => a - b);
    const m = Math.floor(vals.length / 2);
    return vals.length % 2 ? vals[m] : (vals[m - 1] + vals[m]) * 0.5;
  };
  const globalBg = [medCh(0), medCh(1), medCh(2)];
  const sideRGB = sideSamples.map((s) => {
    if (!s) return globalBg;
    if (rgbDist(s.rgb[0], s.rgb[1], s.rgb[2], globalBg[0], globalBg[1], globalBg[2]) > 22) {
      return globalBg;
    }
    return s.rgb;
  });

  // Measure outer border variance so noisy textures don't prematurely stop flood-fill
  let varSum = 0;
  let varCnt = 0;
  const allBorder = topCoords.concat(botCoords, leftCoords, rightCoords);
  for (let k = 0; k < allBorder.length; k += 1) {
    const idx = allBorder[k] * 4;
    const r = origData[idx];
    const g = origData[idx + 1];
    const b = origData[idx + 2];
    if (!isLightPaperPixel(r, g, b)) continue;
    const d = rgbDist(r, g, b, globalBg[0], globalBg[1], globalBg[2]);
    if (d <= 36) {
      varSum += d * d;
      varCnt += 1;
    }
  }
  const borderStd = Math.sqrt(varSum / Math.max(1, varCnt));

  // Build edge-gradient + hairline contact-shadow barrier map
  const barrier = new Float32Array(n);
  for (let y = 1; y < height - 1; y += 1) {
    const row = y * width;
    for (let x = 1; x < width - 1; x += 1) {
      const p = row + x;
      const gxL =
        -lumArr[p - width - 1] +
        lumArr[p - width + 1] -
        2 * lumArr[p - 1] +
        2 * lumArr[p + 1] -
        lumArr[p + width - 1] +
        lumArr[p + width + 1];
      const gyL =
        -lumArr[p - width - 1] -
        2 * lumArr[p - width] -
        lumArr[p - width + 1] +
        lumArr[p + width - 1] +
        2 * lumArr[p + width] +
        lumArr[p + width + 1];
      const lumGrad = (Math.abs(gxL) + Math.abs(gyL)) * 0.25;

      const gxRG = -rgArr[p - 1] + rgArr[p + 1];
      const gyRG = -rgArr[p - width] + rgArr[p + width];
      const gxBG = -bgArr[p - 1] + bgArr[p + 1];
      const gyBG = -bgArr[p - width] + bgArr[p + width];
      const chromaGrad = (Math.abs(gxRG) + Math.abs(gyRG) + Math.abs(gxBG) + Math.abs(gyBG)) * 0.85;

      // Thin dark cast shadow hugging a white paper sheet edge (local 5x5 average minus center)
      let s5 = 0;
      let c5 = 0;
      const yMin = y >= 2 ? y - 2 : 0;
      const yMax = y + 2 < height ? y + 2 : height - 1;
      const xMin = x >= 2 ? x - 2 : 0;
      const xMax = x + 2 < width ? x + 2 : width - 1;
      for (let yy = yMin; yy <= yMax; yy += 2) {
        const ro = yy * width;
        for (let xx = xMin; xx <= xMax; xx += 2) {
          s5 += lumArr[ro + xx];
          c5 += 1;
        }
      }
      const shadowDip = Math.max(0, s5 / Math.max(1, c5) - lumArr[p]);
      barrier[p] = lumGrad + chromaGrad + shadowDip * 1.85;
    }
  }

  const edgeBarrier = Math.max(sensCfg.edgeBarrier, borderStd * 1.45 + 4.5);
  const stepTol = Math.max(5.5, sensCfg.colorTol * 0.48 + borderStd * 0.65);
  const globalTol = sensCfg.colorTol + borderStd * 1.45;

  const expectedBgAt = (x, y) => {
    const u = x / Math.max(1, width - 1);
    const v = y / Math.max(1, height - 1);
    const wL = 1 - u;
    const wR = u;
    const wT = 1 - v;
    const wB = v;
    const r = (sideRGB[0][0] * wT + sideRGB[1][0] * wB + sideRGB[2][0] * wL + sideRGB[3][0] * wR) * 0.5;
    const g = (sideRGB[0][1] * wT + sideRGB[1][1] * wB + sideRGB[2][1] * wL + sideRGB[3][1] * wR) * 0.5;
    const b = (sideRGB[0][2] * wT + sideRGB[1][2] * wB + sideRGB[2][2] * wL + sideRGB[3][2] * wR) * 0.5;
    return [r, g, b];
  };

  const isBg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let qHead = 0;
  let qTail = 0;

  const trySeed = (x, y) => {
    const p = y * width + x;
    if (isBg[p]) return;
    const idx = p * 4;
    const r = origData[idx];
    const g = origData[idx + 1];
    const b = origData[idx + 2];
    if (!isLightPaperPixel(r, g, b)) return;
    if (barrier[p] >= edgeBarrier) return;
    const [er, eg, eb] = expectedBgAt(x, y);
    if (rgbDist(r, g, b, er, eg, eb) > globalTol * 1.15) return;
    isBg[p] = 1;
    queue[qTail++] = p;
  };

  for (let x = 0; x < width; x += 1) {
    trySeed(x, 0);
    trySeed(x, height - 1);
  }
  for (let y = 1; y < height - 1; y += 1) {
    trySeed(0, y);
    trySeed(width - 1, y);
  }
  if (qTail === 0) return null;

  const dx = [1, -1, 0, 0];
  const dy = [0, 0, 1, -1];
  while (qHead < qTail) {
    const p = queue[qHead++];
    const px = p % width;
    const py = (p - px) / width;
    const p4 = p * 4;
    const parR = origData[p4];
    const parG = origData[p4 + 1];
    const parB = origData[p4 + 2];

    for (let d = 0; d < 4; d += 1) {
      const nx = px + dx[d];
      const ny = py + dy[d];
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
      const np = ny * width + nx;
      if (isBg[np]) continue;
      if (barrier[np] >= edgeBarrier) continue;

      const n4 = np * 4;
      const r = origData[n4];
      const g = origData[n4 + 1];
      const b = origData[n4 + 2];
      if (rgbSat(r, g, b) > 0.22 || lumArr[np] < 142) continue;

      if (rgbDist(r, g, b, parR, parG, parB) > stepTol) continue;
      const [er, eg, eb] = expectedBgAt(nx, ny);
      if (rgbDist(r, g, b, er, eg, eb) > globalTol) continue;

      isBg[np] = 1;
      queue[qTail++] = np;
    }
  }

  // Invert background -> interior paper sheet mask, apply 1-pass closing to heal tiny pinholes
  let mask = new Uint8Array(n);
  for (let i = 0; i < n; i += 1) mask[i] = isBg[i] ? 0 : 1;

  const dilate = (src) => {
    const dst = new Uint8Array(n);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        let on = 0;
        for (let oy = -1; oy <= 1 && !on; oy += 1) {
          const yy = y + oy;
          if (yy < 0 || yy >= height) continue;
          const ro = yy * width;
          for (let ox = -1; ox <= 1; ox += 1) {
            const xx = x + ox;
            if (xx >= 0 && xx < width && src[ro + xx]) {
              on = 1;
              break;
            }
          }
        }
        dst[y * width + x] = on;
      }
    }
    return dst;
  };
  const erode = (src) => {
    const dst = new Uint8Array(n);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        let all = 1;
        for (let oy = -1; oy <= 1 && all; oy += 1) {
          const yy = y + oy;
          if (yy < 0 || yy >= height) { all = 0; break; }
          const ro = yy * width;
          for (let ox = -1; ox <= 1; ox += 1) {
            const xx = x + ox;
            if (xx < 0 || xx >= width || !src[ro + xx]) {
              all = 0;
              break;
            }
          }
        }
        dst[y * width + x] = all;
      }
    }
    return dst;
  };
  mask = erode(dilate(mask));

  // Keep largest connected foreground component
  const visited = new Uint8Array(n);
  let bestPixels = null;
  for (let i = 0; i < n; i += 1) {
    if (!mask[i] || visited[i]) continue;
    let h = 0;
    let t = 0;
    visited[i] = 1;
    queue[t++] = i;
    while (h < t) {
      const p = queue[h++];
      const px = p % width;
      const py = (p - px) / width;
      if (px > 0 && mask[p - 1] && !visited[p - 1]) { visited[p - 1] = 1; queue[t++] = p - 1; }
      if (px + 1 < width && mask[p + 1] && !visited[p + 1]) { visited[p + 1] = 1; queue[t++] = p + 1; }
      if (py > 0 && mask[p - width] && !visited[p - width]) { visited[p - width] = 1; queue[t++] = p - width; }
      if (py + 1 < height && mask[p + width] && !visited[p + width]) { visited[p + width] = 1; queue[t++] = p + width; }
    }
    if (!bestPixels || t > bestPixels.length) {
      bestPixels = queue.slice(0, t);
    }
  }
  if (!bestPixels || bestPixels.length < n * 0.14) return null;

  const clean = new Uint8Array(n);
  for (let i = 0; i < bestPixels.length; i += 1) clean[bestPixels[i]] = 1;

  // Fill ALL enclosed interior holes inside the recovered white paper sheet
  const exterior = new Uint8Array(n);
  qHead = 0;
  qTail = 0;
  const seedExt = (p) => {
    if (!clean[p] && !exterior[p]) {
      exterior[p] = 1;
      queue[qTail++] = p;
    }
  };
  for (let x = 0; x < width; x += 1) {
    seedExt(x);
    seedExt((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y += 1) {
    seedExt(y * width);
    seedExt(y * width + (width - 1));
  }
  while (qHead < qTail) {
    const p = queue[qHead++];
    const px = p % width;
    const py = (p - px) / width;
    if (px > 0) seedExt(p - 1);
    if (px + 1 < width) seedExt(p + 1);
    if (py > 0) seedExt(p - width);
    if (py + 1 < height) seedExt(p + width);
  }

  let sheetArea = 0;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let strokeTotal = 0;
  let strokePreserved = 0;
  let contourBarrierSum = 0;
  let contourCount = 0;
  let bgBarrierSum = 0;
  let bgCount = 0;
  const alphaMask = new Uint8Array(n);

  for (let y = 0; y < height; y += 1) {
    const ro = y * width;
    for (let x = 0; x < width; x += 1) {
      const p = ro + x;
      const inside = exterior[p] ? 0 : 1;
      alphaMask[p] = inside ? 255 : 0;
      const idx = p * 4;
      const r = origData[idx];
      const g = origData[idx + 1];
      const b = origData[idx + 2];
      const isStroke = lumArr[p] < 142 || rgbSat(r, g, b) > 0.25;
      if (isStroke) {
        strokeTotal += 1;
        if (inside) strokePreserved += 1;
      }
      if (inside) {
        sheetArea += 1;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        // Measure physical edge-barrier energy right along the extracted sheet's outer contour
        if (
          x > 1 &&
          x < width - 2 &&
          y > 1 &&
          y < height - 2 &&
          (exterior[p - 1] || exterior[p + 1] || exterior[p - width] || exterior[p + width])
        ) {
          let peak = barrier[p];
          if (barrier[p - 1] > peak) peak = barrier[p - 1];
          if (barrier[p + 1] > peak) peak = barrier[p + 1];
          if (barrier[p - width] > peak) peak = barrier[p - width];
          if (barrier[p + width] > peak) peak = barrier[p + width];
          contourBarrierSum += peak;
          contourCount += 1;
        }
      } else if (x > 1 && x < width - 2 && y > 1 && y < height - 2) {
        bgBarrierSum += barrier[p];
        bgCount += 1;
      }
    }
  }

  const coverage = sheetArea / n;
  const bboxW = maxX >= minX ? maxX - minX + 1 : 0;
  const bboxH = maxY >= minY ? maxY - minY + 1 : 0;
  const bboxFill = sheetArea / Math.max(1, bboxW * bboxH);
  const strokeRecall = strokeTotal > 0 ? strokePreserved / strokeTotal : 1;
  const meanContourBarrier = contourCount > 0 ? contourBarrierSum / contourCount : 0;
  const meanBgBarrier = bgCount > 0 ? bgBarrierSum / bgCount : 0;

  if (coverage < 0.14 || coverage > 0.935) return null;
  if (bboxFill < 0.70) return null;
  if (strokeRecall < 0.93) return null;
  if (contourCount < Math.min(width, height) * 0.45) return null;
  if (meanContourBarrier < meanBgBarrier + Math.max(4.0, sensCfg.edgeBarrier * 0.36)) return null;

  return alphaMask;
}

/**
 * Tightens soft semi-transparent white-on-white background halos in-place on an RGBA cutout
 * buffer according to the selected sensitivity level while preserving smooth anti-aliasing
 * and opaque artwork strokes.
 */
export function tightenCutoutAlphaMatte(cutData, origData, width, height, { sensitivity = 'high' } = {}) {
  const sensCfg = getCutoutSensitivityConfig(sensitivity);
  const alphaCut = sensCfg.alphaCut;
  const n = width * height;
  if (alphaCut <= 24 && sensCfg.haloTrim <= 0) return;

  // Estimate outer border background RGB for safe halo defringing
  let br = 0;
  let bg = 0;
  let bb = 0;
  let bCnt = 0;
  for (let x = 0; x < width; x += 1) {
    for (const y of [0, height - 1]) {
      const idx = (y * width + x) * 4;
      br += origData[idx];
      bg += origData[idx + 1];
      bb += origData[idx + 2];
      bCnt += 1;
    }
  }
  for (let y = 1; y < height - 1; y += 1) {
    for (const x of [0, width - 1]) {
      const idx = (y * width + x) * 4;
      br += origData[idx];
      bg += origData[idx + 1];
      bb += origData[idx + 2];
      bCnt += 1;
    }
  }
  const borderR = br / Math.max(1, bCnt);
  const borderG = bg / Math.max(1, bCnt);
  const borderB = bb / Math.max(1, bCnt);

  // 1. Smoothly crush faint wispy white-table haze (<= alphaCut -> 0, alphaCut..232 -> 0..255)
  const rampSpan = Math.max(32, 232 - alphaCut);
  for (let i = 0; i < n; i += 1) {
    const aIdx = i * 4 + 3;
    const a = cutData[aIdx];
    if (a === 0 || a >= 232) continue;
    if (a <= alphaCut) {
      cutData[aIdx] = 0;
    } else {
      cutData[aIdx] = Math.min(255, Math.round(((a - alphaCut) / rampSpan) * 255));
    }
  }

  // 2. Trim 1–2px of semi-transparent outer white-table fringe matching the outer border
  if (sensCfg.haloTrim > 0) {
    const trimTol = sensCfg.colorTol + 6;
    const toZero = new Uint8Array(n);
    for (let pass = 0; pass < sensCfg.haloTrim; pass += 1) {
      toZero.fill(0);
      let any = false;
      for (let y = 1; y < height - 1; y += 1) {
        const ro = y * width;
        for (let x = 1; x < width - 1; x += 1) {
          const p = ro + x;
          const a = cutData[p * 4 + 3];
          if (a === 0 || a >= 235) continue;
          const touchesBg =
            cutData[(p - 1) * 4 + 3] === 0 ||
            cutData[(p + 1) * 4 + 3] === 0 ||
            cutData[(p - width) * 4 + 3] === 0 ||
            cutData[(p + width) * 4 + 3] === 0;
          if (!touchesBg) continue;
          const idx = p * 4;
          const d = rgbDist(origData[idx], origData[idx + 1], origData[idx + 2], borderR, borderG, borderB);
          if (d <= trimTol) {
            toZero[p] = 1;
            any = true;
          }
        }
      }
      if (!any) break;
      for (let i = 0; i < n; i += 1) {
        if (toZero[i]) cutData[i * 4 + 3] = 0;
      }
    }
  }
}

/**
 * Compares an AI cutout RGBA buffer against the untouched original photo to:
 * 1) Preserve clean white-paper-on-white-background cutouts (never falsely reverting them to full-frame),
 * 2) Recover subtle white-on-white paper sheets when AI under-segments or over-segments, and
 * 3) Prevent paper-eating/clipping artifacts on full-bleed textured paper drawings.
 */
export function analyzeAndHealCutoutBuffers(origData, cutData, width, height, { sensitivity = 'high' } = {}) {
  const sensCfg = getCutoutSensitivityConfig(sensitivity);
  const n = width * height;
  const marginX = Math.max(2, Math.round(width * 0.035));
  const marginY = Math.max(2, Math.round(height * 0.035));

  let borderTotal = 0;
  let borderPaperCount = 0;
  let nonPaperBorderCount = 0;
  let bSumR = 0;
  let bSumG = 0;
  let bSumB = 0;
  let npSumR = 0;
  let npSumG = 0;
  let npSumB = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (x >= marginX && x < width - marginX && y >= marginY && y < height - marginY) continue;
      const idx = (y * width + x) * 4;
      const r = origData[idx];
      const g = origData[idx + 1];
      const b = origData[idx + 2];
      borderTotal += 1;
      bSumR += r;
      bSumG += g;
      bSumB += b;
      if (isLightPaperPixel(r, g, b)) {
        borderPaperCount += 1;
      } else {
        nonPaperBorderCount += 1;
        npSumR += r;
        npSumG += g;
        npSumB += b;
      }
    }
  }

  const origBorderPaperFrac = borderPaperCount / Math.max(1, borderTotal);
  const nonPaperBorderFrac = nonPaperBorderCount / Math.max(1, borderTotal);
  const borderRGB =
    nonPaperBorderCount > borderTotal * 0.1
      ? [npSumR / nonPaperBorderCount, npSumG / nonPaperBorderCount, npSumB / nonPaperBorderCount]
      : [bSumR / Math.max(1, borderTotal), bSumG / Math.max(1, borderTotal), bSumB / Math.max(1, borderTotal)];

  // Inspect kept bbox, edge touches, erased vs kept paper overlap, and disconnected islands
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let keptTotal = 0;
  let keptPaperCount = 0;
  let kpSumR = 0;
  let kpSumG = 0;
  let kpSumB = 0;
  let erasedTotal = 0;
  let erasedPaperCount = 0;
  let epSumR = 0;
  let epSumG = 0;
  let epSumB = 0;

  let touchTop = 0;
  let touchBottom = 0;
  let touchLeft = 0;
  let touchRight = 0;

  for (let y = 0; y < height; y += 1) {
    const rowOff = y * width;
    for (let x = 0; x < width; x += 1) {
      const p = rowOff + x;
      const idx = p * 4;
      const a = cutData[idx + 3];
      const r = origData[idx];
      const g = origData[idx + 1];
      const b = origData[idx + 2];

      if (a >= 128) {
        keptTotal += 1;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (y <= 1) touchTop += 1;
        if (y >= height - 2) touchBottom += 1;
        if (x <= 1) touchLeft += 1;
        if (x >= width - 2) touchRight += 1;

        if (a >= 200 && isLightPaperPixel(r, g, b)) {
          keptPaperCount += 1;
          kpSumR += r;
          kpSumG += g;
          kpSumB += b;
        }
      } else if (a < 40) {
        erasedTotal += 1;
        if (isLightPaperPixel(r, g, b)) {
          erasedPaperCount += 1;
          epSumR += r;
          epSumG += g;
          epSumB += b;
        }
      }
    }
  }

  const bboxW = maxX >= minX ? maxX - minX + 1 : 0;
  const bboxH = maxY >= minY ? maxY - minY + 1 : 0;
  const bboxArea = Math.max(1, bboxW * bboxH);
  const bboxFillRatio = keptTotal / bboxArea;
  const keptCoverage = keptTotal / n;
  const keptPaperFrac = keptPaperCount / Math.max(1, keptTotal);
  const erasedPaperFrac = erasedPaperCount / n;

  // Measure bright paper erased INSIDE the kept bounding box (and whether it differs from outer table border)
  let erasedInsideBboxPaper = 0;
  let erasedInsideBboxDistinctPaper = 0;
  let eipSumR = 0;
  let eipSumG = 0;
  let eipSumB = 0;

  if (bboxW > 0 && bboxH > 0) {
    for (let y = minY; y <= maxY; y += 1) {
      const rowOff = y * width;
      for (let x = minX; x <= maxX; x += 1) {
        const idx = (rowOff + x) * 4;
        if (cutData[idx + 3] >= 40) continue;
        const r = origData[idx];
        const g = origData[idx + 1];
        const b = origData[idx + 2];
        if (!isLightPaperPixel(r, g, b)) continue;
        erasedInsideBboxPaper += 1;
        eipSumR += r;
        eipSumG += g;
        eipSumB += b;
        if (rgbDist(r, g, b, borderRGB[0], borderRGB[1], borderRGB[2]) > 32) {
          erasedInsideBboxDistinctPaper += 1;
        }
      }
    }
  }

  const erasedInteriorPaperFrac = erasedInsideBboxPaper / bboxArea;
  const erasedInteriorDistinctPaperFrac = erasedInsideBboxDistinctPaper / bboxArea;

  // Count significant disconnected foreground components (>= 0.25% of frame area)
  const visited = new Uint8Array(n);
  const queue = new Int32Array(n);
  const minCompArea = Math.max(8, Math.round(n * 0.0025));
  let significantComponents = 0;
  for (let i = 0; i < n; i += 1) {
    if (cutData[i * 4 + 3] < 128 || visited[i]) continue;
    let h = 0;
    let t = 0;
    visited[i] = 1;
    queue[t++] = i;
    while (h < t) {
      const p = queue[h++];
      const px = p % width;
      const py = (p - px) / width;
      if (px > 0 && cutData[(p - 1) * 4 + 3] >= 128 && !visited[p - 1]) { visited[p - 1] = 1; queue[t++] = p - 1; }
      if (px + 1 < width && cutData[(p + 1) * 4 + 3] >= 128 && !visited[p + 1]) { visited[p + 1] = 1; queue[t++] = p + 1; }
      if (py > 0 && cutData[(p - width) * 4 + 3] >= 128 && !visited[p - width]) { visited[p - width] = 1; queue[t++] = p - width; }
      if (py + 1 < height && cutData[(p + width) * 4 + 3] >= 128 && !visited[p + width]) { visited[p + width] = 1; queue[t++] = p + width; }
    }
    if (t >= minCompArea) significantComponents += 1;
  }

  const edgeTouchSides =
    (touchTop >= width * 0.06 ? 1 : 0) +
    (touchBottom >= width * 0.06 ? 1 : 0) +
    (touchLeft >= height * 0.06 ? 1 : 0) +
    (touchRight >= height * 0.06 ? 1 : 0);

  const erasedPaperRGB =
    erasedInsideBboxPaper > 0
      ? [eipSumR / erasedInsideBboxPaper, eipSumG / erasedInsideBboxPaper, eipSumB / erasedInsideBboxPaper]
      : erasedPaperCount > 0
      ? [epSumR / erasedPaperCount, epSumG / erasedPaperCount, epSumB / erasedPaperCount]
      : [240, 240, 238];

  const keptPaperRGB =
    keptPaperCount > 0 ? [kpSumR / keptPaperCount, kpSumG / keptPaperCount, kpSumB / keptPaperCount] : null;

  const sameColorPaperOverlap = Boolean(
    keptPaperRGB &&
      keptPaperCount >= Math.max(16, keptTotal * 0.03) &&
      erasedPaperCount >= Math.max(24, n * 0.04) &&
      rgbDist(erasedPaperRGB[0], erasedPaperRGB[1], erasedPaperRGB[2], keptPaperRGB[0], keptPaperRGB[1], keptPaperRGB[2]) <= 46
  );

  // Clean isolated white-paper-on-white-background sheet: 1 solid compact region separated cleanly from outer edges
  const looksLikeCleanIsolatedSheet =
    significantComponents === 1 &&
    bboxFillRatio >= 0.78 &&
    erasedInteriorPaperFrac <= 0.14 &&
    edgeTouchSides <= 1 &&
    keptCoverage >= 0.14 &&
    keptCoverage <= 0.94;

  const diagnostics = {
    origBorderPaperFrac,
    nonPaperBorderFrac,
    bboxFillRatio,
    keptCoverage,
    keptPaperFrac,
    erasedPaperFrac,
    erasedInteriorPaperFrac,
    erasedInteriorDistinctPaperFrac,
    significantComponents,
    edgeTouchSides,
    sameColorPaperOverlap,
    looksLikeCleanIsolatedSheet,
    sensitivity: sensCfg.id,
  };

  // Case 1: Drawing on white/light paper sitting on a darker/colored table where BiRefNet ate into the paper
  if (
    nonPaperBorderFrac >= 0.1 &&
    (erasedInteriorDistinctPaperFrac >= 0.075 || (origBorderPaperFrac >= 0.25 && sameColorPaperOverlap && bboxFillRatio < 0.88))
  ) {
    const recovered = recoverPaperSheetAlpha(origData, cutData, width, height, borderRGB, erasedPaperRGB);
    if (recovered) {
      return {
        action: 'recovered-sheet',
        alphaMask: recovered,
        reason: 'paper-sheet-recovered',
        isPaperArtwork: true,
        diagnostics,
      };
    }
  }

  // Case 1B: White-on-white under-segmentation — AI kept almost the entire white background attached
  // At High / Ultra sensitivity, run gradient-barrier white-on-white sheet extraction to lift the paper off the white table!
  if (
    sensCfg.id !== 'standard' &&
    origBorderPaperFrac >= 0.5 &&
    nonPaperBorderFrac < 0.15 &&
    (keptCoverage >= 0.92 || (edgeTouchSides >= 3 && keptCoverage >= 0.85))
  ) {
    const wowRecovered = recoverWhiteOnWhiteSheetAlpha(origData, cutData, width, height, sensCfg);
    if (wowRecovered) {
      return {
        action: 'recovered-sheet',
        alphaMask: wowRecovered,
        reason: 'white-on-white-sheet-recovered',
        isPaperArtwork: true,
        diagnostics,
      };
    }
  }

  // Case 2: Paper-clipping guard (protects against jagged paper-eating while NEVER reverting a clean white-on-white cutout!)
  const paperClipSignal =
    !looksLikeCleanIsolatedSheet &&
    ((significantComponents >= 2 && erasedPaperFrac >= 0.08) ||
      (sameColorPaperOverlap && (bboxFillRatio < 0.80 || erasedInteriorPaperFrac >= 0.14)) ||
      (edgeTouchSides >= 2 && erasedInteriorPaperFrac >= 0.10) ||
      (bboxFillRatio < 0.56 && erasedPaperFrac >= 0.16));

  if (origBorderPaperFrac >= 0.5 && paperClipSignal) {
    if (nonPaperBorderFrac >= 0.1) {
      const recovered = recoverPaperSheetAlpha(origData, cutData, width, height, borderRGB, erasedPaperRGB);
      if (recovered) {
        return {
          action: 'recovered-sheet',
          alphaMask: recovered,
          reason: 'paper-sheet-recovered',
          isPaperArtwork: true,
          diagnostics,
        };
      }
    } else if (sensCfg.id !== 'standard') {
      // Before falling back to full-paper on a white border, check if there's a crisp white-paper-on-white-table boundary!
      const wowRecovered = recoverWhiteOnWhiteSheetAlpha(origData, cutData, width, height, sensCfg);
      if (wowRecovered) {
        return {
          action: 'recovered-sheet',
          alphaMask: wowRecovered,
          reason: 'white-on-white-sheet-recovered',
          isPaperArtwork: true,
          diagnostics,
        };
      }
    }
    return {
      action: 'full-paper',
      alphaMask: null,
      reason: 'paper-sheet-protected',
      isPaperArtwork: true,
      diagnostics,
    };
  }

  // Case 3: Clean cutout (3D sculpture or clean isolated white-on-white paper sheet) — heal enclosed holes only
  const { fillMask, filledPixels } = fillSpuriousInteriorHoles(origData, cutData, width, height, borderRGB);
  return {
    action: filledPixels > 0 ? 'holes-filled' : 'keep-cutout',
    fillMask: filledPixels > 0 ? fillMask : null,
    filledPixels,
    reason: filledPixels > 0 ? 'interior-holes-filled' : 'clean-cutout',
    isPaperArtwork: keptPaperFrac >= 0.25,
    diagnostics,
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
 * Crops an image strictly to `crop` first (in normalized [0..1] original photo coordinates),
 * then applies optional 90° rotation, Straighten (`tilt`), and Edge Trim (`trim`) strictly
 * WITHIN that cropped region so nothing outside the crop ever bleeds into the frame.
 */
function renderCroppedTransformedCanvas(
  img,
  { crop = null, rotate90 = 0, tilt = 0, trim = 0, maxEdge = 2000, targetW = null, targetH = null, fillWhite = false } = {}
) {
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  if (!nw || !nh) throw new Error('Image has zero dimensions.');

  const c = normalizeCropRect(crop);
  const sx = c ? Math.round(c.x * nw) : 0;
  const sy = c ? Math.round(c.y * nh) : 0;
  const sw = c ? Math.max(1, Math.min(nw - sx, Math.round(c.w * nw))) : nw;
  const sh = c ? Math.max(1, Math.min(nh - sy, Math.round(c.h * nh))) : nh;

  // Step 1: Isolate the exact cropped rectangle first so rotate/straighten/trim stay 100% within the crop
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

/**
 * Synthesizes a temporary micro-contrast & tint-amplified "AI guide image" in-place on an RGBA
 * pixel buffer before sending to BiRefNet. Specifically targets white-paper-on-white-background
 * scenes by expanding subtle highlight-band brightness differences, boosting hairline paper-edge
 * cast shadows, and amplifying faint warm-vs-cool white tint differences (3x–4x).
 *
 * IMPORTANT: Only the returned AI ALPHA MASK is ever applied to the artwork — final RGB pixels
 * always come strictly from the unmodified original photo!
 */
export function enhanceBufferForCutoutGuide(data, width, height, sensitivity = 'high') {
  const sensCfg = getCutoutSensitivityConfig(sensitivity);
  if (sensCfg.guideBoost <= 0 || width < 16 || height < 16) {
    return { boosted: false, isLightBg: false };
  }

  const n = width * height;
  const marginX = Math.max(2, Math.round(width * 0.04));
  const marginY = Math.max(2, Math.round(height * 0.04));

  let borderTotal = 0;
  let borderLight = 0;
  let borderLumSum = 0;
  const lightHist = new Uint32Array(256);
  let lightCount = 0;

  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      const idx = (row + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = rgbLum(r, g, b);
      const sat = rgbSat(r, g, b);
      const isBorder = x < marginX || x >= width - marginX || y < marginY || y >= height - marginY;
      if (isBorder) {
        borderTotal += 1;
        borderLumSum += lum;
        if (isLightPaperPixel(r, g, b)) borderLight += 1;
      }
      if (lum >= 135 && sat <= 0.28) {
        lightHist[Math.min(255, Math.max(0, Math.round(lum)))] += 1;
        lightCount += 1;
      }
    }
  }

  const borderLum = borderLumSum / Math.max(1, borderTotal);
  const borderLightFrac = borderLight / Math.max(1, borderTotal);
  const isLightBg = borderLightFrac >= 0.42 && borderLum >= 152;
  const boost = isLightBg ? sensCfg.guideBoost : sensCfg.guideBoost * 0.32;

  // Locate the white/light tonal band [whiteLo..whiteHi] so narrow white-on-white differences get stretched
  let whiteLo = 185;
  let whiteHi = 250;
  if (lightCount > 32) {
    const loTarget = lightCount * 0.08;
    const hiTarget = lightCount * 0.96;
    let acc = 0;
    let foundLo = false;
    for (let v = 135; v < 256; v += 1) {
      acc += lightHist[v];
      if (!foundLo && acc >= loTarget) {
        whiteLo = clamp(v, 145, 228);
        foundLo = true;
      }
      if (acc >= hiTarget) {
        whiteHi = clamp(v, whiteLo + 10, 255);
        break;
      }
    }
  }

  // Fast coarse local luminance grid (~96px on long edge) for unsharp shadow-edge accentuation
  const gridScale = Math.min(1, 96 / Math.max(width, height));
  const gw = Math.max(8, Math.round(width * gridScale));
  const gh = Math.max(8, Math.round(height * gridScale));
  const gCount = gw * gh;
  const gLum = new Float32Array(gCount);
  const gCnt = new Uint32Array(gCount);

  for (let y = 0; y < height; y += 1) {
    const gy = Math.min(gh - 1, Math.floor((y * gh) / height));
    const gRow = gy * gw;
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      const gx = Math.min(gw - 1, Math.floor((x * gw) / width));
      const idx = (row + x) * 4;
      gLum[gRow + gx] += rgbLum(data[idx], data[idx + 1], data[idx + 2]);
      gCnt[gRow + gx] += 1;
    }
  }
  for (let i = 0; i < gCount; i += 1) {
    gLum[i] = gCnt[i] > 0 ? gLum[i] / gCnt[i] : 220;
  }

  // 2 passes of 3x3 box blur on the coarse grid isolates ~20-35px local neighborhood mean
  const gTmp = new Float32Array(gCount);
  for (let pass = 0; pass < 2; pass += 1) {
    for (let gy = 0; gy < gh; gy += 1) {
      for (let gx = 0; gx < gw; gx += 1) {
        let s = 0;
        let c = 0;
        for (let oy = -1; oy <= 1; oy += 1) {
          const yy = gy + oy;
          if (yy < 0 || yy >= gh) continue;
          const ro = yy * gw;
          for (let ox = -1; ox <= 1; ox += 1) {
            const xx = gx + ox;
            if (xx >= 0 && xx < gw) {
              s += gLum[ro + xx];
              c += 1;
            }
          }
        }
        gTmp[gy * gw + gx] = s / c;
      }
    }
    gLum.set(gTmp);
  }

  const bandStart = Math.max(110, whiteLo - 22);
  const bandSpan = Math.max(14, whiteHi - bandStart);
  const shadowGain = 1 + boost * (isLightBg ? 2.5 : 0.85);
  const lipGain = 1 + boost * (isLightBg ? 1.45 : 0.55);
  const tintGain = 1 + boost * (isLightBg ? 3.2 : 0.5);

  for (let y = 0; y < height; y += 1) {
    const fyFull = clamp(((y + 0.5) / height) * gh - 0.5, 0, gh - 1);
    const gy0 = Math.floor(fyFull);
    const gy1 = Math.min(gh - 1, gy0 + 1);
    const fy = fyFull - gy0;
    const gRow0 = gy0 * gw;
    const gRow1 = gy1 * gw;
    const row = y * width;

    for (let x = 0; x < width; x += 1) {
      const idx = (row + x) * 4;
      let r = data[idx];
      let g = data[idx + 1];
      let b = data[idx + 2];
      const lum = rgbLum(r, g, b);
      const sat = rgbSat(r, g, b);

      const fxFull = clamp(((x + 0.5) / width) * gw - 0.5, 0, gw - 1);
      const gx0 = Math.floor(fxFull);
      const gx1 = Math.min(gw - 1, gx0 + 1);
      const fx = fxFull - gx0;

      const localL =
        gLum[gRow0 + gx0] * (1 - fx) * (1 - fy) +
        gLum[gRow0 + gx1] * fx * (1 - fy) +
        gLum[gRow1 + gx0] * (1 - fx) * fy +
        gLum[gRow1 + gx1] * fx * fy;

      // 1. Highlight-band tonal expansion on white-on-white scenes
      let targetLum = lum;
      if (isLightBg && lum >= bandStart) {
        const t = clamp((lum - bandStart) / bandSpan, 0, 1);
        const stretched = 96 + t * 152; // Expands narrow white band across 96..248
        targetLum = lum + (stretched - lum) * boost;
      } else if (isLightBg) {
        // Keep dark strokes strongly dark so foreground inks/crayons stay unmistakable
        const compressed = (lum / Math.max(1, bandStart)) * 96;
        targetLum = lum + (compressed - lum) * (boost * 0.7);
      }

      // 2. Local unsharp shadow & edge-lip accentuation (makes faint 2px paper cast shadows bold)
      const deltaL = lum - localL;
      const edgeDelta = deltaL < 0 ? deltaL * (shadowGain - 1) : deltaL * (lipGain - 1);
      const nextLum = clamp(targetLum + edgeDelta, 0, 255);
      const lumShift = nextLum - lum;

      r += lumShift;
      g += lumShift;
      b += lumShift;

      // 3. Amplify tiny warm-vs-cool chromatic tint differences between white paper & white table
      if (lum >= 135 && sat <= 0.28) {
        const avg = (r + g + b) / 3;
        r = avg + (r - avg) * tintGain;
        g = avg + (g - avg) * tintGain;
        b = avg + (b - avg) * tintGain;
      }

      data[idx] = r < 0 ? 0 : r > 255 ? 255 : Math.round(r);
      data[idx + 1] = g < 0 ? 0 : g > 255 ? 255 : Math.round(g);
      data[idx + 2] = b < 0 ? 0 : b > 255 ? 255 : Math.round(b);
    }
  }

  return {
    boosted: true,
    isLightBg,
    borderLum: Math.round(borderLum),
    whiteSpan: Math.round(whiteHi - whiteLo),
  };
}

/**
 * Prepares a File, Blob, data URL, or public HTTPS URL for /api/studio-backdrop:
 * - At 'standard' sensitivity with no crop/tilt/trim and an HTTPS URL, passes URL through directly.
 * - At 'high' / 'max' sensitivity, generates a micro-contrast & tint-boosted AI guide JPEG so
 *   BiRefNet can lock onto faint white-paper-on-white-background edges (while final output always
 *   renders unmodified RGB pixels from the original photo).
 */
export async function prepareImageForBackdropApi(
  source,
  maxEdge = 1600,
  { crop = null, tilt = 0, trim = 0, sensitivity = 'high' } = {}
) {
  const sensCfg = getCutoutSensitivityConfig(sensitivity);
  const cleanCrop = normalizeCropRect(crop);
  const hasGeom = Boolean(cleanCrop) || Math.abs(Number(tilt) || 0) > 0.01 || (Number(trim) || 0) > 0;
  const wantsGuideBoost = sensCfg.guideBoost > 0;

  if (!hasGeom && !wantsGuideBoost && typeof source === 'string' && /^https:\/\//i.test(source.trim())) {
    return { imageUrl: source.trim(), guideBoosted: false };
  }

  const img = await loadImageElement(source);
  const c = renderCroppedTransformedCanvas(img, {
    crop: cleanCrop,
    tilt,
    trim,
    maxEdge,
    fillWhite: true,
  });

  let guideBoosted = false;
  if (wantsGuideBoost) {
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const imgData = ctx.getImageData(0, 0, c.width, c.height);
    const res = enhanceBufferForCutoutGuide(imgData.data, c.width, c.height, sensCfg.id);
    if (res.boosted) {
      ctx.putImageData(imgData, 0, 0);
      guideBoosted = true;
    }
  }

  return {
    imageUrl: c.toDataURL('image/jpeg', 0.92),
    guideBoosted,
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
 * Finds the tight non-transparent bounding box of an isolated cutout canvas.
 */
function findAlphaBoundingBox(ctx, width, height, threshold = 24) {
  const { data } = ctx.getImageData(0, 0, width, height);
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let opaqueCount = 0;

  for (let y = 0; y < height; y += 1) {
    const rowOff = y * width * 4;
    for (let x = 0; x < width; x += 1) {
      if (data[rowOff + x * 4 + 3] >= threshold) {
        opaqueCount += 1;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: maxX >= minX ? maxX - minX + 1 : 0,
    height: maxY >= minY ? maxY - minY + 1 : 0,
    coverage: opaqueCount / Math.max(1, width * height),
  };
}

/**
 * Draws an image aligned 1:1 into a target `(workW × workH)` canvas with exact rotation, tilt, and trim.
 */
function renderAlignedLayer(img, workW, workH, rotSteps, tiltDeg, trimPct) {
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  const swapped = rotSteps % 2 === 1;
  const totalRad = (rotSteps * Math.PI) / 2 + (tiltDeg * Math.PI) / 180;
  const tiltRadAbs = (Math.abs(tiltDeg) * Math.PI) / 180;
  const aspectRatio = Math.max(workW / workH, workH / workW);
  const tiltScale = tiltDeg !== 0 ? Math.cos(tiltRadAbs) + Math.sin(tiltRadAbs) * aspectRatio : 1;
  const trimScale = trimPct > 0 ? 1 / (1 - trimPct / 100) : 1;
  const sx = (swapped ? workH / nw : workW / nw) * tiltScale * trimScale;
  const sy = (swapped ? workW / nh : workH / nh) * tiltScale * trimScale;

  const c = document.createElement('canvas');
  c.width = workW;
  c.height = workH;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.save();
  ctx.translate(workW / 2, workH / 2);
  ctx.rotate(totalRad);
  ctx.scale(sx, sy);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, -nw / 2, -nh / 2, nw, nh);
  ctx.restore();
  return c;
}

/**
 * Upsamples a low-res binary/grayscale mask smoothly onto a full-resolution canvas and applies
 * a crisp yet natural anti-aliased edge feather.
 */
function upsampleMaskToAlpha(mask, mw, mh, outW, outH, { softRamp = true } = {}) {
  const small = document.createElement('canvas');
  small.width = mw;
  small.height = mh;
  const sctx = small.getContext('2d');
  const sImg = sctx.createImageData(mw, mh);
  for (let i = 0; i < mask.length; i += 1) {
    const v = mask[i] > 1 ? mask[i] : mask[i] ? 255 : 0;
    const p4 = i * 4;
    sImg.data[p4] = v;
    sImg.data[p4 + 1] = v;
    sImg.data[p4 + 2] = v;
    sImg.data[p4 + 3] = 255;
  }
  sctx.putImageData(sImg, 0, 0);

  const big = document.createElement('canvas');
  big.width = outW;
  big.height = outH;
  const bctx = big.getContext('2d', { willReadFrequently: true });
  bctx.imageSmoothingEnabled = true;
  bctx.imageSmoothingQuality = 'high';
  bctx.drawImage(small, 0, 0, outW, outH);
  const bData = bctx.getImageData(0, 0, outW, outH).data;
  const out = new Uint8ClampedArray(outW * outH);
  for (let i = 0; i < out.length; i += 1) {
    const v = bData[i * 4];
    out[i] = softRamp ? Math.round(clamp((v - 88) / 80, 0, 1) * 255) : v;
  }
  return out;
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
 * Draws a realistic two-layer gallery wall shadow beneath a rectangular matte or frame.
 */
function drawRectWallShadow(ctx, x, y, w, h, shadowRgb, outMaxDim, depth = 1) {
  // Pass 1: Deep ambient gallery wall lift shadow
  ctx.save();
  ctx.fillStyle = '#000000';
  ctx.shadowColor = `rgba(${shadowRgb}, ${(0.22 * depth).toFixed(3)})`;
  ctx.shadowBlur = Math.max(12, Math.round(outMaxDim * 0.042 * depth));
  ctx.shadowOffsetX = Math.round(outMaxDim * 0.004 * depth);
  ctx.shadowOffsetY = Math.max(6, Math.round(outMaxDim * 0.022 * depth));
  ctx.fillRect(x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2));
  ctx.restore();

  // Pass 2: Crisp contact shadow directly under the lower molding lip
  ctx.save();
  ctx.fillStyle = '#000000';
  ctx.shadowColor = `rgba(${shadowRgb}, ${(0.18 * depth).toFixed(3)})`;
  ctx.shadowBlur = Math.max(4, Math.round(outMaxDim * 0.012 * depth));
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.max(2, Math.round(outMaxDim * 0.007 * depth));
  ctx.fillRect(x + 1, y + 1, Math.max(1, w - 2), Math.max(1, h - 2));
  ctx.restore();
}

const cachedFrameTextures = {};
function getFrameTextureTile(kind) {
  if (cachedFrameTextures[kind]) return cachedFrameTextures[kind];

  const c = document.createElement('canvas');
  if (kind === 'oak' || kind === 'walnut') {
    c.width = 256;
    c.height = 64;
    const tctx = c.getContext('2d');
    const img = tctx.createImageData(c.width, c.height);
    const d = img.data;
    const isOak = kind === 'oak';
    let seed = isOak ? 41927 : 98231;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    // Subtle fiber row weights for realistic longitudinal wood grain
    const rowShift = new Float32Array(c.height);
    for (let y = 0; y < c.height; y += 1) {
      rowShift[y] = (rand() - 0.5) * 1.1;
    }
    for (let y = 0; y < c.height; y += 1) {
      for (let x = 0; x < c.width; x += 1) {
        const wave = Math.sin((y * 0.34 + Math.sin(x * 0.045) * 1.8) * (isOak ? 1.1 : 0.85));
        const fine = Math.sin(y * 1.45 + x * 0.02) * 0.45 + rowShift[y] * 0.65;
        const pore = rand() > 0.965 ? -1.4 : 0;
        const v = clamp(wave * 0.45 + fine * 0.4 + pore * 0.45, -1, 1);
        const i = (y * c.width + x) * 4;
        const dark = v < 0;
        if (isOak) {
          d[i] = dark ? 112 : 248;
          d[i + 1] = dark ? 78 : 226;
          d[i + 2] = dark ? 44 : 188;
          d[i + 3] = Math.round(Math.abs(v) * 46);
        } else {
          d[i] = dark ? 22 : 138;
          d[i + 1] = dark ? 12 : 96;
          d[i + 2] = dark ? 6 : 62;
          d[i + 3] = Math.round(Math.abs(v) * 58);
        }
      }
    }
    tctx.putImageData(img, 0, 0);
  } else {
    // Burnished antique gold-leaf patina with warm red-bole undertones
    c.width = 128;
    c.height = 128;
    const tctx = c.getContext('2d');
    const img = tctx.createImageData(c.width, c.height);
    const d = img.data;
    let seed = 77123;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let y = 0; y < c.height; y += 1) {
      for (let x = 0; x < c.width; x += 1) {
        const leaf = Math.sin(x * 0.12 + Math.cos(y * 0.09) * 2.1) * Math.cos(y * 0.11);
        const grain = (rand() - 0.5) * 0.7;
        const val = clamp(leaf * 0.55 + grain * 0.45, -1, 1);
        const i = (y * c.width + x) * 4;
        if (val >= 0) {
          d[i] = 255;
          d[i + 1] = 240;
          d[i + 2] = 176;
          d[i + 3] = Math.round(val * 34);
        } else {
          // Antique red-bole / umber patina in subtle crevices
          d[i] = 94;
          d[i + 1] = 52;
          d[i + 2] = 18;
          d[i + 3] = Math.round(-val * 44);
        }
      }
    }
    tctx.putImageData(img, 0, 0);
  }
  cachedFrameTextures[kind] = c;
  return c;
}

/**
 * Renders an authentic 8-ply conservation mat board with tactile rag tooth, recessed window
 * shadow, and directional 45° beveled white core cut.
 */
function drawArchivalMatBoard(
  ctx,
  { matX, matY, matW, matH, winX, winY, winW, winH, fgCanvas, artX, artY, artW, artH, isFloatCutout, backdropId, shadowRgb, outMaxDim }
) {
  const matToneMap = {
    gallery: { top: '#FCFBF8', bottom: '#F4F1EA', backing: '#F6F4EE' },
    'pure-white': { top: '#FFFFFF', bottom: '#F8F8F6', backing: '#FAFAFA' },
    'warm-linen': { top: '#FAF6EE', bottom: '#EFE8DA', backing: '#F4EFE4' },
    'museum-stone': { top: '#F7F6F2', bottom: '#ECEBE6', backing: '#F1F0EC' },
  };
  const tone = matToneMap[backdropId] || matToneMap.gallery;

  // 1. Conservation mat board surface
  const matGrad = ctx.createLinearGradient(matX, matY, matX, matY + matH);
  matGrad.addColorStop(0, tone.top);
  matGrad.addColorStop(1, tone.bottom);
  ctx.fillStyle = matGrad;
  ctx.fillRect(matX, matY, matW, matH);

  // Subtle archival cotton-rag grain across the mat board
  try {
    const grainTile = getArchivalPaperGrainTile();
    const pat = ctx.createPattern(grainTile, 'repeat');
    if (pat) {
      ctx.save();
      ctx.fillStyle = pat;
      ctx.fillRect(matX, matY, matW, matH);
      ctx.restore();
    }
  } catch {
    // Non-fatal
  }

  // 2. Recessed window opening & artwork mount
  ctx.save();
  ctx.beginPath();
  ctx.rect(winX, winY, winW, winH);
  ctx.clip();

  ctx.fillStyle = tone.backing;
  ctx.fillRect(winX, winY, winW, winH);

  if (isFloatCutout) {
    drawTwoLayerStudioShadow(ctx, fgCanvas, artX, artY, artW, artH, shadowRgb, outMaxDim, 0.72);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(fgCanvas, artX, artY, artW, artH);

  // Directional soft shadow cast by the thick 8-ply mat opening onto the recessed artwork
  const lipDepth = Math.max(4, Math.round(outMaxDim * 0.0085));
  const topSh = ctx.createLinearGradient(winX, winY, winX, winY + lipDepth * 1.4);
  topSh.addColorStop(0, 'rgba(20, 18, 14, 0.20)');
  topSh.addColorStop(1, 'rgba(20, 18, 14, 0)');
  ctx.fillStyle = topSh;
  ctx.fillRect(winX, winY, winW, lipDepth * 1.4);

  const leftSh = ctx.createLinearGradient(winX, winY, winX + lipDepth * 1.05, winY);
  leftSh.addColorStop(0, 'rgba(20, 18, 14, 0.13)');
  leftSh.addColorStop(1, 'rgba(20, 18, 14, 0)');
  ctx.fillStyle = leftSh;
  ctx.fillRect(winX, winY, lipDepth * 1.05, winH);

  const rightSh = ctx.createLinearGradient(winX + winW, winY, winX + winW - lipDepth * 0.65, winY);
  rightSh.addColorStop(0, 'rgba(20, 18, 14, 0.06)');
  rightSh.addColorStop(1, 'rgba(20, 18, 14, 0)');
  ctx.fillStyle = rightSh;
  ctx.fillRect(winX + winW - lipDepth * 0.65, winY, lipDepth * 0.65, winH);

  ctx.restore();

  // 3. Authentic 45° beveled white archival mat core around the window opening
  const b = Math.max(2.5, Math.round(outMaxDim * 0.0044));
  const ox0 = winX - b;
  const oy0 = winY - b;
  const ox1 = winX + winW + b;
  const oy1 = winY + winH + b;
  const ix0 = winX;
  const iy0 = winY;
  const ix1 = winX + winW;
  const iy1 = winY + winH;

  const drawBevelQuad = (pts, fill) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.lineTo(pts[3][0], pts[3][1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  // Overhead light: top bevel in shadow, left softly shaded, right softly lit, bottom crisp white catch-light
  drawBevelQuad([[ox0, oy0], [ox1, oy0], [ix1, iy0], [ix0, iy0]], '#D6D2C9');
  drawBevelQuad([[ox0, oy0], [ix0, iy0], [ix0, iy1], [ox0, oy1]], '#E4E0D8');
  drawBevelQuad([[ox1, oy0], [ox1, oy1], [ix1, iy1], [ix1, iy0]], '#F7F5F0');
  drawBevelQuad([[ox0, oy1], [ix0, iy1], [ix1, iy1], [ox1, oy1]], '#FFFFFF');

  // Hairline crisp crease along outer bevel fold
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.075)';
  ctx.lineWidth = Math.max(1, outMaxDim / 1800);
  ctx.strokeRect(ox0 + 0.5, oy0 + 0.5, ox1 - ox0 - 1, oy1 - oy0 - 1);
  ctx.restore();
}

/**
 * Draws 4 true 45°-mitered molding rails around `(fx, fy, fw, fh)` with directional
 * cross-section profile lighting, oriented wood/gold grain texture, and interior rabbet shadow.
 */
function drawMiteredMoldingRails(ctx, fx, fy, fw, fh, r, { stopsBySide, textureKind = null, textureAlpha = 0.7, seamAlpha = 0.22 }) {
  const x0 = fx;
  const y0 = fy;
  const x1 = fx + fw;
  const y1 = fy + fh;
  const ix0 = fx + r;
  const iy0 = fy + r;
  const ix1 = fx + fw - r;
  const iy1 = fy + fh - r;

  const sides = [
    {
      name: 'top',
      poly: [[x0, y0], [x1, y0], [ix1, iy0], [ix0, iy0]],
      grad: [0, y0, 0, iy0],
      vertical: false,
    },
    {
      name: 'right',
      poly: [[x1, y0], [x1, y1], [ix1, iy1], [ix1, iy0]],
      grad: [x1, 0, ix1, 0],
      vertical: true,
    },
    {
      name: 'bottom',
      poly: [[x1, y1], [x0, y1], [ix0, iy1], [ix1, iy1]],
      grad: [0, y1, 0, iy1],
      vertical: false,
    },
    {
      name: 'left',
      poly: [[x0, y1], [x0, y0], [ix0, iy0], [ix0, iy1]],
      grad: [x0, 0, ix0, 0],
      vertical: true,
    },
  ];

  const texTile = textureKind ? getFrameTextureTile(textureKind) : null;

  for (const side of sides) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(side.poly[0][0], side.poly[0][1]);
    ctx.lineTo(side.poly[1][0], side.poly[1][1]);
    ctx.lineTo(side.poly[2][0], side.poly[2][1]);
    ctx.lineTo(side.poly[3][0], side.poly[3][1]);
    ctx.closePath();
    ctx.clip();

    const stops = stopsBySide[side.name] || stopsBySide.top;
    const g = ctx.createLinearGradient(side.grad[0], side.grad[1], side.grad[2], side.grad[3]);
    for (const [pos, col] of stops) g.addColorStop(pos, col);
    ctx.fillStyle = g;
    ctx.fillRect(x0 - 1, y0 - 1, fw + 2, fh + 2);

    // Orient procedural wood/gold texture cleanly parallel to each rail
    if (texTile) {
      ctx.save();
      ctx.globalAlpha = textureAlpha;
      const pat = ctx.createPattern(texTile, 'repeat');
      if (pat) {
        if (side.vertical) {
          ctx.translate(x0, y0);
          ctx.rotate(Math.PI / 2);
          ctx.fillStyle = pat;
          ctx.fillRect(0, -fw - 4, fh + 4, fw + 8);
        } else {
          ctx.translate(x0, y0);
          ctx.fillStyle = pat;
          ctx.fillRect(-4, -4, fw + 8, fh + 8);
        }
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // Subtle 45° miter join hairlines at the 4 corners (closes sub-pixel antialias seams & adds authentic craft)
  ctx.save();
  ctx.strokeStyle = `rgba(0, 0, 0, ${seamAlpha})`;
  ctx.lineWidth = Math.max(1, r * 0.018);
  const miters = [
    [x0, y0, ix0, iy0],
    [x1, y0, ix1, iy0],
    [x1, y1, ix1, iy1],
    [x0, y1, ix0, iy1],
  ];
  for (const [ax, ay, bx, by] of miters) {
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp outer edge contour & deep rabbet interior shadow cast onto the conservation mat
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.lineWidth = Math.max(1, r * 0.02);
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, fw - 1, fh - 1);
  ctx.restore();

  // Interior rabbet depth shadow falling inside the frame opening onto the mat board
  const inW = ix1 - ix0;
  const inH = iy1 - iy0;
  const rabDepth = Math.max(6, Math.round(r * 0.42));
  ctx.save();
  ctx.beginPath();
  ctx.rect(ix0, iy0, inW, inH);
  ctx.clip();

  const topR = ctx.createLinearGradient(ix0, iy0, ix0, iy0 + rabDepth * 1.4);
  topR.addColorStop(0, 'rgba(12, 10, 8, 0.34)');
  topR.addColorStop(0.45, 'rgba(12, 10, 8, 0.11)');
  topR.addColorStop(1, 'rgba(12, 10, 8, 0)');
  ctx.fillStyle = topR;
  ctx.fillRect(ix0, iy0, inW, rabDepth * 1.4);

  const leftR = ctx.createLinearGradient(ix0, iy0, ix0 + rabDepth * 1.05, iy0);
  leftR.addColorStop(0, 'rgba(12, 10, 8, 0.24)');
  leftR.addColorStop(0.5, 'rgba(12, 10, 8, 0.07)');
  leftR.addColorStop(1, 'rgba(12, 10, 8, 0)');
  ctx.fillStyle = leftR;
  ctx.fillRect(ix0, iy0, rabDepth * 1.05, inH);

  const rightR = ctx.createLinearGradient(ix1, iy0, ix1 - rabDepth * 0.7, iy0);
  rightR.addColorStop(0, 'rgba(12, 10, 8, 0.14)');
  rightR.addColorStop(1, 'rgba(12, 10, 8, 0)');
  ctx.fillStyle = rightR;
  ctx.fillRect(ix1 - rabDepth * 0.7, iy0, rabDepth * 0.7, inH);

  const botR = ctx.createLinearGradient(ix0, iy1, ix0, iy1 - rabDepth * 0.55);
  botR.addColorStop(0, 'rgba(12, 10, 8, 0.10)');
  botR.addColorStop(1, 'rgba(12, 10, 8, 0)');
  ctx.fillStyle = botR;
  ctx.fillRect(ix0, iy1 - rabDepth * 0.55, inW, rabDepth * 0.55);

  ctx.restore();
}

/**
 * Draws sculpted baroque relief ornaments (continuous gilded pearl bead liner, outer fluted
 * gadroons, 4 corner acanthus scroll cartouches, and 4 center-rail medallion crests) on top
 * of the mitered gilded rails for the `ornate-gold` museum frame.
 */
function drawOrnateGoldCarvings(ctx, fx, fy, fw, fh, r) {
  // 1. Continuous inner 3D gilded pearl / astragal bead liner
  const beadInset = r * 0.785;
  const bx0 = fx + beadInset;
  const by0 = fy + beadInset;
  const bx1 = fx + fw - beadInset;
  const by1 = fy + fh - beadInset;
  const beadR = Math.max(1.8, r * 0.068);
  const beadPitch = beadR * 2.55;

  const drawBead = (cx, cy) => {
    // Recessed dark patina under-shadow
    ctx.fillStyle = 'rgba(58, 38, 8, 0.62)';
    ctx.beginPath();
    ctx.arc(cx + beadR * 0.22, cy + beadR * 0.28, beadR * 1.02, 0, Math.PI * 2);
    ctx.fill();
    // Burnished gold pearl body
    const bg = ctx.createRadialGradient(cx - beadR * 0.35, cy - beadR * 0.35, beadR * 0.1, cx, cy, beadR);
    bg.addColorStop(0, '#FFF6C8');
    bg.addColorStop(0.45, '#E4BA57');
    bg.addColorStop(1, '#8D651D');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, beadR, 0, Math.PI * 2);
    ctx.fill();
  };

  const horizCount = Math.max(4, Math.floor((bx1 - bx0) / beadPitch));
  const hStep = (bx1 - bx0) / horizCount;
  for (let i = 0; i <= horizCount; i += 1) {
    const x = bx0 + i * hStep;
    drawBead(x, by0);
    drawBead(x, by1);
  }
  const vertCount = Math.max(4, Math.floor((by1 - by0) / beadPitch));
  const vStep = (by1 - by0) / vertCount;
  for (let i = 1; i < vertCount; i += 1) {
    const y = by0 + i * vStep;
    drawBead(bx0, y);
    drawBead(bx1, y);
  }

  // 2. Delicate fluted gadroon leaf ridges along the rolled outer ogee crest
  const fluteInset = r * 0.23;
  const fluteLen = r * 0.15;
  const flutePitch = Math.max(7, r * 0.26);
  const clearEnd = r * 1.65;

  const drawFluteTick = (cx, cy, vertical) => {
    ctx.save();
    ctx.translate(cx, cy);
    if (vertical) ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = 'rgba(72, 48, 12, 0.34)';
    ctx.lineWidth = Math.max(1.2, r * 0.036);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -fluteLen * 0.55);
    ctx.lineTo(0, fluteLen * 0.55);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 246, 198, 0.56)';
    ctx.lineWidth = Math.max(0.9, r * 0.022);
    ctx.beginPath();
    ctx.moveTo(-r * 0.024, -fluteLen * 0.45);
    ctx.lineTo(-r * 0.024, fluteLen * 0.45);
    ctx.stroke();
    ctx.restore();
  };

  const midX = fx + fw / 2;
  const midY = fy + fh / 2;
  const centerClear = r * 0.95;

  for (let x = fx + clearEnd; x <= fx + fw - clearEnd; x += flutePitch) {
    if (Math.abs(x - midX) < centerClear) continue;
    drawFluteTick(x, fy + fluteInset, false);
    drawFluteTick(x, fy + fh - fluteInset, false);
  }
  for (let y = fy + clearEnd; y <= fy + fh - clearEnd; y += flutePitch) {
    if (Math.abs(y - midY) < centerClear) continue;
    drawFluteTick(fx + fluteInset, y, true);
    drawFluteTick(fx + fw - fluteInset, y, true);
  }

  // Helper to paint a sculpted gold relief path with cast shadow, rich gold body, and champagne rim highlight
  const paintSculptedShape = (drawPathFn) => {
    ctx.save();
    ctx.translate(r * 0.028, r * 0.038);
    drawPathFn();
    ctx.fillStyle = 'rgba(54, 34, 6, 0.52)';
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawPathFn();
    const g = ctx.createLinearGradient(0, 0, r * 1.4, r * 1.4);
    g.addColorStop(0, '#FFF3BE');
    g.addColorStop(0.32, '#E6BC5A');
    g.addColorStop(0.7, '#BA8C2E');
    g.addColorStop(1, '#7D5817');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(78, 52, 12, 0.58)';
    ctx.lineWidth = Math.max(0.9, r * 0.02);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(-r * 0.012, -r * 0.014);
    drawPathFn();
    ctx.strokeStyle = 'rgba(255, 248, 212, 0.72)';
    ctx.lineWidth = Math.max(0.8, r * 0.018);
    ctx.stroke();
    ctx.restore();
  };

  // 3. Four sculpted baroque corner acanthus & scroll cartouches
  const drawCornerCartouche = (cx, cy, rotRad) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotRad);

    // Sweeping acanthus scroll petals extending symmetrically down both rails from the 45° miter
    const drawWing = (flip) => {
      ctx.save();
      if (flip) {
        ctx.scale(1, -1);
        ctx.rotate(-Math.PI / 2);
      }
      // Outer scrolled acanthus leaf hugging top rail
      paintSculptedShape(() => {
        ctx.beginPath();
        ctx.moveTo(r * 0.16, r * 0.16);
        ctx.bezierCurveTo(r * 0.52, r * 0.04, r * 1.15, r * 0.08, r * 1.56, r * 0.24);
        ctx.bezierCurveTo(r * 1.28, r * 0.44, r * 0.92, r * 0.46, r * 0.68, r * 0.56);
        ctx.bezierCurveTo(r * 0.58, r * 0.34, r * 0.36, r * 0.34, r * 0.16, r * 0.16);
        ctx.closePath();
      });
      // Delicate secondary baroque C-scroll curl along inner torus
      paintSculptedShape(() => {
        ctx.beginPath();
        ctx.moveTo(r * 0.62, r * 0.54);
        ctx.bezierCurveTo(r * 0.88, r * 0.48, r * 1.18, r * 0.56, r * 1.26, r * 0.66);
        ctx.bezierCurveTo(r * 1.04, r * 0.72, r * 0.82, r * 0.66, r * 0.62, r * 0.54);
        ctx.closePath();
      });
      ctx.restore();
    };

    drawWing(false);
    drawWing(true);

    // Central diagonal acanthus shell fan & cabochon medallion right across the 45° corner miter
    paintSculptedShape(() => {
      ctx.beginPath();
      ctx.moveTo(r * 0.12, r * 0.12);
      ctx.bezierCurveTo(r * 0.54, r * 0.06, r * 0.86, r * 0.28, r * 0.82, r * 0.82);
      ctx.bezierCurveTo(r * 0.28, r * 0.86, r * 0.06, r * 0.54, r * 0.12, r * 0.12);
      ctx.closePath();
    });

    // Raised gilded pearl jewel boss at corner crown
    const jx = r * 0.44;
    const jy = r * 0.44;
    const jr = r * 0.165;
    ctx.fillStyle = 'rgba(54, 34, 6, 0.52)';
    ctx.beginPath();
    ctx.arc(jx + r * 0.025, jy + r * 0.032, jr * 1.06, 0, Math.PI * 2);
    ctx.fill();

    const jg = ctx.createRadialGradient(jx - jr * 0.35, jy - jr * 0.35, jr * 0.1, jx, jy, jr);
    jg.addColorStop(0, '#FFFBE0');
    jg.addColorStop(0.45, '#ECC565');
    jg.addColorStop(1, '#8C631A');
    ctx.fillStyle = jg;
    ctx.beginPath();
    ctx.arc(jx, jy, jr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(72, 46, 10, 0.55)';
    ctx.lineWidth = Math.max(0.8, r * 0.018);
    ctx.stroke();

    ctx.restore();
  };

  drawCornerCartouche(fx, fy, 0);
  drawCornerCartouche(fx + fw, fy, Math.PI / 2);
  drawCornerCartouche(fx + fw, fy + fh, Math.PI);
  drawCornerCartouche(fx, fy + fh, -Math.PI / 2);

  // 4. Four carved baroque center-rail medallion crests (top, right, bottom, left)
  const drawCenterCrest = (cx, cy, rotRad) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotRad);
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      paintSculptedShape(() => {
        ctx.beginPath();
        ctx.moveTo(0, r * 0.14);
        ctx.bezierCurveTo(r * 0.34, r * 0.06, r * 0.68, r * 0.14, r * 0.86, r * 0.3);
        ctx.bezierCurveTo(r * 0.62, r * 0.48, r * 0.32, r * 0.52, 0, r * 0.62);
        ctx.closePath();
      });
      ctx.restore();
    }
    // Center oval rosette boss
    const cr = r * 0.14;
    const cg = ctx.createRadialGradient(-cr * 0.3, r * 0.32 - cr * 0.3, cr * 0.1, 0, r * 0.36, cr * 1.2);
    cg.addColorStop(0, '#FFFBE0');
    cg.addColorStop(0.5, '#E4BA58');
    cg.addColorStop(1, '#865E18');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.36, cr * 1.25, cr * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(72, 46, 10, 0.55)';
    ctx.lineWidth = Math.max(0.8, r * 0.018);
    ctx.stroke();
    ctx.restore();
  };

  if (fw > r * 4.4) {
    drawCenterCrest(midX, fy, 0);
    drawCenterCrest(midX, fy + fh, Math.PI);
  }
  if (fh > r * 4.4) {
    drawCenterCrest(fx + fw, midY, Math.PI / 2);
    drawCenterCrest(fx, midY, -Math.PI / 2);
  }
}

/**
 * Returns molding profile gradients & texture metadata for each mitered frame style.
 */
function getMoldingSpec(frameId) {
  if (frameId === 'natural-oak') {
    return {
      railRatio: 0.048,
      textureKind: 'oak',
      textureAlpha: 0.72,
      seamAlpha: 0.2,
      stopsBySide: {
        top: [
          [0, '#B58D5D'],
          [0.08, '#E6CCA2'],
          [0.24, '#D9B98B'],
          [0.78, '#CAA474'],
          [0.92, '#AF8858'],
          [1, '#85623A'],
        ],
        left: [
          [0, '#BC9464'],
          [0.08, '#E3C69A'],
          [0.24, '#D6B586'],
          [0.78, '#C6A06F'],
          [0.92, '#AA8353'],
          [1, '#7D5C36'],
        ],
        right: [
          [0, '#9E784B'],
          [0.08, '#CFAF80'],
          [0.24, '#C49F6E'],
          [0.78, '#B68F5E'],
          [0.92, '#9A7446'],
          [1, '#6E4F2C'],
        ],
        bottom: [
          [0, '#8D6A40'],
          [0.08, '#C29E6E'],
          [0.24, '#BA9564'],
          [0.78, '#AE8857'],
          [0.92, '#957043'],
          [1, '#684B2A'],
        ],
      },
    };
  }

  if (frameId === 'gallery-black') {
    return {
      railRatio: 0.04,
      textureKind: null,
      textureAlpha: 0,
      seamAlpha: 0.42,
      stopsBySide: {
        top: [
          [0, '#0C0C0E'],
          [0.08, '#3B3B42'],
          [0.22, '#242428'],
          [0.82, '#1A1A1E'],
          [0.93, '#101013'],
          [1, '#060608'],
        ],
        left: [
          [0, '#0E0E10'],
          [0.08, '#34343B'],
          [0.22, '#202024'],
          [0.82, '#18181B'],
          [0.93, '#0E0E11'],
          [1, '#050507'],
        ],
        right: [
          [0, '#09090B'],
          [0.08, '#28282E'],
          [0.22, '#1A1A1E'],
          [0.82, '#131316'],
          [0.93, '#0B0B0D'],
          [1, '#040406'],
        ],
        bottom: [
          [0, '#070709'],
          [0.08, '#232328'],
          [0.22, '#17171A'],
          [0.82, '#121215'],
          [0.93, '#09090B'],
          [1, '#040405'],
        ],
      },
    };
  }

  if (frameId === 'walnut-fillet') {
    return {
      railRatio: 0.056,
      textureKind: 'walnut',
      textureAlpha: 0.78,
      seamAlpha: 0.28,
      stopsBySide: {
        top: [
          [0, '#2A180D'],
          [0.08, '#6D492E'],
          [0.22, '#573720'],
          [0.58, '#462B18'],
          [0.74, '#321D0F'],
          // Gleaming metallic gold-leaf inner fillet lip
          [0.81, '#8D661F'],
          [0.86, '#F4DC8F'],
          [0.93, '#D5AC4E'],
          [1, '#704F14'],
        ],
        left: [
          [0, '#2C190E'],
          [0.08, '#66432A'],
          [0.22, '#51321D'],
          [0.58, '#422816'],
          [0.74, '#2E1B0E'],
          [0.81, '#88621D'],
          [0.86, '#EED484'],
          [0.93, '#CCA346'],
          [1, '#684912'],
        ],
        right: [
          [0, '#22130A'],
          [0.08, '#53351F'],
          [0.22, '#432917'],
          [0.58, '#362011'],
          [0.74, '#24140A'],
          [0.81, '#795618'],
          [0.86, '#DFC16E'],
          [0.93, '#BC9237'],
          [1, '#5D400F'],
        ],
        bottom: [
          [0, '#1D1008'],
          [0.08, '#4A2F1B'],
          [0.22, '#3C2414'],
          [0.58, '#311D0F'],
          [0.74, '#211209'],
          [0.81, '#725016'],
          [0.86, '#D5B562'],
          [0.93, '#B28830'],
          [1, '#563B0D'],
        ],
      },
    };
  }

  // Ornate Gilded Baroque Gold Leaf
  return {
    railRatio: 0.084,
    textureKind: 'gold',
    textureAlpha: 0.56,
    seamAlpha: 0.22,
    stopsBySide: {
      top: [
        [0, '#593E11'],
        [0.07, '#A77F2C'],
        [0.18, '#F6E29B'],
        [0.3, '#CFA442'],
        [0.41, '#6C4C15'],
        [0.5, '#A47D2B'],
        [0.6, '#F4DC8E'],
        [0.69, '#BE9234'],
        [0.75, '#664714'],
        [0.83, '#8E6820'],
        [0.9, '#FCE9A8'],
        [0.96, '#C59A3B'],
        [1, '#674814'],
      ],
      left: [
        [0, '#5C4012'],
        [0.07, '#A07929'],
        [0.18, '#F0DA8E'],
        [0.3, '#C79C3C'],
        [0.41, '#664814'],
        [0.5, '#9B7527'],
        [0.6, '#EED484'],
        [0.69, '#B68B30'],
        [0.75, '#614313'],
        [0.83, '#86621E'],
        [0.9, '#F4DF9B'],
        [0.96, '#BC9136'],
        [1, '#614312'],
      ],
      right: [
        [0, '#4B330D'],
        [0.07, '#8E6A22'],
        [0.18, '#DEC171'],
        [0.3, '#B3882E'],
        [0.41, '#583C10'],
        [0.5, '#8A6721'],
        [0.6, '#DFC372'],
        [0.69, '#A47B27'],
        [0.75, '#54390F'],
        [0.83, '#785719'],
        [0.9, '#E4CA7E'],
        [0.96, '#AA812C'],
        [1, '#543A0F'],
      ],
      bottom: [
        [0, '#452F0B'],
        [0.07, '#85621E'],
        [0.18, '#D5B664'],
        [0.3, '#AA802A'],
        [0.41, '#51370E'],
        [0.5, '#815F1D'],
        [0.6, '#D6B866'],
        [0.69, '#9C7423'],
        [0.75, '#4E350D'],
        [0.83, '#715116'],
        [0.9, '#DBBF72'],
        [0.96, '#A17927'],
        [1, '#4E350D'],
      ],
    },
  };
}

/**
 * Composites either an AI-isolated RGBA cutout (`mode: 'ai-cutout'`) or a full-bleed
 * rectangular artwork (`mode: 'museum-mat'`) onto a uniform museum cyclorama backdrop
 * with optional archival matte, border, or museum frame (`none` -> `ornate-gold`),
 * anti-clipping paper-sheet protection, texture-preserving flat-field lighting, and
 * physically grounded gallery shadows.
 */
export async function compositeArtworkOnBackdrop(
  source,
  {
    mode = 'ai-cutout',
    originalSource = null,
    crop = null,
    sourceAlreadyCropped = false,
    guideBoosted = false,
    sensitivity = 'high',
    backdrop = 'gallery',
    paperFlatness = 'natural',
    frame = 'none',
    autoBalance = true,
    rotate90 = 0,
    tilt = 0,
    trim = 0,
    shadow = true,
    fullMaxEdge = 2000,
    thumbMaxEdge = 640,
  } = {}
) {
  const img = await loadImageElement(source);
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  if (!nw || !nh) throw new Error('Image has zero dimensions.');

  const cleanCrop = normalizeCropRect(crop);
  const tiltDeg = clamp(Number(tilt) || 0, -12, 12);
  const trimPct = clamp(Number(trim) || 0, 0, 25);

  const work = sourceAlreadyCropped
    ? renderCroppedTransformedCanvas(img, { crop: null, rotate90, tilt: 0, trim: 0, maxEdge: fullMaxEdge })
    : renderCroppedTransformedCanvas(img, {
        crop: cleanCrop,
        rotate90,
        tilt: tiltDeg,
        trim: trimPct,
        maxEdge: fullMaxEdge,
      });
  const workW = work.width;
  const workH = work.height;
  const wctx = work.getContext('2d', { willReadFrequently: true });

  const cfg = getStudioBackdropConfig(backdrop);
  const flatnessId = getPaperFlatnessConfig(paperFlatness).id;
  const sensCfg = getCutoutSensitivityConfig(sensitivity);
  const frameCfg = getStudioFrameConfig(frame);
  const frameId = frameCfg.id;

  let effectiveMode = mode;
  let paperProtected = false;
  let protectionNote = '';
  let isPaperArtwork = mode === 'museum-mat';
  let fgCanvas = work;

  if (mode === 'ai-cutout') {
    // Compare BiRefNet cutout against untouched original photo (cropped & straightened identically) to prevent paper clipping
    let origWork = null;
    if (originalSource) {
      try {
        const origImg = await loadImageElement(originalSource);
        if (origImg.naturalWidth && origImg.naturalHeight) {
          origWork = renderCroppedTransformedCanvas(origImg, {
            crop: cleanCrop,
            rotate90,
            tilt: tiltDeg,
            trim: trimPct,
            targetW: workW,
            targetH: workH,
          });
        }
      } catch {
        origWork = null;
      }
    }

    if (origWork) {
      const oCtx = origWork.getContext('2d', { willReadFrequently: true });
      const oImgData = oCtx.getImageData(0, 0, workW, workH);
      const oData = oImgData.data;

      // When the AI received a contrast-boosted white-on-white guide image, transfer ONLY its alpha
      // mask onto the untouched original photo's true RGB so zero guide-boost discoloration leaks through!
      if (guideBoosted) {
        const cImgData = wctx.getImageData(0, 0, workW, workH);
        const cd = cImgData.data;
        for (let i = 0; i < cd.length; i += 4) {
          cd[i] = oData[i];
          cd[i + 1] = oData[i + 1];
          cd[i + 2] = oData[i + 2];
        }
        wctx.putImageData(cImgData, 0, 0);
      }

      const aScale = Math.min(1, 220 / Math.max(workW, workH));
      const aw = Math.max(24, Math.round(workW * aScale));
      const ah = Math.max(24, Math.round(workH * aScale));

      const aOrig = document.createElement('canvas');
      aOrig.width = aw;
      aOrig.height = ah;
      const aoCtx = aOrig.getContext('2d', { willReadFrequently: true });
      aoCtx.drawImage(origWork, 0, 0, aw, ah);

      const aCut = document.createElement('canvas');
      aCut.width = aw;
      aCut.height = ah;
      const acCtx = aCut.getContext('2d', { willReadFrequently: true });
      acCtx.drawImage(work, 0, 0, aw, ah);

      const heal = analyzeAndHealCutoutBuffers(
        aoCtx.getImageData(0, 0, aw, ah).data,
        acCtx.getImageData(0, 0, aw, ah).data,
        aw,
        ah,
        { sensitivity: sensCfg.id }
      );
      isPaperArtwork = Boolean(heal.isPaperArtwork);

      if (heal.action === 'full-paper') {
        effectiveMode = 'museum-mat';
        paperProtected = true;
        protectionNote = 'Kept full textured paper sheet intact (prevented paper clipping)';
        fgCanvas = origWork;
      } else if (heal.action === 'recovered-sheet' && heal.alphaMask) {
        const fullAlpha = upsampleMaskToAlpha(heal.alphaMask, aw, ah, workW, workH, { softRamp: true });
        for (let i = 0; i < fullAlpha.length; i += 1) {
          oData[i * 4 + 3] = fullAlpha[i];
        }
        oCtx.putImageData(oImgData, 0, 0);
        wctx.clearRect(0, 0, workW, workH);
        wctx.drawImage(origWork, 0, 0);
        paperProtected = true;
        protectionNote =
          heal.reason === 'white-on-white-sheet-recovered'
            ? `Isolated white paper sheet from white background (${sensCfg.shortLabel} sensitivity)`
            : 'Extracted intact textured paper sheet off table (prevented clipping)';
      } else {
        const cImgData = wctx.getImageData(0, 0, workW, workH);
        let modified = false;
        if (heal.action === 'holes-filled' && heal.fillMask) {
          const fullFill = upsampleMaskToAlpha(heal.fillMask, aw, ah, workW, workH, { softRamp: false });
          for (let i = 0; i < fullFill.length; i += 1) {
            if (fullFill[i] >= 128) {
              const p4 = i * 4;
              cImgData.data[p4] = oData[p4];
              cImgData.data[p4 + 1] = oData[p4 + 1];
              cImgData.data[p4 + 2] = oData[p4 + 2];
              cImgData.data[p4 + 3] = 255;
            }
          }
          modified = true;
        }
        if (sensCfg.alphaCut > 24 || sensCfg.haloTrim > 0) {
          tightenCutoutAlphaMatte(cImgData.data, oData, workW, workH, { sensitivity: sensCfg.id });
          modified = true;
        }
        if (modified) {
          wctx.putImageData(cImgData, 0, 0);
        }
      }
    }

    if (effectiveMode === 'ai-cutout') {
      const bbox = findAlphaBoundingBox(wctx, workW, workH, 24);
      if (!bbox.width || !bbox.height || bbox.coverage < 0.012) {
        const err = new Error('Background isolation could not find a clear subject — try Paper & Mat mode instead.');
        err.code = 'EMPTY_CUTOUT';
        throw err;
      }
      const cropped = document.createElement('canvas');
      cropped.width = bbox.width;
      cropped.height = bbox.height;
      const cctx = cropped.getContext('2d', { willReadFrequently: true });
      cctx.drawImage(work, bbox.minX, bbox.minY, bbox.width, bbox.height, 0, 0, bbox.width, bbox.height);
      fgCanvas = cropped;
    }
  }

  // Apply gentle texture-preserving flat-field illumination evening on paper works,
  // or soft-knee studio white-balance on dark paintings & 3D sculptures
  let lightingFlattened = false;
  if (autoBalance) {
    const fctx = fgCanvas.getContext('2d', { willReadFrequently: true });
    if (flatnessId !== 'off' && (effectiveMode === 'museum-mat' || isPaperArtwork || paperProtected)) {
      const fImgData = fctx.getImageData(0, 0, fgCanvas.width, fgCanvas.height);
      const flatRes = flattenPaperIlluminationData(fImgData.data, fgCanvas.width, fgCanvas.height, {
        backdropHex: cfg.swatch,
        flatness: flatnessId,
      });
      if (flatRes.applied) {
        fctx.putImageData(fImgData, 0, 0);
        lightingFlattened = true;
      } else {
        applyAutoStudioLevels(fctx, fgCanvas.width, fgCanvas.height, { preservePaperTexture: true });
      }
    } else if (flatnessId !== 'off') {
      applyAutoStudioLevels(fctx, fgCanvas.width, fgCanvas.height, { preservePaperTexture: true });
    }
  }

  // Compute balanced museum geometry for the chosen Matte / Border / Frame
  const fgW = fgCanvas.width;
  const fgH = fgCanvas.height;
  const fgMax = Math.max(fgW, fgH);
  const isFloatCutout = effectiveMode === 'ai-cutout' && !paperProtected;
  const isMoldedFrame =
    frameId === 'natural-oak' || frameId === 'gallery-black' || frameId === 'walnut-fillet' || frameId === 'ornate-gold';
  const moldingSpec = isMoldedFrame ? getMoldingSpec(frameId) : null;

  // Interior breathing space when float-mounting an isolated cutout inside a matte/frame window
  const floatPad = frameId !== 'none' && frameId !== 'archival-border' && isFloatCutout ? Math.round(fgMax * 0.055) : 0;
  const rawWinW = fgW + floatPad * 2;
  const rawWinH = fgH + floatPad * 2;

  let rawMatX = 0;
  let rawMatTop = 0;
  let rawMatBot = 0;
  let rawRail = 0;
  let wallPadX = Math.round(fgMax * (effectiveMode === 'museum-mat' ? 0.1 : 0.115));
  let wallPadTop = Math.round(fgMax * (effectiveMode === 'museum-mat' ? 0.095 : 0.105));
  let wallPadBot = Math.round(fgMax * (effectiveMode === 'museum-mat' ? 0.11 : 0.125));

  if (frameId === 'archival-border') {
    rawMatX = Math.round(fgMax * 0.052);
    rawMatTop = Math.round(fgMax * 0.05);
    rawMatBot = Math.round(fgMax * 0.056);
    wallPadX = Math.round(fgMax * 0.075);
    wallPadTop = Math.round(fgMax * 0.072);
    wallPadBot = Math.round(fgMax * 0.082);
  } else if (frameId === 'museum-matte') {
    rawMatX = Math.round(fgMax * 0.11);
    rawMatTop = Math.round(fgMax * 0.105);
    rawMatBot = Math.round(fgMax * 0.122);
    wallPadX = Math.round(fgMax * 0.082);
    wallPadTop = Math.round(fgMax * 0.078);
    wallPadBot = Math.round(fgMax * 0.09);
  } else if (isMoldedFrame && moldingSpec) {
    rawMatX = Math.round(fgMax * (frameId === 'ornate-gold' ? 0.092 : 0.105));
    rawMatTop = Math.round(fgMax * (frameId === 'ornate-gold' ? 0.09 : 0.1));
    rawMatBot = Math.round(fgMax * (frameId === 'ornate-gold' ? 0.102 : 0.115));
    rawRail = Math.max(12, Math.round(fgMax * moldingSpec.railRatio));
    wallPadX = Math.round(fgMax * 0.085);
    wallPadTop = Math.round(fgMax * 0.08);
    wallPadBot = Math.round(fgMax * 0.095);
  }

  const rawObjW = rawWinW + rawMatX * 2 + rawRail * 2;
  const rawObjH = rawWinH + rawMatTop + rawMatBot + rawRail * 2;
  let rawOutW = rawObjW + wallPadX * 2;
  let rawOutH = rawObjH + wallPadTop + wallPadBot;

  // Gently harmonize extreme tall/wide slivers so plates sit rhythmically together in the gallery wall
  const minAspect = 0.64;
  const maxAspect = 1.62;
  const curAspect = rawOutW / rawOutH;
  if (curAspect < minAspect) {
    rawOutW = Math.round(rawOutH * minAspect);
  } else if (curAspect > maxAspect) {
    rawOutH = Math.round(rawOutW / maxAspect);
  }

  const outScale = Math.min(1, fullMaxEdge / Math.max(rawOutW, rawOutH));
  const outW = Math.max(1, Math.round(rawOutW * outScale));
  const outH = Math.max(1, Math.round(rawOutH * outScale));
  const outMax = Math.max(outW, outH);

  const objW = Math.max(1, Math.round(rawObjW * outScale));
  const objH = Math.max(1, Math.round(rawObjH * outScale));
  const objX = Math.round((outW - objW) / 2);
  const objY = Math.round(Math.max(0, outH - objH) * 0.465);

  const railW = isMoldedFrame ? Math.max(8, Math.round(rawRail * outScale)) : 0;
  const matX = objX + railW;
  const matY = objY + railW;
  const matW = Math.max(1, objW - railW * 2);
  const matH = Math.max(1, objH - railW * 2);

  const scMatX = Math.round(rawMatX * outScale);
  const scMatTop = Math.round(rawMatTop * outScale);
  const scMatBot = Math.round(rawMatBot * outScale);
  const winX = matX + scMatX;
  const winY = matY + scMatTop;
  const winW = Math.max(1, matW - scMatX * 2);
  const winH = Math.max(1, matH - scMatTop - scMatBot);

  const drawW = Math.max(1, Math.round(fgW * outScale));
  const drawH = Math.max(1, Math.round(fgH * outScale));
  const drawX = winX + Math.round((winW - drawW) / 2);
  const drawY = winY + Math.round((winH - drawH) / 2);

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  paintStudioCyclorama(ctx, outW, outH, backdrop);

  if (frameId === 'none') {
    if (shadow) {
      drawTwoLayerStudioShadow(ctx, fgCanvas, drawX, drawY, drawW, drawH, cfg.shadowRgb, outMax);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(fgCanvas, drawX, drawY, drawW, drawH);

    // Ultra-subtle archival paper edge definition on rectangular Paper & Mat frames
    if (effectiveMode === 'museum-mat') {
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.06)';
      ctx.lineWidth = Math.max(1, Math.round(outMax / 1400));
      ctx.strokeRect(drawX + 0.5, drawY + 0.5, drawW - 1, drawH - 1);
      ctx.restore();
    }
  } else if (frameId === 'archival-border') {
    if (shadow) {
      drawTwoLayerStudioShadow(ctx, fgCanvas, drawX, drawY, drawW, drawH, cfg.shadowRgb, outMax, 0.88);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(fgCanvas, drawX, drawY, drawW, drawH);

    // Minimalist Swiss archival double-hairline exhibition plate border
    const lineW = Math.max(1.25, outMax / 950);
    const innerInset = Math.max(5, Math.round(outMax * 0.0085));
    ctx.save();
    ctx.strokeStyle = 'rgba(26, 24, 22, 0.72)';
    ctx.lineWidth = lineW;
    ctx.strokeRect(objX + 0.5, objY + 0.5, objW - 1, objH - 1);

    ctx.strokeStyle = 'rgba(26, 24, 22, 0.2)';
    ctx.lineWidth = Math.max(1, lineW * 0.65);
    ctx.strokeRect(
      objX + innerInset + 0.5,
      objY + innerInset + 0.5,
      Math.max(1, objW - innerInset * 2 - 1),
      Math.max(1, objH - innerInset * 2 - 1)
    );
    ctx.restore();
  } else if (frameId === 'museum-matte') {
    if (shadow) {
      drawRectWallShadow(ctx, matX, matY, matW, matH, cfg.shadowRgb, outMax, 0.92);
    }
    drawArchivalMatBoard(ctx, {
      matX,
      matY,
      matW,
      matH,
      winX,
      winY,
      winW,
      winH,
      fgCanvas,
      artX: drawX,
      artY: drawY,
      artW: drawW,
      artH: drawH,
      isFloatCutout,
      backdropId: cfg.id,
      shadowRgb: cfg.shadowRgb,
      outMaxDim: outMax,
    });
    // Crisp 8-ply conservation board outer paper edge
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.11)';
    ctx.lineWidth = Math.max(1, Math.round(outMax / 1300));
    ctx.strokeRect(matX + 0.5, matY + 0.5, matW - 1, matH - 1);
    ctx.restore();
  } else if (isMoldedFrame && moldingSpec) {
    if (shadow) {
      drawRectWallShadow(ctx, objX, objY, objW, objH, cfg.shadowRgb, outMax, frameId === 'ornate-gold' ? 1.22 : 1.08);
    }
    // 1. Archival beveled conservation mat & mounted artwork inside the frame opening
    drawArchivalMatBoard(ctx, {
      matX,
      matY,
      matW,
      matH,
      winX,
      winY,
      winW,
      winH,
      fgCanvas,
      artX: drawX,
      artY: drawY,
      artW: drawW,
      artH: drawH,
      isFloatCutout,
      backdropId: cfg.id,
      shadowRgb: cfg.shadowRgb,
      outMaxDim: outMax,
    });
    // 2. True 45° mitered molding rails + oriented wood/gold texture + interior rabbet shadow
    drawMiteredMoldingRails(ctx, objX, objY, objW, objH, railW, moldingSpec);
    // 3. Baroque carved gold ornaments (pearl liner, gadroons, corner acanthus scrolls & rail crests)
    if (frameId === 'ornate-gold') {
      drawOrnateGoldCarvings(ctx, objX, objY, objW, objH, railW);
    }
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
    backdrop: cfg.id,
    backdropMode: effectiveMode,
    requestedMode: mode,
    paperFlatness: flatnessId,
    cutoutSensitivity: sensCfg.id,
    frame: frameId,
    crop: cleanCrop,
    paperProtected,
    protectionNote,
    lightingFlattened,
  };
}

/**
 * Runs pixel-level Studio Polish (crop on original photo -> 90° rotate -> straighten tilt
 * & edge trim strictly within the crop -> optional auto white-balance & gallery levels).
 */
export async function runStudioPolishOnImage(
  source,
  { crop = null, autoBalance = true, rotate90 = 0, tilt = 0, trim = 0, fullMaxEdge = 2000, thumbMaxEdge = 640 } = {}
) {
  const img = await loadImageElement(source);
  const cleanCrop = normalizeCropRect(crop);
  const c = renderCroppedTransformedCanvas(img, {
    crop: cleanCrop,
    rotate90,
    tilt,
    trim,
    maxEdge: fullMaxEdge,
    fillWhite: true,
  });

  if (autoBalance) {
    const ctx = c.getContext('2d', { willReadFrequently: true });
    applyAutoStudioLevels(ctx, c.width, c.height, { preservePaperTexture: true });
  }

  const [fullRes, thumbRes] = await renderCanvasToBlobs(c, fullMaxEdge, thumbMaxEdge);
  return {
    fullBlob: fullRes.blob,
    thumbBlob: thumbRes.blob,
    dataUrl: fullRes.dataUrl,
    thumbDataUrl: thumbRes.dataUrl,
    width: fullRes.width,
    height: fullRes.height,
    canvas: c,
    crop: cleanCrop,
  };
}
