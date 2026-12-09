import { verifyCuratorRequest } from './_auth.js';

const ALLOWED_QUEUE_HOSTS = new Set(['queue.fal.run', 'queue.falrun.com']);
const MAX_PROXY_DOWNLOAD_BYTES = 4_200_000; // Vercel serverless HTTP response safety cap (<4.5 MB)
const STORAGE_BUCKET = 'artworks';

const MODEL_PRESETS = {
  'rodin-pro': {
    id: 'rodin-pro',
    label: 'Rodin 2.5 Pro',
    shortLabel: 'RODIN 2.5 PRO · 150K PBR',
    maxImages: 5,
    buildJob(urls) {
      const selected = sampleEvenlySpacedUrls(urls, 5);
      return {
        modelId: 'fal-ai/hyper3d/rodin/v2.5',
        inputCount: selected.length,
        input: {
          image_urls: selected,
          tier: 'Gen-2.5-High',
          quality_mesh_option: '150K Triangle',
          material: 'PBR',
          texture_mode: 'high',
          hd_texture: true,
          geometry_file_format: 'glb',
          enable_safety_checker: true,
        },
      };
    },
  },
  'rodin-ultra': {
    id: 'rodin-ultra',
    label: 'Rodin 2.5 Ultra',
    shortLabel: 'RODIN 2.5 ULTRA · 500K MICRO',
    maxImages: 5,
    buildJob(urls) {
      const selected = sampleEvenlySpacedUrls(urls, 5);
      return {
        modelId: 'fal-ai/hyper3d/rodin/v2.5',
        inputCount: selected.length,
        input: {
          image_urls: selected,
          tier: 'Gen-2.5-Extreme-High',
          is_micro: true,
          quality_mesh_option: '500K Triangle',
          material: 'PBR',
          texture_mode: 'high',
          hd_texture: true,
          geometry_file_format: 'glb',
          enable_safety_checker: true,
        },
      };
    },
  },
  'meshy-ultra': {
    id: 'meshy-ultra',
    label: 'Meshy 7.5 Multi',
    shortLabel: 'MESHY 7.5 · 250K · 4K PBR',
    maxImages: 4,
    buildJob(urls) {
      const selected = sampleEvenlySpacedUrls(urls, 4);
      const isMulti = selected.length >= 2;
      return {
        modelId: isMulti ? 'meshy/v7.5/multi-image-to-3d' : 'meshy/v7.5/image-to-3d',
        inputCount: selected.length,
        input: {
          ...(isMulti ? { image_urls: selected } : { image_url: selected[0] }),
          geometry_resolution: '2k',
          topology: 'triangle',
          should_remesh: true,
          target_polycount: 250000,
          symmetry_mode: 'off',
          should_texture: true,
          enable_pbr: true,
          texture_resolution: '4k',
          image_enhancement: false,
          target_formats: ['glb'],
          enable_safety_checker: true,
        },
      };
    },
  },
  'trellis-2': {
    id: 'trellis-2',
    label: 'Trellis 2 HD',
    shortLabel: 'TRELLIS 2 · 1536P · 4K PBR',
    maxImages: 1,
    buildJob(urls) {
      return {
        modelId: 'fal-ai/trellis-2',
        inputCount: 1,
        input: {
          image_url: urls[0],
          resolution: 1536,
          decimation_target: 300000,
          texture_size: 4096,
          remesh: true,
          remesh_project: 1,
          ss_sampling_steps: 20,
          shape_slat_sampling_steps: 20,
          tex_slat_sampling_steps: 20,
        },
      };
    },
  },
  'trellis-fast': {
    id: 'trellis-fast',
    label: 'Trellis Fast',
    shortLabel: 'TRELLIS MULTI · DRAFT',
    maxImages: 8,
    buildJob(urls) {
      const selected = sampleEvenlySpacedUrls(urls, 8);
      const isMulti = selected.length >= 2;
      return {
        modelId: isMulti ? 'fal-ai/trellis/multi' : 'fal-ai/trellis',
        inputCount: selected.length,
        input: isMulti
          ? {
              image_urls: selected,
              texture_size: 2048,
              mesh_simplify: 0.9,
              ss_sampling_steps: 20,
              slat_sampling_steps: 20,
              multiimage_algo: 'multidiffusion',
            }
          : {
              image_url: selected[0],
              texture_size: 2048,
              mesh_simplify: 0.9,
              ss_sampling_steps: 20,
              slat_sampling_steps: 20,
            },
      };
    },
  },
};

