/**
 * Shared helpers for Vercel Serverless Functions (/api/drive-*):
 * - Sanitizes Supabase URL and verifies the caller's Supabase JWT against archive_curators
 * - Extracts & validates Google Drive folder/file IDs
 */

export function normalizeSupabaseUrl(raw) {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const dashMatch = trimmed.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  if (dashMatch) return `https://${dashMatch[1]}.supabase.co`;
  try {
    const u = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    return u.origin;
  } catch {
    return trimmed.replace(/\/+$/, '');
  }
}

export function extractDriveFolderId(input) {
  const s = String(input || '').trim();
  if (!s) return '';
  const urlMatch = s.match(/\/folders\/([a-zA-Z0-9_-]{10,120})/) || s.match(/[?&]id=([a-zA-Z0-9_-]{10,120})/);
  const candidate = urlMatch ? urlMatch[1] : s;
  return /^[a-zA-Z0-9_-]{10,120}$/.test(candidate) ? candidate : '';
}

export function isValidDriveId(id) {
  return /^[a-zA-Z0-9_-]{10,120}$/.test(String(id || ''));
}

export async function verifyCuratorRequest(req) {
  const supabaseUrl = normalizeSupabaseUrl(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL);
  const supabaseKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();

  if (!supabaseUrl || !supabaseKey) {
    return {
      ok: false,
      status: 503,
      code: 'MISSING_SUPABASE_ENV',
      error: 'Server is missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY environment variables.',
    };
  }

  const authHeader = req.headers.authorization || req.headers.Authorization || '';
  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return { ok: false, status: 401, code: 'UNAUTHORIZED', error: 'Curator sign-in required.' };
  }

  // Verify token belongs to an active Supabase user and passes archive_curators RLS
  const res = await fetch(`${supabaseUrl}/rest/v1/archive_curators?select=email&limit=1`, {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    return {
      ok: false,
      status: 401,
      code: 'AUTH_INVALID',
      error: 'Curator session could not be verified. Try signing out and back in.',
    };
  }

  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length === 0) {
    return {
      ok: false,
      status: 403,
      code: 'NOT_CURATOR',
      error: 'Signed-in account is not listed in archive_curators.',
    };
  }

  return { ok: true, email: rows[0].email, supabaseUrl, supabaseKey, token };
}

export function getGoogleDriveApiKey() {
  return (process.env.GOOGLE_DRIVE_API_KEY || '').trim();
}
