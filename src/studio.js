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
  { id: 'ai-cutout', label: 'AI Clean Cutout', desc: 'Removes tables, walls & clutter, then centers art on the uniform backdrop' },
  { id: 'museum-mat', label: 'Uniform Mat', desc: 'Keeps full-bleed paintings intact & mounts them evenly on the backdrop' },
];

export function getStudioBackdropConfig(id) {
  return STUDIO_BACKDROPS.find((b) => b.id === id) || STUDIO_BACKDROPS[0];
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
  return { preset, exposure, contrast, warmth, tilt, trim, autoPolished, backdrop, backdropMode };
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
    if (source instanceof HTMLImageElement) {
      if (source.complete && source.naturalWidth > 0) return resolve(source);
      img.src = source.src;
    } else if (source instanceof Blob) {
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
 * in-place on a Canvas 2D context (skips transparent alpha pixels cleanly).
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

  const hiAvg = (hiR + hiG + hiB) / 3;
  const targetHi = clamp(Math.max(hiAvg, 244), 232, 249);
  const wbGainR = clamp(1 + ((hiAvg / hiR) - 1) * 0.65, 0.86, 1.14);
  const wbGainG = clamp(1 + ((hiAvg / hiG) - 1) * 0.65, 0.86, 1.14);
  const wbGainB = clamp(1 + ((hiAvg / hiB) - 1) * 0.65, 0.86, 1.14);

  const blackFloor = Math.min(loR, loG, loB) * 0.55;
  const buildChannelLut = (wbGain) => {
    const lut = new Uint8ClampedArray(256);
    const span = Math.max(48, hiAvg - blackFloor);
    for (let v = 0; v < 256; v += 1) {
      let n = ((v - blackFloor) / span) * (targetHi / 255) * wbGain;
      n = clamp(n, 0, 1);
      const sCurve = n < 0.5 ? 0.5 * Math.pow(2 * n, 1.08) : 1 - 0.5 * Math.pow(2 * (1 - n), 1.08);
      lut[v] = Math.round(clamp(n * 0.55 + sCurve * 0.45, 0, 1) * 255);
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

/**
 * Paints a museum seamless cyclorama studio backdrop (vertical sweep + soft overhead key spotlight
 * + gentle perimeter falloff) so every artwork shares the exact same photographic environment.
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
 * with balanced archival margins, optional optical polish, and two-layer studio lighting shadows.
 */
export async function compositeArtworkOnBackdrop(
  source,
  {
    mode = 'ai-cutout',
    backdrop = 'gallery',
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

  const work = document.createElement('canvas');
  work.width = workW;
  work.height = workH;
  const wctx = work.getContext('2d', { willReadFrequently: true });

  const tiltDeg = clamp(Number(tilt) || 0, -12, 12);
  const trimPct = mode === 'museum-mat' ? clamp(Number(trim) || 0, 0, 25) : 0;
  const totalRad = (rotSteps * Math.PI) / 2 + (tiltDeg * Math.PI) / 180;
  const tiltRadAbs = (Math.abs(tiltDeg) * Math.PI) / 180;
  const aspectRatio = Math.max(workW / workH, workH / workW);
  const tiltScale =
    mode === 'museum-mat' && tiltDeg !== 0 ? Math.cos(tiltRadAbs) + Math.sin(tiltRadAbs) * aspectRatio : 1;
  const trimScale = trimPct > 0 ? 1 / (1 - trimPct / 100) : 1;
  const drawScale = fgScale * tiltScale * trimScale;

  wctx.save();
  wctx.translate(workW / 2, workH / 2);
  wctx.rotate(totalRad);
  wctx.scale(drawScale, drawScale);
  wctx.imageSmoothingEnabled = true;
  wctx.imageSmoothingQuality = 'high';
  wctx.drawImage(img, -nw / 2, -nh / 2, nw, nh);
  wctx.restore();

  let fgCanvas = work;
  if (mode === 'ai-cutout') {
    const bbox = findAlphaBoundingBox(wctx, workW, workH, 24);
    if (!bbox.width || !bbox.height || bbox.coverage < 0.012) {
      const err = new Error('Background isolation could not find a clear subject — try Uniform Mat mode instead.');
      err.code = 'EMPTY_CUTOUT';
      throw err;
    }
    const cropped = document.createElement('canvas');
    cropped.width = bbox.width;
    cropped.height = bbox.height;
    const cctx = cropped.getContext('2d', { willReadFrequently: true });
    cctx.drawImage(work, bbox.minX, bbox.minY, bbox.width, bbox.height, 0, 0, bbox.width, bbox.height);
    if (autoBalance) {
      applyAutoStudioLevels(cctx, cropped.width, cropped.height);
    }
    fgCanvas = cropped;
  } else if (autoBalance) {
    applyAutoStudioLevels(wctx, workW, workH);
  }

  // Compute balanced museum margins (slightly weighted bottom margin for optical hanging balance)
  const fgW = fgCanvas.width;
  const fgH = fgCanvas.height;
  const fgMax = Math.max(fgW, fgH);
  const padX = Math.round(fgMax * (mode === 'museum-mat' ? 0.1 : 0.115));
  const padTop = Math.round(fgMax * (mode === 'museum-mat' ? 0.095 : 0.105));
  const padBottom = Math.round(fgMax * (mode === 'museum-mat' ? 0.11 : 0.125));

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
  const cfg = paintStudioCyclorama(ctx, outW, outH, backdrop);

  if (shadow) {
    drawTwoLayerStudioShadow(ctx, fgCanvas, drawX, drawY, drawW, drawH, cfg.shadowRgb, Math.max(outW, outH));
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(fgCanvas, drawX, drawY, drawW, drawH);

  // Ultra-subtle archival paper edge definition on rectangular Uniform Mat frames
  if (mode === 'museum-mat') {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.065)';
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
    backdropMode: mode,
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