function sampleEvenlySpacedUrls(urls, maxCount) {
  if (!Array.isArray(urls) || urls.length <= maxCount) return urls.slice();
  if (maxCount <= 1) return [urls[0]];
  const out = [];
  const step = (urls.length - 1) / (maxCount - 1);
  const used = new Set();
  for (let i = 0; i < maxCount; i += 1) {
    const idx = Math.min(urls.length - 1, Math.round(i * step));
    if (!used.has(idx)) {
      used.add(idx);
      out.push(urls[idx]);
    }
  }
  return out;
}

function getFalKey() {
  return (process.env.FAL_KEY || process.env.FAL_API_KEY || '').trim();
}

function isAllowedFalQueueUrl(raw) {
  try {
    const u = new URL(String(raw || ''));
    return u.protocol === 'https:' && ALLOWED_QUEUE_HOSTS.has(u.hostname);
  } catch {
    return false;
  }
}

function isAllowedFalDownloadUrl(raw) {
  try {
    const u = new URL(String(raw || ''));
    if (u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    return (
      h === 'fal.media' ||
      h.endsWith('.fal.media') ||
      h === 'fal.ai' ||
      h.endsWith('.fal.ai') ||
      h === 'storage.googleapis.com'
    );
  } catch {
    return false;
  }
}

function isValidPublicImageUrl(raw) {
  try {
    const u = new URL(String(raw || ''));
    return u.protocol === 'https:' && u.hostname.includes('.');
  } catch {
    return false;
  }
}

function isSafeStorageId(raw) {
  return /^[a-zA-Z0-9_-]{4,80}$/.test(String(raw || ''));
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body.trim()) return JSON.parse(req.body);
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

function extractFalError(payload, fallback) {
  if (!payload || typeof payload !== 'object') return fallback;
  if (typeof payload.detail === 'string' && payload.detail) return payload.detail;
  if (Array.isArray(payload.detail) && payload.detail[0]?.msg) {
    const first = payload.detail[0];
    const loc = Array.isArray(first.loc) ? `${first.loc.join('.')}: ` : '';
    return `${loc}${first.msg}`;
  }
  if (typeof payload.error === 'string' && payload.error) return payload.error;
  if (typeof payload.message === 'string' && payload.message) return payload.message;
  return fallback;
}

function isGlbCandidate(fileObj) {
  if (!fileObj || typeof fileObj !== 'object' || !fileObj.url) return false;
  const u = String(fileObj.url).toLowerCase();
  const fn = String(fileObj.file_name || '').toLowerCase();
  const ct = String(fileObj.content_type || '').toLowerCase();
  return u.includes('.glb') || fn.endsWith('.glb') || ct.includes('gltf-binary');
}

function extractGlbMesh(resultData) {
  const root = resultData?.data && typeof resultData.data === 'object' ? resultData.data : resultData;
  if (!root || typeof root !== 'object') return null;

  const directCandidates = [
    root.model_glb,
    root.model_urls?.pbr_model,
    root.model_urls?.glb,
    root.model_mesh,
    ...(Array.isArray(root.model_meshes) ? root.model_meshes : []),
  ].filter(Boolean);

  // Prefer explicit .glb candidates first
  const glbMatch = directCandidates.find(isGlbCandidate);
  if (glbMatch) return glbMatch;

  // Otherwise fall back to the first file object with a valid URL
  return directCandidates.find((c) => typeof c?.url === 'string' && c.url) || null;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const auth = await verifyCuratorRequest(req);
  if (!auth.ok) {
    return res.status(auth.status).json({ code: auth.code, error: auth.error });
  }

  // Fallback proxy download for small .glb meshes (<4.2 MB)
  if (req.method === 'GET') {
    const action = String(req.query?.action || '').trim();
    const targetUrl = String(req.query?.url || '').trim();
    if (action !== 'download' || !isAllowedFalDownloadUrl(targetUrl)) {
      return res.status(400).json({ code: 'INVALID_DOWNLOAD_URL', error: 'Invalid 3D model download URL.' });
    }
    try {
      const upstream = await fetch(targetUrl);
      if (!upstream.ok) {
        return res.status(upstream.status).json({ error: `Could not download generated 3D model (HTTP ${upstream.status}).` });
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.length > MAX_PROXY_DOWNLOAD_BYTES) {
        return res.status(413).json({
          code: 'USE_PERSIST',
          error: 'High-fidelity GLB exceeds direct proxy response size; use action="persist".',
          fileSize: buf.length,
        });
      }
      res.setHeader('Content-Type', 'model/gltf-binary');
      res.setHeader('Content-Length', String(buf.length));
      return res.status(200).send(buf);
    } catch (err) {
      return res.status(502).json({ error: err?.message || 'Failed to proxy 3D model bytes.' });
    }
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return res.status(400).json({ code: 'INVALID_JSON', error: 'Invalid JSON request body.' });
  }

  const action = String(body?.action || '').trim();

  // 3. Server-to-server persist: download high-poly .glb from fal.media and upload straight to Supabase Storage
  // Bypasses Vercel's 4.5 MB serverless HTTP response limit and browser CORS completely!
  if (action === 'persist') {
    const modelUrl = String(body.modelUrl || '').trim();
    const artworkId = String(body.artworkId || '').trim();
    const rawYear = String(body.year || new Date().toISOString().slice(0, 4)).trim();
    const safeYear = /^\d{4}$/.test(rawYear) ? rawYear : new Date().toISOString().slice(0, 4);

    if (!isAllowedFalDownloadUrl(modelUrl)) {
      return res.status(400).json({ code: 'INVALID_DOWNLOAD_URL', error: 'Invalid generated 3D model URL.' });
    }
    if (!isSafeStorageId(artworkId)) {
      return res.status(400).json({ code: 'INVALID_ARTWORK_ID', error: 'Invalid artwork identifier.' });
    }

    try {
      const upstream = await fetch(modelUrl);
      if (!upstream.ok) {
        return res.status(502).json({
          code: 'FAL_DOWNLOAD_FAILED',
          error: `Could not fetch generated 3D model from fal.ai (HTTP ${upstream.status}).`,
        });
      }

      const buf = Buffer.from(await upstream.arrayBuffer());
      const stamp = Date.now().toString(36);
      const modelPath = `${safeYear}/${artworkId}-model-${stamp}.glb`;
      const encodedPath = modelPath.split('/').map(encodeURIComponent).join('/');

      const uploadRes = await fetch(`${auth.supabaseUrl}/storage/v1/object/${STORAGE_BUCKET}/${encodedPath}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${auth.token}`,
          apikey: auth.supabaseKey,
          'Content-Type': 'model/gltf-binary',
          'cache-control': '31536000',
          'x-upsert': 'false',
        },
        body: buf,
      });

      if (!uploadRes.ok) {
        const errText = await uploadRes.text().catch(() => '');
        let errMsg = errText;
        try {
          const parsed = JSON.parse(errText);
          errMsg = parsed?.message || parsed?.error || errText;
        } catch {
          // keep plain text
        }
        const isSizeError = uploadRes.status === 413 || /maximum allowed size|too large|size limit/i.test(errMsg);
        const isMimeError = /mime|type|not allowed/i.test(errMsg);
        return res.status(uploadRes.status >= 400 && uploadRes.status < 600 ? uploadRes.status : 502).json({
          code: isSizeError ? 'BUCKET_SIZE_LIMIT' : isMimeError ? 'BUCKET_MIME_BLOCKED' : 'SUPABASE_UPLOAD_FAILED',
          error: isSizeError
            ? `Generated high-poly .glb (${(buf.length / (1024 * 1024)).toFixed(1)} MB) exceeds your Supabase bucket file size limit.`
            : isMimeError
            ? 'Supabase storage bucket "artworks" needs model/gltf-binary enabled in allowed MIME types.'
            : errMsg || `Could not save 3D .glb model to Supabase Storage (HTTP ${uploadRes.status}).`,
          fileSize: buf.length,
        });
      }

      return res.status(200).json({
        path: modelPath,
        fileSize: buf.length,
        contentType: 'model/gltf-binary',
      });
    } catch (err) {
      return res.status(502).json({
        code: 'PERSIST_FAILED',
        error: err?.message || 'Could not transfer generated 3D model to Supabase Storage.',
      });
    }
  }

  const falKey = getFalKey();
  if (!falKey) {
    return res.status(503).json({
      code: 'MISSING_FAL_KEY',
      error:
        '3D reconstruction requires FAL_KEY in Vercel Environment Variables. Create an API key at fal.ai/dashboard/keys, add FAL_KEY in Vercel → Settings → Environment Variables, and redeploy.',
    });
  }

  // 1. Submit async 3D reconstruction job to fal.ai Queue API
  if (action === 'start') {
    const rawUrls = Array.isArray(body.imageUrls) ? body.imageUrls : [];
    const imageUrls = [...new Set(rawUrls.filter(isValidPublicImageUrl))].slice(0, 12);
    if (!imageUrls.length) {
      return res.status(400).json({
        code: 'NO_PUBLIC_IMAGES',
        error: 'At least one publicly hosted HTTPS artwork photo is required to reconstruct a 3D model.',
      });
    }

    const qualityKey = String(body.quality || 'rodin-pro').trim();
    const preset = MODEL_PRESETS[qualityKey] || MODEL_PRESETS['rodin-pro'];
    const { modelId, inputCount, input: falInput } = preset.buildJob(imageUrls);

    try {
      const submitRes = await fetch(`https://queue.fal.run/${modelId}`, {
        method: 'POST',
        headers: {
          Authorization: `Key ${falKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(falInput),
      });

      const payload = await submitRes.json().catch(() => ({}));
      if (!submitRes.ok) {
        return res.status(submitRes.status >= 400 && submitRes.status < 600 ? submitRes.status : 502).json({
          code: 'FAL_SUBMIT_FAILED',
          error: extractFalError(payload, `fal.ai rejected the 3D job (HTTP ${submitRes.status}).`),
        });
      }

      if (!payload.request_id || !payload.status_url || !payload.response_url) {
        return res.status(502).json({
          code: 'FAL_UNEXPECTED_RESPONSE',
          error: 'fal.ai queue did not return request_id, status_url, and response_url.',
        });
      }

      return res.status(200).json({
        requestId: payload.request_id,
        statusUrl: payload.status_url,
        responseUrl: payload.response_url,
        modelId,
        quality: preset.id,
        qualityLabel: preset.shortLabel,
        engineLabel: preset.label,
        inputCount,
      });
    } catch (err) {
      return res.status(502).json({
        code: 'FAL_NETWORK_ERROR',
        error: err?.message || 'Could not reach fal.ai queue service.',
      });
    }
  }

  // 2. Poll job status and fetch resulting GLB URL once COMPLETED
  if (action === 'status') {
    const statusUrl = String(body.statusUrl || '').trim();
    const responseUrl = String(body.responseUrl || '').trim();

    if (!isAllowedFalQueueUrl(statusUrl) || !isAllowedFalQueueUrl(responseUrl)) {
      return res.status(400).json({ code: 'INVALID_QUEUE_URL', error: 'Invalid fal.ai queue status URL.' });
    }

    try {
      const stRes = await fetch(statusUrl, {
        headers: { Authorization: `Key ${falKey}` },
      });
      const stData = await stRes.json().catch(() => ({}));

      if (!stRes.ok) {
        return res.status(stRes.status >= 400 && stRes.status < 600 ? stRes.status : 502).json({
          code: 'FAL_STATUS_FAILED',
          error: extractFalError(stData, `Could not check 3D job status (HTTP ${stRes.status}).`),
        });
      }

      const status = String(stData.status || 'IN_PROGRESS').toUpperCase();
      if (status !== 'COMPLETED') {
        return res.status(200).json({
          status,
          queuePosition: typeof stData.queue_position === 'number' ? stData.queue_position : null,
        });
      }

      if (stData.error) {
        return res.status(200).json({
          status: 'FAILED',
          error: String(stData.error),
        });
      }

      // Fetch completed model payload
      const resultRes = await fetch(responseUrl, {
        headers: { Authorization: `Key ${falKey}` },
      });
      const resultData = await resultRes.json().catch(() => ({}));
      if (!resultRes.ok) {
        return res.status(200).json({
          status: 'FAILED',
          error: extractFalError(resultData, `3D generation failed (HTTP ${resultRes.status}).`),
        });
      }

      const mesh = extractGlbMesh(resultData);
      const modelUrl = mesh?.url || '';
      if (!modelUrl || !isAllowedFalDownloadUrl(modelUrl)) {
        return res.status(200).json({
          status: 'FAILED',
          error: 'fal.ai completed the job but did not return a valid GLB mesh URL.',
        });
      }

      return res.status(200).json({
        status: 'COMPLETED',
        modelUrl,
        fileName: mesh?.file_name || 'model.glb',
        fileSize: mesh?.file_size || null,
      });
    } catch (err) {
      return res.status(502).json({
        code: 'FAL_POLL_ERROR',
        error: err?.message || 'Error checking 3D generation status.',
      });
    }
  }

  return res.status(400).json({ code: 'UNKNOWN_ACTION', error: 'Unknown action. Expected "start", "status", or "persist".' });
}
