import { extractDriveFolderId, getGoogleDriveApiKey, verifyCuratorRequest } from './_auth.js';

const DEFAULT_FOLDER_ID = '1WQDuf1rEeIbJRw84h0fdujcuGJM9329-';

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
      error: 'Add GOOGLE_DRIVE_API_KEY in Vercel → Settings → Environment Variables to enable Google Drive sync.',
    });
  }

  const rawFolder = req.query?.folderId || process.env.GOOGLE_DRIVE_FOLDER_ID || DEFAULT_FOLDER_ID;
  const folderId = extractDriveFolderId(rawFolder);
  if (!folderId) {
    return res.status(400).json({ error: 'Invalid Google Drive folder URL or ID.' });
  }

  try {
    const files = [];
    let pageToken = '';
    const fields =
      'nextPageToken,files(id,name,mimeType,size,createdTime,modifiedTime,description,imageMediaMetadata,thumbnailLink)';

    for (let page = 0; page < 5; page += 1) {
      const q = `'${folderId}' in parents and trashed = false and mimeType contains 'image/'`;
      const params = new URLSearchParams({
        q,
        fields,
        orderBy: 'modifiedTime desc',
        pageSize: '100',
        supportsAllDrives: 'true',
        includeItemsFromAllDrives: 'true',
        key: apiKey,
      });
      if (pageToken) params.set('pageToken', pageToken);

      const driveRes = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`);
      const payload = await driveRes.json().catch(() => ({}));

      if (!driveRes.ok) {
        const msg = payload?.error?.message || `Google Drive API returned HTTP ${driveRes.status}`;
        const hint =
          driveRes.status === 403 || driveRes.status === 404
            ? ' Make sure the folder is shared as "Anyone with the link → Viewer" and the Google Drive API is enabled for your API key.'
            : '';
        return res.status(driveRes.status === 404 ? 404 : 502).json({
          code: 'DRIVE_API_ERROR',
          error: `${msg}.${hint}`,
        });
      }

      for (const f of payload.files || []) {
        files.push({
          id: f.id,
          name: f.name,
          mimeType: f.mimeType || 'image/jpeg',
          size: Number(f.size) || 0,
          createdTime: f.createdTime || null,
          modifiedTime: f.modifiedTime || null,
          description: (f.description || '').trim(),
          imageMediaMetadata: f.imageMediaMetadata || null,
          hasThumbnail: Boolean(f.thumbnailLink),
        });
      }

      if (!payload.nextPageToken) break;
      pageToken = payload.nextPageToken;
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ folderId, count: files.length, files });
  } catch (err) {
    return res.status(502).json({ error: err?.message || 'Failed to reach Google Drive.' });
  }
}
