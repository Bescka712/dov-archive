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
  return { preset, exposure, contrast, warmth, tilt, trim, autoPolished };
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
  return new Promise((resolve, reject) => {
    let revokeUrl = null;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (revokeUrl) URL.revokeObjectURL(revokeUrl);
      resolve(img);
    };
    img.onerror = () => {
      if (revokeUrl) URL.revokeObjectURL(revokeUrl);
      reject(new Error('Could not decode image for studio processing.'));
    };
    if (source instanceof Blob) {
      revokeUrl = URL.createObjectURL(source);
      img.src = revokeUrl;
    } else if (typeof source === 'string') {
      img.src = source;
    } else {
      reject(new Error('Unsupported image source.'));
    }
  });
}

/**
 * Applies fast, artwork-faithful Studio Auto White-Balance & Gallery Levels
 * in-place on a Canvas 2D context.
 * - Damped grey-world/highlight white balance (capped at ±14% per channel so
 *   deliberately colored paper or warm paintings retain their true pigment).
 * - Gentle 2nd–98.5th percentile levels lift so dim smartphone photos gain
 *   crisp studio clarity without clipping brush/crayon highlights.
 * - Subtle +7% vibrance lift focused on muted midtones.
 */
function applyAutoStudioLevels(ctx, width, height) {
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

  // Neutralize indoor warm/cool color casts gently using highlight balance (damped 65%, capped ±14%)
  const hiAvg = (hiR + hiG + hiB) / 3;
  const targetHi = clamp(Math.max(hiAvg, 244), 232, 249);
  const wbGainR = clamp(1 + ((hiAvg / hiR) - 1) * 0.65, 0.86, 1.14);
  const wbGainG = clamp(1 + ((hiAvg / hiG) - 1) * 0.65, 0.86, 1.14);
  const wbGainB = clamp(1 + ((hiAvg / hiB) - 1) * 0.65, 0.86, 1.14);

  // Damp black-point lift so pencil / soft shadows stay rich and natural
  const blackFloor = Math.min(loR, loG, loB) * 0.55;
  const buildChannelLut = (wbGain) => {
    const lut = new Uint8ClampedArray(256);
    const span = Math.max(48, hiAvg - blackFloor);
    for (let v = 0; v < 256; v += 1) {
      // Gentle levels + white-balance gain
      let n = ((v - blackFloor) / span) * (targetHi / 255) * wbGain;
      n = clamp(n, 0, 1);
      // Soft S-curve gallery micro-contrast (very subtle 0.08 strength)
      const sCurve = n < 0.5 ? 0.5 * Math.pow(2 * n, 1.08) : 1 - 0.5 * Math.pow(2 * (1 - n), 1.08);
      lut[v] = Math.round(clamp(n * 0.55 + sCurve * 0.45, 0, 1) * 255);
    }
    return lut;
  };

  const lutR = buildChannelLut(wbGainR);
  const lutG = buildChannelLut(wbGainG);
  const lutB = buildChannelLut(wbGainB);

  for (let i = 0; i < data.length; i += 4) {
    let r = lutR[data[i]];
    let g = lutG[data[i + 1]];
    let b = lutB[data[i + 2]];

    // Gentle vibrance boost (+8% on less-saturated pigments, zero clipping on pure primaries)
    const max = r > g ? (r > b ? r : b) : (g > b ? g : b);
    const min = r < g ? (r < b ? r : b) : (g < b ? g : b);
    if (max > 12) {
      const sat = (max - min) / max;
      const boost = 0.085 * (1 - sat * 0.75);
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
  return Promise.all([makeCopy(fullMaxEdge, 0.9), makeCopy(thumbMaxEdge, 0.84)]);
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
