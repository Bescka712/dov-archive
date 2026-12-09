import { verifyCuratorRequest } from './_auth.js';

const ALLOWED_QUEUE_HOSTS = new Set(['queue.fal.run', 'queue.falrun.com']);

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
  if (Array.isArray(payload.detail) && payload.detail[0]?.msg) return payload.detail[0].msg;
  if (typeof payload.error === 'string' && payload.error) return payload.error;
  if (typeof payload.message === 'string' && payload.message) return payload.message;
  return fallback;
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

  // Proxy download of the generated .glb mesh (avoids browser CORS issues on fal.media)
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
      res.setHeader('Content-Type', 'model/gltf-binary');
      res.setHeader('Content-Length', String(buf.length));
      return res.status(200).send(buf);
    } catch (err) {
      return res.status(502).json({ error: err?.message || 'Failed to proxy 3D model bytes.' });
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

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return res.status(400).json({ code: 'INVALID_JSON', error: 'Invalid JSON request body.' });
  }

  const action = String(body?.action || '').trim();

  // 1. Submit async 3D reconstruction job to fal.ai Queue API
  if (action === 'start') {
    const rawUrls = Array.isArray(body.imageUrls) ? body.imageUrls : [];
    const imageUrls = [...new Set(rawUrls.filter(isValidPublicImageUrl))].slice(0, 8);
    if (!imageUrls.length) {
      return res.status(400).json({
        code: 'NO_PUBLIC_IMAGES',
        error: 'At least one publicly hosted HTTPS artwork photo is required to reconstruct a 3D model.',
      });
    }

    const isMulti = imageUrls.length >= 2;
    const modelId = isMulti ? 'fal-ai/trellis/multi' : 'fal-ai/trellis';
    const textureSize = body.textureSize === 1024 ? 1024 : 2048;
    const falInput = isMulti
      ? {
          image_urls: imageUrls,
          texture_size: textureSize,
          mesh_simplify: 0.95,
          multiimage_algo: 'multidiffusion',
        }
      : {
          image_url: imageUrls[0],
          texture_size: textureSize,
          mesh_simplify: 0.95,
        };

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
        inputCount: imageUrls.length,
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

      const mesh = resultData?.model_mesh || resultData?.data?.model_mesh || null;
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

  return res.status(400).json({ code: 'UNKNOWN_ACTION', error: 'Unknown action. Expected "start" or "status".' });
}
