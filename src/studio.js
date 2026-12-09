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
  return { preset, exposure, contrast, warmth, tilt, trim, autoPolished, backdrop, backdropMode, paperFlatness };
}

export function hasCustomStudioSettings(raw) {
  if (!raw || typeof raw !== 'object') return false;
  const n = normalizeStudioSettings(raw);
  return n.preset !== 'museum' || n.exposure !== 0 || n.contrast !== 0 || n.warmth !== 0 || n.tilt !== 0 || n.trim !== 0;
}

/**
 * Computes inline CSS style string (`filter` + optional straighten/trim `transform`)
 * for an artwork image element so every view renders consistent museum polish.
 */
export function getStudioImageStyle(rawStudio) {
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

  // Straighten tilt + tight edge trim crop (auto-scales to avoid corner triangles)
  let transformCss = '';
  if (s.tilt !== 0 || s.trim > 0) {
    const rad = (Math.abs(s.tilt) * Math.PI) / 180;
    const tiltScale = 1 + Math.sin(rad) * 1.48;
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
 * Compares an AI cutout RGBA buffer against the untouched original photo to detect
 * paper-eating/clipping artifacts (such as erasing parts of white textured paper around
 * marker strokes while leaving jagged paper scraps) and returns a safe recovery plan.
 */
export function analyzeAndHealCutoutBuffers(origData, cutData, width, height) {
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

  const diagnostics = {
    origBorderPaperFrac,
    nonPaperBorderFrac,
    bboxFillRatio,
    keptPaperFrac,
    erasedPaperFrac,
    erasedInteriorPaperFrac,
    erasedInteriorDistinctPaperFrac,
    significantComponents,
    edgeTouchSides,
    sameColorPaperOverlap,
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

  // Case 2: Photo is framed directly on a textured paper sheet and BiRefNet clipped or chewed into the paper
  const paperClipSignal =
    (significantComponents >= 2 && erasedPaperFrac >= 0.1) ||
    (sameColorPaperOverlap && (bboxFillRatio < 0.88 || erasedPaperFrac >= 0.08)) ||
    (edgeTouchSides >= 1 && erasedPaperFrac >= 0.12) ||
    (bboxFillRatio < 0.56 && erasedPaperFrac >= 0.16);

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
    }
    return {
      action: 'full-paper',
      alphaMask: null,
      reason: 'paper-sheet-protected',
      isPaperArtwork: true,
      diagnostics,
    };
  }

  // Case 3: Clean cutout (3D sculpture or clean paper sheet) — still heal spurious enclosed paper holes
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
 * Prepares a File, Blob, data URL, or public HTTPS URL for /api/studio-backdrop:
 * - Public HTTPS URLs are passed straight through.
 * - Local files/data URLs are resized to <=1600px JPEG Data URI (~250-600 KB) for fast API transfer.
 */
export async function prepareImageForBackdropApi(source, maxEdge = 1600) {
  if (typeof source === 'string' && /^https:\/\//i.test(source.trim())) {
    return source.trim();
  }
  const img = await loadImageElement(source);
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  if (!nw || !nh) throw new Error('Image has zero dimensions.');
  const scale = Math.min(1, maxEdge / Math.max(nw, nh));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(nw * scale));
  c.height = Math.max(1, Math.round(nh * scale));
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.9);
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
function drawTwoLayerStudioShadow(ctx, fgCanvas, drawX, drawY, drawW, drawH, shadowRgb, outMaxDim) {
  const offscreenShift = Math.max(outMaxDim * 2, 4096);

  // Pass 1: Soft ambient studio lift shadow
  ctx.save();
  ctx.shadowColor = `rgba(${shadowRgb}, 0.16)`;
  ctx.shadowBlur = Math.max(8, Math.round(outMaxDim * 0.036));
  ctx.shadowOffsetX = offscreenShift;
  ctx.shadowOffsetY = Math.max(4, Math.round(outMaxDim * 0.017));
  ctx.drawImage(fgCanvas, drawX - offscreenShift, drawY, drawW, drawH);
  ctx.restore();

  // Pass 2: Tight lower contact shadow to anchor piece in gallery light
  ctx.save();
  ctx.shadowColor = `rgba(${shadowRgb}, 0.12)`;
  ctx.shadowBlur = Math.max(3, Math.round(outMaxDim * 0.011));
  ctx.shadowOffsetX = offscreenShift;
  ctx.shadowOffsetY = Math.max(2, Math.round(outMaxDim * 0.005));
  ctx.drawImage(fgCanvas, drawX - offscreenShift, drawY, drawW, drawH);
  ctx.restore();
}

/**
 * Composites either an AI-isolated RGBA cutout (`mode: 'ai-cutout'`) or a full-bleed
 * rectangular artwork (`mode: 'museum-mat'`) onto a uniform museum cyclorama backdrop
 * with balanced archival margins, anti-clipping paper-sheet protection, texture-preserving
 * flat-field illumination evening, and two-layer studio lighting shadows.
 */
export async function compositeArtworkOnBackdrop(
  source,
  {
    mode = 'ai-cutout',
    originalSource = null,
    backdrop = 'gallery',
    paperFlatness = 'natural',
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

  const rotSteps = ((Math.round(rotate90 / 90) % 4) + 4) % 4;
  const swapped = rotSteps % 2 === 1;
  const baseW = swapped ? nh : nw;
  const baseH = swapped ? nw : nh;
  const fgScale = Math.min(1, fullMaxEdge / Math.max(baseW, baseH));
  const workW = Math.max(1, Math.round(baseW * fgScale));
  const workH = Math.max(1, Math.round(baseH * fgScale));

  const tiltDeg = clamp(Number(tilt) || 0, -12, 12);
  const trimPct = mode === 'museum-mat' ? clamp(Number(trim) || 0, 0, 25) : 0;
  const work = renderAlignedLayer(img, workW, workH, rotSteps, mode === 'museum-mat' ? tiltDeg : 0, trimPct);
  const wctx = work.getContext('2d', { willReadFrequently: true });

  const cfg = getStudioBackdropConfig(backdrop);
  const flatnessId = getPaperFlatnessConfig(paperFlatness).id;

  let effectiveMode = mode;
  let paperProtected = false;
  let protectionNote = '';
  let isPaperArtwork = mode === 'museum-mat';
  let fgCanvas = work;

  if (mode === 'ai-cutout') {
    // Compare BiRefNet cutout against untouched original photo to prevent jagged paper clipping
    let origWork = null;
    if (originalSource) {
      try {
        const origImg = await loadImageElement(originalSource);
        if (origImg.naturalWidth && origImg.naturalHeight) {
          origWork = renderAlignedLayer(origImg, workW, workH, rotSteps, 0, 0);
        }
      } catch {
        origWork = null;
      }
    }

    if (origWork) {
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
        ah
      );
      isPaperArtwork = Boolean(heal.isPaperArtwork);

      if (heal.action === 'full-paper') {
        effectiveMode = 'museum-mat';
        paperProtected = true;
        protectionNote = 'Kept full textured paper sheet intact (prevented paper clipping)';
        fgCanvas = origWork;
      } else if (heal.action === 'recovered-sheet' && heal.alphaMask) {
        const fullAlpha = upsampleMaskToAlpha(heal.alphaMask, aw, ah, workW, workH, { softRamp: true });
        const oCtx = origWork.getContext('2d', { willReadFrequently: true });
        const oImgData = oCtx.getImageData(0, 0, workW, workH);
        for (let i = 0; i < fullAlpha.length; i += 1) {
          oImgData.data[i * 4 + 3] = fullAlpha[i];
        }
        oCtx.putImageData(oImgData, 0, 0);
        wctx.clearRect(0, 0, workW, workH);
        wctx.drawImage(origWork, 0, 0);
        paperProtected = true;
        protectionNote = 'Extracted intact textured paper sheet off table (prevented clipping)';
      } else if (heal.action === 'holes-filled' && heal.fillMask) {
        const fullFill = upsampleMaskToAlpha(heal.fillMask, aw, ah, workW, workH, { softRamp: false });
        const cImgData = wctx.getImageData(0, 0, workW, workH);
        const oData = origWork.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, workW, workH).data;
        for (let i = 0; i < fullFill.length; i += 1) {
          if (fullFill[i] >= 128) {
            const p4 = i * 4;
            cImgData.data[p4] = oData[p4];
            cImgData.data[p4 + 1] = oData[p4 + 1];
            cImgData.data[p4 + 2] = oData[p4 + 2];
            cImgData.data[p4 + 3] = 255;
          }
        }
        wctx.putImageData(cImgData, 0, 0);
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

  // Compute balanced museum margins (slightly weighted bottom margin for optical hanging balance)
  const fgW = fgCanvas.width;
  const fgH = fgCanvas.height;
  const fgMax = Math.max(fgW, fgH);
  const padX = Math.round(fgMax * (effectiveMode === 'museum-mat' ? 0.1 : 0.115));
  const padTop = Math.round(fgMax * (effectiveMode === 'museum-mat' ? 0.095 : 0.105));
  const padBottom = Math.round(fgMax * (effectiveMode === 'museum-mat' ? 0.11 : 0.125));

  let rawOutW = fgW + padX * 2;
  let rawOutH = fgH + padTop + padBottom;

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
  const drawW = Math.max(1, Math.round(fgW * outScale));
  const drawH = Math.max(1, Math.round(fgH * outScale));
  const drawX = Math.round((outW - drawW) / 2);
  // Vertically center with subtle museum optical lift (~48% down instead of 50%)
  const extraY = Math.max(0, outH - drawH);
  const drawY = Math.round(extraY * 0.465);

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  paintStudioCyclorama(ctx, outW, outH, backdrop);

  if (shadow) {
    drawTwoLayerStudioShadow(ctx, fgCanvas, drawX, drawY, drawW, drawH, cfg.shadowRgb, Math.max(outW, outH));
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(fgCanvas, drawX, drawY, drawW, drawH);

  // Ultra-subtle archival paper edge definition on rectangular Paper & Mat frames
  if (effectiveMode === 'museum-mat') {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.06)';
    ctx.lineWidth = Math.max(1, Math.round(Math.max(outW, outH) / 1400));
    ctx.strokeRect(drawX + 0.5, drawY + 0.5, drawW - 1, drawH - 1);
    ctx.restore();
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
    paperProtected,
    protectionNote,
    lightingFlattened,
  };
}

/**
 * Runs pixel-level Studio Polish (auto white-balance + gallery levels + 90° rotate
 * + fine straighten tilt + edge trim crop) on a File, Blob, or CORS image URL.
 */
export async function runStudioPolishOnImage(
  source,
  { autoBalance = true, rotate90 = 0, tilt = 0, trim = 0, fullMaxEdge = 2000, thumbMaxEdge = 640 } = {}
) {
  const img = await loadImageElement(source);
  const nw = img.naturalWidth;
  const nh = img.naturalHeight;
  if (!nw || !nh) throw new Error('Image has zero dimensions.');

  const rotSteps = ((Math.round(rotate90 / 90) % 4) + 4) % 4;
  const swapped = rotSteps % 2 === 1;
  const baseW = swapped ? nh : nw;
  const baseH = swapped ? nw : nh;

  const scale = Math.min(1, fullMaxEdge / Math.max(baseW, baseH));
  const outW = Math.max(1, Math.round(baseW * scale));
  const outH = Math.max(1, Math.round(baseH * scale));

  const c = document.createElement('canvas');
  c.width = outW;
  c.height = outH;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, outW, outH);

  // Compute combined rotation + auto-fill scale for tilt & trim
  const tiltDeg = clamp(Number(tilt) || 0, -12, 12);
  const trimPct = clamp(Number(trim) || 0, 0, 25);
  const totalRad = (rotSteps * Math.PI) / 2 + (tiltDeg * Math.PI) / 180;
  const tiltRadAbs = (Math.abs(tiltDeg) * Math.PI) / 180;
  const aspectRatio = Math.max(outW / outH, outH / outW);
  const tiltScale = tiltDeg !== 0 ? Math.cos(tiltRadAbs) + Math.sin(tiltRadAbs) * aspectRatio : 1;
  const trimScale = trimPct > 0 ? 1 / (1 - trimPct / 100) : 1;
  const drawScale = scale * tiltScale * trimScale;

  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate(totalRad);
  ctx.scale(drawScale, drawScale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, -nw / 2, -nh / 2, nw, nh);
  ctx.restore();

  if (autoBalance) {
    applyAutoStudioLevels(ctx, outW, outH);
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
  };
}
