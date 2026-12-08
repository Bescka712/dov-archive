import { getGoogleDriveApiKey, isValidDriveId, verifyCuratorRequest } from './_auth.js';

const MAX_VERCEL_PAYLOAD_BYTES = 4_000_000;

async function fetchSizedRender(fileId, apiKey, targetSize) {
  const metaParams = new URLSearchParams({
    fields: 'thumbnailLink,mimeType',
    supportsAllDrives: 'true',
    key: apiKey,
  });
  const metaRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?${metaParams.toString()}`);
  if (!metaRes.ok) return null;
  const meta = await metaRes.json();
  if (!meta.thumbnailLink) return null;

  const sizedUrl = meta.thumbnailLink.replace(/=s\d+.*$/, targetSize);
  const imgRes = await fetch(sizedUrl);
  if (!imgRes.ok) return null;

  const buf = Buffer.from(await imgRes.arrayBuffer());
  return {
    buf,
    contentType: imgRes.headers.get('content-type') || 'image/jpeg',
  };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const auth = await verifyCuratorRequest(req);
  if (!auth.ok) {
    return res.status(auth.status).json({ code: auth.code, error: auth.error });
  }

  const apiKey = getGoogleDriveApiKey();
  if (!apiKey) {
    return res.status(503).json({
      code: 'MISSING_DRIVE_KEY',
      error: 'Add GOOGLE_DRIVE_API_KEY in Vercel Environment Variables.',
    });
  }

  const fileId = String(req.query?.fileId || '').trim();
  const mode = String(req.query?.mode || 'media'); // 'media' | 'thumb' | 'jpeg'
  if (!isValidDriveId(fileId)) {
    return res.status(400).json({ error: 'Invalid Google Drive file ID.' });
  }

  try {
    if (mode === 'thumb' || mode === 'jpeg') {
      const targetSize = mode === 'jpeg' ? '=s2048' : '=s420';
      const rendered = await fetchSizedRender(fileId, apiKey, targetSize);
      if (rendered) {
        res.setHeader('Content-Type', rendered.contentType);
        res.setHeader('Cache-Control', 'private, max-age=3600');
        return res.status(200).send(rendered.buf);
      }
      // Fall through to full media download if thumbnail unavailable
    }

    const mediaParams = new URLSearchParams({
      alt: 'media',
      supportsAllDrives: 'true',
      key: apiKey,
    });
    const mediaRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?${mediaParams.toString()}`);
    if (!mediaRes.ok) {
      return res.status(mediaRes.status).json({ error: `Google Drive download failed (HTTP ${mediaRes.status}).` });
    }

    const declaredSize = Number(mediaRes.headers.get('content-length') || 0);
    if (declaredSize > MAX_VERCEL_PAYLOAD_BYTES) {
      const rendered = await fetchSizedRender(fileId, apiKey, '=s2048');
      if (rendered) {
        res.setHeader('Content-Type', rendered.contentType);
        res.setHeader('X-Drive-Render', 's2048');
        res.setHeader('Cache-Control', 'private, max-age=300');
        return res.status(200).send(rendered.buf);
      }
    }

    const buf = Buffer.from(await mediaRes.arrayBuffer());
    if (buf.byteLength > MAX_VERCEL_PAYLOAD_BYTES) {
      const rendered = await fetchSizedRender(fileId, apiKey, '=s2048');
      if (rendered) {
        res.setHeader('Content-Type', rendered.contentType);
        res.setHeader('X-Drive-Render', 's2048');
        res.setHeader('Cache-Control', 'private, max-age=300');
        return res.status(200).send(rendered.buf);
      }
    }

    res.setHeader('Content-Type', mediaRes.headers.get('content-type') || 'application/octet-stream');
    res.setHeader('Cache-Control', 'private, max-age=300');
    return res.status(200).send(buf);
  } catch (err) {
    return res.status(502).json({ error: err?.message || 'Failed to download file from Google Drive.' });
  }
}
