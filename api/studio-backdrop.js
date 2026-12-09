import { verifyCuratorRequest } from './_auth.js';

const MAX_PROXY_IMAGE_BYTES = 4_200_000;

function getFalKey() {
  return (process.env.FAL_KEY || process.env.FAL_API_KEY || '').trim();
}

function isValidImageInput(raw) {
  const s = String(raw || '').trim();
  if (!s) return false;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[a-zA-Z0-9+/=\s]+$/i.test(s)) {
    return s.length <= 5_600_000;
  }
  try {
    const u = new URL(s);
    return u.protocol === 'https:' && u.hostname.includes('.');
  } catch {
    return false;
  }
}

function isAllowedFalMediaUrl(raw) {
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

async function callFalSegmentation(endpointId, input, falKey) {
  const res = await fetch(`https://fal.run/${endpointId}`, {
    method: 'POST',
    headers: {
      Authorization: `Key ${falKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(extractFalError(payload, `${endpointId} failed (HTTP ${res.status}).`));
    err.status = res.status;
    throw err;
  }
  const img = payload?.image || payload?.data?.image || null;
  if (!img?.url || !isAllowedFalMediaUrl(img.url)) {
    throw new Error(`${endpointId} did not return a valid cutout image URL.`);
  }
  return {
    cutoutUrl: img.url,
    width: img.width || null,
    height: img.height || null,
    model: endpointId,
  };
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

  // Fallback CORS-safe proxy for transparent cutout PNGs from fal.media
  if (req.method === 'GET') {
    const action = String(req.query?.action || '').trim();
    const targetUrl = String(req.query?.url || '').trim();
    if (action !== 'proxy' || !isAllowedFalMediaUrl(targetUrl)) {
      return res.status(400).json({ code: 'INVALID_CUTOUT_URL', error: 'Invalid cutout image URL.' });
    }
    try {
      const upstream = await fetch(targetUrl);
      if (!upstream.ok) {
        return res.status(upstream.status).json({ error: `Could not fetch cutout image (HTTP ${upstream.status}).` });
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.length > MAX_PROXY_IMAGE_BYTES) {
        return res.status(413).json({ code: 'CUTOUT_TOO_LARGE', error: 'Cutout PNG exceeded proxy response limit.' });
      }
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/png');
      res.setHeader('Content-Length', String(buf.length));
      return res.status(200).send(buf);
    } catch (err) {
      return res.status(502).json({ error: err?.message || 'Failed to proxy cutout image.' });
    }
  }

  const falKey = getFalKey();
  if (!falKey) {
    return res.status(503).json({
      code: 'MISSING_FAL_KEY',
      error:
        'AI Studio Backdrop requires FAL_KEY in Vercel Environment Variables. You can still use Uniform Museum Mat mode without an API key.',
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return res.status(400).json({ code: 'INVALID_JSON', error: 'Invalid JSON request body.' });
  }

  const imageUrl = String(body?.imageUrl || '').trim();
  if (!isValidImageInput(imageUrl)) {
    return res.status(400).json({
      code: 'INVALID_IMAGE_INPUT',
      error: 'Please provide a valid HTTPS image URL or resized JPEG/PNG data URI.',
    });
  }

  const rawSens = String(body?.sensitivity || 'high').trim().toLowerCase();
  const sensitivity = rawSens === 'standard' || rawSens === 'max' ? rawSens : 'high';

  // Build ordered segmentation cascade:
  // - Ultra ('max'): BiRefNet v2 Matting (2048x2048, trained specifically for faint low-contrast edges)
  //   -> BiRefNet v2 Heavy (2048x2048) -> Bria RMBG 2.0
  // - High / Standard: BiRefNet v2 Heavy (2048x2048) -> Bria RMBG 2.0
  const attempts =
    sensitivity === 'max'
      ? [
          {
            endpoint: 'fal-ai/birefnet/v2',
            input: {
              image_url: imageUrl,
              model: 'Matting',
              operating_resolution: '2048x2048',
              refine_foreground: true,
              output_format: 'png',
            },
          },
          {
            endpoint: 'fal-ai/birefnet/v2',
            input: {
              image_url: imageUrl,
              model: 'General Use (Heavy)',
              operating_resolution: '2048x2048',
              refine_foreground: true,
              output_format: 'png',
            },
          },
          {
            endpoint: 'fal-ai/bria/background/remove',
            input: { image_url: imageUrl },
          },
        ]
      : [
          {
            endpoint: 'fal-ai/birefnet/v2',
            input: {
              image_url: imageUrl,
              model: 'General Use (Heavy)',
              operating_resolution: '2048x2048',
              refine_foreground: true,
              output_format: 'png',
            },
          },
          {
            endpoint: 'fal-ai/bria/background/remove',
            input: { image_url: imageUrl },
          },
        ];

  let lastErr = null;
  for (const attempt of attempts) {
    try {
      const result = await callFalSegmentation(attempt.endpoint, attempt.input, falKey);
      return res.status(200).json({ ...result, sensitivity });
    } catch (err) {
      if (!lastErr) lastErr = err;
    }
  }

  const status = lastErr?.status >= 400 && lastErr?.status < 600 ? lastErr.status : 502;
  return res.status(status).json({
    code: 'FAL_CUTOUT_FAILED',
    error: lastErr?.message || 'Could not isolate artwork background.',
  });
}
