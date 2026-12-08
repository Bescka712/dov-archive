/**
 * Zero-dependency binary image metadata examiner & customizable Archival Taxonomy (ARC) engine.
 * Supports JPEG (EXIF TIFF IFD0/ExifIFD/GPS + XMP XML), PNG (IHDR/eXIf/tIME/tEXt/iTXt),
 * WebP (RIFF EXIF + XMP chunks), ISO-BMFF HEIC/HEIF/AVIF (embedded Exif / XMP scan),
 * filename date pattern parsing, file lastModified fallback, and dual-resolution Blob export.
 */

export const DEFAULT_AGE_CLASSES = [
  { code: 0, label: '000s', title: 'Infancy & Early Marks', range: 'Under 1 yr' },
  { code: 100, label: '100s', title: 'First Line & Grasp', range: 'Age 1' },
  { code: 200, label: '200s', title: 'Kinetic Scribble', range: 'Age 2' },
  { code: 300, label: '300s', title: 'Emerging Forms', range: 'Age 3' },
  { code: 400, label: '400s', title: 'Pre-Schematic & Worlds', range: 'Age 4' },
  { code: 500, label: '500s', title: 'Narrative & Invention', range: 'Age 5' },
  { code: 600, label: '600s', title: 'Architecture & Systems', range: 'Age 6' },
  { code: 700, label: '700s', title: 'Observation & Detail', range: 'Age 7' },
  { code: 800, label: '800s', title: 'Composition & Studies', range: 'Age 8' },
  { code: 900, label: '900s', title: 'Late Childhood & Experiments', range: 'Age 9+' },
];

export const DEFAULT_SUBJECT_DIVISIONS = [
  { code: '10', id: 'creatures', label: 'Creatures & Animals' },
  { code: '20', id: 'people', label: 'Family & People' },
  { code: '30', id: 'vehicles', label: 'Vehicles & Machines' },
  { code: '40', id: 'nature', label: 'Nature & Weather' },
  { code: '50', id: 'space', label: 'Space & Cosmos' },
  { code: '60', id: 'places', label: 'Places & Homes' },
  { code: '70', id: 'abstract', label: 'Abstract & Motion' },
  { code: '80', id: 'stories', label: 'Stories & Imaginary Worlds' },
  { code: '90', id: 'experiments', label: 'Experiments & Studies' },
  { code: '00', id: 'general', label: 'General & Unsorted' },
];

export const MEDIUM_OPTIONS = [
  'Crayon & Wax',
  'Marker & Ink',
  'Pencil & Graphite',
  'Watercolor',
  'Tempera & Acrylic',
  'Collage & Cut Paper',
  'Pastel & Chalk',
  'Clay & 3D Object',
  'Mixed & Experimental',
];

export const DEFAULT_DRIVE_FOLDER_ID = '1WQDuf1rEeIbJRw84h0fdujcuGJM9329-';

export function extractDriveFolderId(input) {
  const s = String(input || '').trim();
  if (!s) return '';
  const urlMatch = s.match(/\/folders\/([a-zA-Z0-9_-]{10,120})/) || s.match(/[?&]id=([a-zA-Z0-9_-]{10,120})/);
  const candidate = urlMatch ? urlMatch[1] : s;
  return /^[a-zA-Z0-9_-]{10,120}$/.test(candidate) ? candidate : '';
}

export const DEFAULT_TAXONOMY = {
  systemName: 'Archival Taxonomy',
  codePrefix: 'ARC',
  driveFolderId: DEFAULT_DRIVE_FOLDER_ID,
  ageClasses: DEFAULT_AGE_CLASSES.map((c) => ({ ...c })),
  subjects: DEFAULT_SUBJECT_DIVISIONS.map((s) => ({ ...s })),
};

export function normalizeTaxonomy(raw) {
  const base = raw && typeof raw === 'object' ? raw : {};
  const ageClasses = Array.isArray(base.ageClasses) && base.ageClasses.length === 10
    ? base.ageClasses.map((c, idx) => ({
        ...DEFAULT_AGE_CLASSES[idx],
        title: String(c?.title || DEFAULT_AGE_CLASSES[idx].title).trim() || DEFAULT_AGE_CLASSES[idx].title,
      }))
    : DEFAULT_AGE_CLASSES.map((c) => ({ ...c }));

  const subjects = Array.isArray(base.subjects) && base.subjects.length
    ? base.subjects
        .map((s) => {
          const codeNum = Math.max(0, Math.min(99, parseInt(String(s?.code ?? '0'), 10) || 0));
          const code = String(codeNum).padStart(2, '0');
          const id = String(s?.id || `sub-${code}`).trim();
          const label = String(s?.label || 'Untitled Class').trim();
          return { code, id, label };
        })
        .filter((s) => s.label)
    : DEFAULT_SUBJECT_DIVISIONS.map((s) => ({ ...s }));

  if (!subjects.some((s) => s.id === 'general')) {
    subjects.push({ code: '00', id: 'general', label: 'General & Unsorted' });
  }

  return {
    systemName: String(base.systemName || 'Archival Taxonomy').trim() || 'Archival Taxonomy',
    codePrefix: String(base.codePrefix || 'ARC').trim().toUpperCase().slice(0, 8) || 'ARC',
    driveFolderId: extractDriveFolderId(base.driveFolderId) || DEFAULT_DRIVE_FOLDER_ID,
    ageClasses,
    subjects,
  };
}

export function getSubject(id, taxonomy = DEFAULT_TAXONOMY) {
  const list = taxonomy.subjects || DEFAULT_SUBJECT_DIVISIONS;
  return list.find((s) => s.id === id) || list.find((s) => s.id === 'general') || list[0];
}

export function getAgeClass(years, taxonomy = DEFAULT_TAXONOMY) {
  const list = taxonomy.ageClasses || DEFAULT_AGE_CLASSES;
  if (typeof years !== 'number' || Number.isNaN(years) || years < 0) return list[0];
  return list[Math.min(9, Math.floor(years))] || list[0];
}

export function parseISODate(iso) {
  if (!iso || typeof iso !== 'string') return null;
  const m = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (y < 1900 || y > 2100 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
  return { y, mo, d, date: dt };
}

export function calculateAge(birthISO, artISO) {
  const b = parseISODate(birthISO);
  const a = parseISODate(artISO);
  if (!b || !a) {
    return { valid: false, preBirth: false, years: null, months: null, days: null, totalDays: null, label: 'Age unknown', short: '—' };
  }
  const totalDays = Math.round((Date.UTC(a.y, a.mo - 1, a.d) - Date.UTC(b.y, b.mo - 1, b.d)) / 86400000);
  if (totalDays < 0) {
    return { valid: false, preBirth: true, years: -1, months: 0, days: 0, totalDays, label: 'Before birthdate', short: 'Pre-birth' };
  }
  let years = a.y - b.y;
  let months = a.mo - b.mo;
  let days = a.d - b.d;
  if (days < 0) {
    days += new Date(a.y, a.mo - 1, 0).getDate();
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }
  const yPart = years === 1 ? '1 yr' : `${years} yrs`;
  const mPart = months === 1 ? '1 mo' : `${months} mos`;
  const label = years === 0 ? `${mPart}, ${days}d` : months === 0 ? yPart : `${yPart}, ${mPart}`;
  const short = years === 0 ? `${months}m` : `${years}y ${months}m`;
  return { valid: true, preBirth: false, years, months, days, totalDays, label, short };
}

export function formatLongDate(iso) {
  const p = parseISODate(iso);
  return p ? p.date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Undated';
}

export function formatShortDate(iso) {
  const p = parseISODate(iso);
  return p ? p.date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
}

export function buildCallPrefix(ageYears, subjectId, artISO, taxonomy = DEFAULT_TAXONOMY) {
  const safeAge = typeof ageYears === 'number' && ageYears >= 0 ? Math.min(99, Math.floor(ageYears)) : 0;
  const subj = getSubject(subjectId, taxonomy);
  const classNum = String(safeAge * 100 + Number(subj.code)).padStart(3, '0');
  const parsed = parseISODate(artISO);
  const cutter = parsed ? `${String(parsed.y).slice(-2)}${String(parsed.mo).padStart(2, '0')}` : '0000';
  return {
    codePrefix: taxonomy.codePrefix || 'ARC',
    classNum,
    ageDigit: String(safeAge),
    subjectCode: subj.code,
    cutter,
    prefix: `${classNum}.${cutter}`,
  };
}

export function assignCallNumbers(items, birthISO, taxonomy = DEFAULT_TAXONOMY) {
  const enriched = items.map((item) => {
    const age = calculateAge(birthISO, item.date);
    const ageClass = getAgeClass(age.valid ? age.years : 0, taxonomy);
    const subj = getSubject(item.subject, taxonomy);
    const parts = buildCallPrefix(age.valid ? age.years : 0, item.subject, item.date, taxonomy);
    return { item, age, ageClass, subj, parts };
  });

  const chronological = [...enriched].sort((a, b) => {
    const da = `${a.item.date || '0000-00-00'}T${a.item.time || '00:00:00'}`;
    const db = `${b.item.date || '0000-00-00'}T${b.item.time || '00:00:00'}`;
    if (da !== db) return da.localeCompare(db);
    return String(a.item.createdAt || a.item.id).localeCompare(String(b.item.createdAt || b.item.id));
  });

  const counters = new Map();
  const map = new Map();
  for (const entry of chronological) {
    const count = (counters.get(entry.parts.prefix) || 0) + 1;
    counters.set(entry.parts.prefix, count);
    const seq = String(count).padStart(2, '0');
    const code = `${entry.parts.prefix}-${seq}`;
    map.set(entry.item.id, {
      ...entry.item,
      age: entry.age,
      ageClass: entry.ageClass,
      call: {
        ...entry.parts,
        seq,
        code,
        full: `${entry.parts.codePrefix} ${code}`,
        ageClassLabel: entry.ageClass.label,
        ageClassTitle: entry.ageClass.title,
        subjectLabel: entry.subj.label,
        subjectId: entry.subj.id,
      },
    });
  }

  return items.map((it) => map.get(it.id));
}

export function previewCallNumber(birthISO, artISO, subjectId, existingItems, taxonomy = DEFAULT_TAXONOMY, extraPrefixes = []) {
  const age = calculateAge(birthISO, artISO);
  const parts = buildCallPrefix(age.valid ? age.years : 0, subjectId, artISO, taxonomy);
  let count = 0;
  for (const it of existingItems) {
    const itAge = calculateAge(birthISO, it.date);
    const itParts = buildCallPrefix(itAge.valid ? itAge.years : 0, it.subject, it.date, taxonomy);
    if (itParts.prefix === parts.prefix) count += 1;
  }
  for (const p of extraPrefixes) if (p === parts.prefix) count += 1;
  const seq = String(count + 1).padStart(2, '0');
  const code = `${parts.prefix}-${seq}`;
  return {
    age,
    ageClass: getAgeClass(age.valid ? age.years : 0, taxonomy),
    ...parts,
    seq,
    code,
    full: `${parts.codePrefix} ${code}`,
  };
}

// ---------------------------------------------------------------------------
// Low-level Binary Metadata Readers
// ---------------------------------------------------------------------------

const asciiDecoder = new TextDecoder('latin1');
const utf8Decoder = new TextDecoder('utf-8', { fatal: false });

function readAscii(view, offset, length) {
  if (offset < 0 || length <= 0 || offset + length > view.byteLength) return '';
  const slice = new Uint8Array(view.buffer, view.byteOffset + offset, length);
  let end = slice.length;
  while (end > 0 && slice[end - 1] === 0) end -= 1;
  return asciiDecoder.decode(slice.subarray(0, end)).trim();
}

function readTagValue(view, tiffStart, entryOffset, le) {
  if (entryOffset + 12 > view.byteLength) return null;
  const type = view.getUint16(entryOffset + 2, le);
  const count = view.getUint32(entryOffset + 4, le);
  const typeSizes = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  const unit = typeSizes[type];
  if (!unit || count > 65536) return null;
  const byteSize = unit * count;
  const valueOffset = byteSize <= 4 ? entryOffset + 8 : tiffStart + view.getUint32(entryOffset + 8, le);
  if (valueOffset < 0 || valueOffset + byteSize > view.byteLength) return null;

  if (type === 2) return readAscii(view, valueOffset, count);
  if (type === 3) return count === 1 ? view.getUint16(valueOffset, le) : Array.from({ length: count }, (_, i) => view.getUint16(valueOffset + i * 2, le));
  if (type === 4) return count === 1 ? view.getUint32(valueOffset, le) : Array.from({ length: count }, (_, i) => view.getUint32(valueOffset + i * 4, le));
  if (type === 5 || type === 10) {
    const readPair = (pos) => {
      const num = type === 5 ? view.getUint32(pos, le) : view.getInt32(pos, le);
      const den = type === 5 ? view.getUint32(pos + 4, le) : view.getInt32(pos + 4, le);
      return den === 0 ? 0 : num / den;
    };
    return count === 1 ? readPair(valueOffset) : Array.from({ length: count }, (_, i) => readPair(valueOffset + i * 8));
  }
  if (type === 9) return count === 1 ? view.getInt32(valueOffset, le) : Array.from({ length: count }, (_, i) => view.getInt32(valueOffset + i * 4, le));
  if (type === 1) return count === 1 ? view.getUint8(valueOffset) : Array.from({ length: count }, (_, i) => view.getUint8(valueOffset + i));
  return null;
}

function readIFD(view, tiffStart, ifdOffset, le, tagDict) {
  const abs = tiffStart + ifdOffset;
  if (abs < tiffStart || abs + 2 > view.byteLength) return {};
  const entries = Math.min(view.getUint16(abs, le), 256);
  const out = {};
  for (let i = 0; i < entries; i += 1) {
    const entryOffset = abs + 2 + i * 12;
    if (entryOffset + 12 > view.byteLength) break;
    const name = tagDict[view.getUint16(entryOffset, le)];
    if (!name) continue;
    const val = readTagValue(view, tiffStart, entryOffset, le);
    if (val !== null && val !== '') out[name] = val;
  }
  return out;
}

const IFD0_TAGS = { 0x010e: 'ImageDescription', 0x010f: 'Make', 0x0110: 'Model', 0x0112: 'Orientation', 0x0131: 'Software', 0x0132: 'ModifyDate', 0x013b: 'Artist', 0x8769: 'ExifIFDPointer', 0x8825: 'GPSInfoIFDPointer' };
const EXIF_TAGS = { 0x829a: 'ExposureTime', 0x829d: 'FNumber', 0x8827: 'ISO', 0x9003: 'DateTimeOriginal', 0x9004: 'CreateDate', 0x9010: 'OffsetTime', 0x9011: 'OffsetTimeOriginal', 0x920a: 'FocalLength', 0x9291: 'SubSecTimeOriginal', 0xa001: 'ColorSpace', 0xa002: 'PixelXDimension', 0xa003: 'PixelYDimension', 0xa405: 'FocalLengthIn35mm', 0xa433: 'LensMake', 0xa434: 'LensModel' };
const GPS_TAGS = { 0x0001: 'GPSLatitudeRef', 0x0002: 'GPSLatitude', 0x0003: 'GPSLongitudeRef', 0x0004: 'GPSLongitude' };

export function parseTIFF(view, tiffStart) {
  if (tiffStart < 0 || tiffStart + 8 > view.byteLength) return {};
  const byteOrder = view.getUint16(tiffStart, false);
  const le = byteOrder === 0x4949;
  if (!le && byteOrder !== 0x4d4d) return {};
  if (view.getUint16(tiffStart + 2, le) !== 0x002a) return {};
  const ifd0 = readIFD(view, tiffStart, view.getUint32(tiffStart + 4, le), le, IFD0_TAGS);
  const exif = typeof ifd0.ExifIFDPointer === 'number' ? readIFD(view, tiffStart, ifd0.ExifIFDPointer, le, EXIF_TAGS) : {};
  const gps = typeof ifd0.GPSInfoIFDPointer === 'number' ? readIFD(view, tiffStart, ifd0.GPSInfoIFDPointer, le, GPS_TAGS) : {};
  delete ifd0.ExifIFDPointer;
  delete ifd0.GPSInfoIFDPointer;
  return { ...ifd0, ...exif, ...gps };
}

function parseXMPString(xml) {
  if (!xml) return {};
  const out = {};
  const patterns = [
    ['XMPDateTimeOriginal', /exif:DateTimeOriginal="([^"]+)"|<exif:DateTimeOriginal>([^<]+)<\/exif:DateTimeOriginal>/i],
    ['XMPDateCreated', /photoshop:DateCreated="([^"]+)"|<photoshop:DateCreated>([^<]+)<\/photoshop:DateCreated>/i],
    ['XMPCreateDate', /xmp:CreateDate="([^"]+)"|<xmp:CreateDate>([^<]+)<\/xmp:CreateDate>/i],
    ['XMPModifyDate', /xmp:ModifyDate="([^"]+)"|<xmp:ModifyDate>([^<]+)<\/xmp:ModifyDate>/i],
    ['XMPTitle', /<dc:title>[\s\S]*?<rdf:li[^>]*>([^<]+)<\/rdf:li>/i],
    ['XMPDescription', /<dc:description>[\s\S]*?<rdf:li[^>]*>([^<]+)<\/rdf:li>/i],
    ['XMPCreatorTool', /xmp:CreatorTool="([^"]+)"|<xmp:CreatorTool>([^<]+)<\/xmp:CreatorTool>/i],
  ];
  for (const [key, rx] of patterns) {
    const m = xml.match(rx);
    if (m && (m[1] || m[2])) out[key] = (m[1] || m[2]).trim();
  }
  return out;
}

function parseJPEG(view) {
  let offset = 2, result = {};
  while (offset + 4 <= view.byteLength) {
    if (view.getUint8(offset) !== 0xff) break;
    while (offset < view.byteLength && view.getUint8(offset) === 0xff) offset += 1;
    if (offset >= view.byteLength) break;
    const marker = view.getUint8(offset++);
    if (marker === 0xd9 || marker === 0xda) break;
    if (marker >= 0xd0 && marker <= 0xd8) continue;
    if (offset + 2 > view.byteLength) break;
    const segLen = view.getUint16(offset, false);
    if (segLen < 2 || offset + segLen > view.byteLength) break;
    const payloadStart = offset + 2, payloadLen = segLen - 2;
    if ((marker === 0xc0 || marker === 0xc1 || marker === 0xc2) && payloadLen >= 7) {
      result.SOFHeight = view.getUint16(payloadStart + 1, false);
      result.SOFWidth = view.getUint16(payloadStart + 3, false);
    } else if (marker === 0xe1 && payloadLen > 6) {
      if (readAscii(view, payloadStart, 4) === 'Exif' && view.getUint16(payloadStart + 4, false) === 0x0000) {
        result = { ...parseTIFF(view, payloadStart + 6), ...result };
      } else {
        const sig = 'http://ns.adobe.com/xap/1.0/';
        if (payloadLen > sig.length + 1 && readAscii(view, payloadStart, sig.length) === sig) {
          const xmpBytes = new Uint8Array(view.buffer, view.byteOffset + payloadStart + sig.length + 1, payloadLen - sig.length - 1);
          result = { ...result, ...parseXMPString(utf8Decoder.decode(xmpBytes)) };
        }
      }
    }
    offset += segLen;
  }
  return result;
}

function parsePNG(view) {
  let offset = 8, result = {};
  while (offset + 12 <= view.byteLength) {
    const length = view.getUint32(offset, false);
    const type = readAscii(view, offset + 4, 4);
    const dataStart = offset + 8;
    if (dataStart + length > view.byteLength) break;
    if (type === 'IHDR' && length >= 13) {
      result.PixelXDimension = view.getUint32(dataStart, false);
      result.PixelYDimension = view.getUint32(dataStart + 4, false);
    } else if (type === 'eXIf' && length >= 8) {
      result = { ...parseTIFF(view, dataStart), ...result };
    } else if (type === 'tIME' && length === 7) {
      result.PNGTime = `${view.getUint16(dataStart, false)}-${String(view.getUint8(dataStart + 2)).padStart(2, '0')}-${String(view.getUint8(dataStart + 3)).padStart(2, '0')} ${String(view.getUint8(dataStart + 4)).padStart(2, '0')}:${String(view.getUint8(dataStart + 5)).padStart(2, '0')}:${String(view.getUint8(dataStart + 6)).padStart(2, '0')}`;
    } else if (type === 'tEXt' && length < 65536) {
      const raw = new Uint8Array(view.buffer, view.byteOffset + dataStart, length);
      const nul = raw.indexOf(0);
      if (nul > 0) {
        const key = asciiDecoder.decode(raw.subarray(0, nul)).trim();
        const val = asciiDecoder.decode(raw.subarray(nul + 1)).trim();
        if (/creation time/i.test(key)) result.PNGCreationTime = val;
        else if (/date:create/i.test(key)) result.PNGDateCreate = val;
        else if (/software/i.test(key) && !result.Software) result.Software = val;
        else if (/title/i.test(key)) result.ImageDescription = val;
        else if (/xml:com\.adobe\.xmp/i.test(key)) result = { ...result, ...parseXMPString(val) };
      }
    } else if (type === 'iTXt' && length < 131072) {
      const raw = new Uint8Array(view.buffer, view.byteOffset + dataStart, length);
      const nul = raw.indexOf(0);
      if (nul > 0 && nul + 3 < raw.length && raw[nul + 1] === 0) {
        const key = asciiDecoder.decode(raw.subarray(0, nul)).trim();
        let cursor = raw.indexOf(0, nul + 3);
        if (cursor !== -1) cursor = raw.indexOf(0, cursor + 1);
        if (cursor !== -1) {
          const val = utf8Decoder.decode(raw.subarray(cursor + 1)).trim();
          if (/xml:com\.adobe\.xmp/i.test(key)) result = { ...result, ...parseXMPString(val) };
          else if (/creation time/i.test(key)) result.PNGCreationTime = val;
        }
      }
    } else if (type === 'IEND') break;
    offset += 12 + length;
  }
  return result;
}

function parseWebP(view) {
  let offset = 12, result = {};
  while (offset + 8 <= view.byteLength) {
    const fourcc = readAscii(view, offset, 4);
    const size = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    if (dataStart + size > view.byteLength) break;
    if (fourcc === 'EXIF' && size >= 8) {
      const hasPrefix = readAscii(view, dataStart, 4) === 'Exif' && view.getUint16(dataStart + 4, false) === 0x0000;
      result = { ...parseTIFF(view, hasPrefix ? dataStart + 6 : dataStart), ...result };
    } else if (fourcc === 'XMP ' && size < 262144) {
      result = { ...result, ...parseXMPString(utf8Decoder.decode(new Uint8Array(view.buffer, view.byteOffset + dataStart, size))) };
    }
    offset += 8 + size + (size % 2);
  }
  return result;
}

function findBytes(bytes, needle, limit) {
  const max = Math.min(bytes.length, limit) - needle.length;
  for (let i = 0; i <= max; i += 1) {
    let ok = true;
    for (let j = 0; j < needle.length; j += 1) if (bytes[i + j] !== needle[j]) { ok = false; break; }
    if (ok) return i;
  }
  return -1;
}

function parseISOBMFF(view) {
  const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  const limit = Math.min(bytes.length, 512 * 1024);
  let result = {};
  let idx = findBytes(bytes, [0x45, 0x78, 0x69, 0x66, 0x00, 0x00, 0x49, 0x49, 0x2a, 0x00], limit);
  if (idx === -1) idx = findBytes(bytes, [0x45, 0x78, 0x69, 0x66, 0x00, 0x00, 0x4d, 0x4d, 0x00, 0x2a], limit);
  if (idx !== -1) result = { ...parseTIFF(view, idx + 6) };
  const xmpStart = findBytes(bytes, Array.from('<x:xmpmeta', (c) => c.charCodeAt(0)), limit);
  if (xmpStart !== -1) result = { ...result, ...parseXMPString(utf8Decoder.decode(bytes.subarray(xmpStart, Math.min(bytes.length, xmpStart + 65536)))) };
  return result;
}

function normalizeMetadataDate(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const s = raw.trim();
  const m = s.match(/^(\d{4})[:\-/](\d{2})[:\-/](\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) {
    const iso = `${m[1]}-${m[2]}-${m[3]}`;
    if (!parseISODate(iso)) return null;
    return { date: iso, time: m[4] ? `${m[4]}:${m[5]}:${m[6] || '00'}` : '', raw: s };
  }
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime()) && parsed.getFullYear() >= 1990 && parsed.getFullYear() <= 2100) {
    return {
      date: `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`,
      time: `${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}:${String(parsed.getSeconds()).padStart(2, '0')}`,
      raw: s,
    };
  }
  return null;
}

export function parseDateFromFilename(filename) {
  if (!filename) return null;
  const base = filename.replace(/\.[^.]+$/, '');
  let m = base.match(/(?:^|[^0-9])((?:19|20)\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?:[_\-\sT]([01]\d|2[0-3])([0-5]\d)([0-5]\d)?\d{0,3})?(?:[^0-9]|$)/);
  if (m && parseISODate(`${m[1]}-${m[2]}-${m[3]}`)) {
    return { date: `${m[1]}-${m[2]}-${m[3]}`, time: m[4] ? `${m[4]}:${m[5]}:${m[6] || '00'}` : '', matched: m[0].replace(/^[^0-9]+|[^0-9]+$/g, '') };
  }
  m = base.match(/(?:^|[^0-9])((?:19|20)\d{2})[-_.](0?[1-9]|1[0-2])[-_.](0?[1-9]|[12]\d|3[01])(?:[^0-9]|$)/);
  if (m) {
    const iso = `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}`;
    if (parseISODate(iso)) return { date: iso, time: '', matched: m[0].replace(/^[^0-9]+|[^0-9]+$/g, '') };
  }
  return null;
}

function formatDMS(coords, ref) {
  if (!Array.isArray(coords) || coords.length < 3) return null;
  let dec = coords[0] + coords[1] / 60 + coords[2] / 3600;
  if (ref === 'S' || ref === 'W') dec = -dec;
  return Number.isNaN(dec) ? null : `${Math.abs(dec).toFixed(4)}° ${ref || (dec >= 0 ? '' : '-')}`.trim();
}

function formatExposure(val) {
  if (typeof val !== 'number' || val <= 0) return null;
  return val >= 1 ? `${val.toFixed(1).replace(/\.0$/, '')}s` : `1/${Math.round(1 / val)}s`;
}

export function formatFileSize(bytes) {
  if (typeof bytes !== 'number' || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(2)} MB`;
}

export function suggestTitle(filename, dateISO, embeddedTitle) {
  if (embeddedTitle && embeddedTitle.length >= 2 && embeddedTitle.length <= 80) return embeddedTitle.trim();
  const stem = (filename || '').replace(/\.[^.]+$/, '').trim();
  const isGeneric = /^(img|pxl|dsc|dscn|dscf|mvimg|dji|screenshot|photo|image|whatsapp image|signal|scan|untitled)?[\s_\-]*\d[\d\s_\-a-z]{2,}$/i.test(stem);
  if (!stem || isGeneric) {
    const p = parseISODate(dateISO);
    return `Untitled Study (${p ? p.date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Undated'})`;
  }
  return stem
    .replace(/((?:19|20)\d{2})[-_.]?(0\d|1[0-2])[-_.]?([0-3]\d)/g, '')
    .replace(/[_\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase()) || 'Untitled Study';
}

export function parseImageBuffer(arrayBuffer, filename = '', lastModified = null, mimeType = '') {
  const view = new DataView(arrayBuffer);
  let container = 'Unknown', rawTags = {};

  if (view.byteLength >= 4) {
    if (view.getUint8(0) === 0xff && view.getUint8(1) === 0xd8) { container = 'JPEG'; rawTags = parseJPEG(view); }
    else if (view.byteLength >= 8 && view.getUint32(0, false) === 0x89504e47) { container = 'PNG'; rawTags = parsePNG(view); }
    else if (view.byteLength >= 12 && readAscii(view, 0, 4) === 'RIFF' && readAscii(view, 8, 4) === 'WEBP') { container = 'WebP'; rawTags = parseWebP(view); }
    else if (view.byteLength >= 12 && readAscii(view, 4, 4) === 'ftyp') { container = `ISO-BMFF (${readAscii(view, 8, 4).toUpperCase()})`; rawTags = parseISOBMFF(view); }
    else if (mimeType) container = mimeType.replace(/^image\//, '').toUpperCase();
  }

  const candidates = [];
  const pushCandidate = (label, code, confidence, parsed) => { if (parsed && parsed.date) candidates.push({ label, code, confidence, ...parsed }); };
  pushCandidate('EXIF DateTimeOriginal', 'EXIF', 'high', normalizeMetadataDate(rawTags.DateTimeOriginal));
  pushCandidate('EXIF CreateDate', 'EXIF', 'high', normalizeMetadataDate(rawTags.CreateDate));
  pushCandidate('XMP DateTimeOriginal', 'XMP', 'high', normalizeMetadataDate(rawTags.XMPDateTimeOriginal));
  pushCandidate('XMP DateCreated', 'XMP', 'high', normalizeMetadataDate(rawTags.XMPDateCreated));
  pushCandidate('XMP CreateDate', 'XMP', 'high', normalizeMetadataDate(rawTags.XMPCreateDate));
  pushCandidate('PNG Creation Time', 'PNG', 'high', normalizeMetadataDate(rawTags.PNGCreationTime || rawTags.PNGDateCreate));
  pushCandidate('EXIF ModifyDate', 'EXIF', 'medium', normalizeMetadataDate(rawTags.ModifyDate));
  pushCandidate('PNG tIME Chunk', 'PNG', 'medium', normalizeMetadataDate(rawTags.PNGTime));

  const fnDate = parseDateFromFilename(filename);
  if (fnDate) candidates.push({ label: 'Filename Timestamp', code: 'FILENAME', confidence: 'medium', date: fnDate.date, time: fnDate.time, raw: fnDate.matched });
  if (typeof lastModified === 'number' && lastModified > 0) {
    const dt = new Date(lastModified);
    if (!Number.isNaN(dt.getTime())) {
      candidates.push({
        label: 'File Modified Date', code: 'FILE', confidence: 'low',
        date: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`,
        time: `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}:${String(dt.getSeconds()).padStart(2, '0')}`,
        raw: dt.toISOString(),
      });
    }
  }

  const chosen = candidates[0] || { label: 'Today (No Metadata Date)', code: 'MANUAL', confidence: 'low', date: new Date().toISOString().slice(0, 10), time: '', raw: '—' };
  const make = (rawTags.Make || '').trim(), model = (rawTags.Model || '').trim();
  const camera = model ? (make && !model.toLowerCase().startsWith(make.toLowerCase()) ? `${make} ${model}` : model) : make || null;

  const firstPos = (v) => { const n = Array.isArray(v) ? v[0] : v; return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null; };
  const focal = firstPos(rawTags.FocalLength), fnum = firstPos(rawTags.FNumber), exp = formatExposure(firstPos(rawTags.ExposureTime)), isoVal = firstPos(rawTags.ISO);
  const exposureParts = [];
  if (focal) exposureParts.push(`${focal.toFixed(1).replace(/\.0$/, '')}mm`);
  if (fnum) exposureParts.push(`f/${fnum.toFixed(1).replace(/\.0$/, '')}`);
  if (exp) exposureParts.push(exp);
  if (isoVal) exposureParts.push(`ISO ${Math.round(isoVal)}`);

  const lat = formatDMS(rawTags.GPSLatitude, rawTags.GPSLatitudeRef);
  const lon = formatDMS(rawTags.GPSLongitude, rawTags.GPSLongitudeRef);
  const colorSpaceMap = { 1: 'sRGB', 2: 'Adobe RGB', 65535: 'Uncalibrated' };

  return {
    container,
    date: chosen.date,
    time: chosen.time || '',
    dateSource: chosen.code,
    dateSourceLabel: chosen.label,
    dateConfidence: chosen.confidence,
    dateCandidates: candidates,
    camera,
    lens: rawTags.LensModel || null,
    exposure: exposureParts.length ? exposureParts.join(' · ') : null,
    orientation: rawTags.Orientation || 1,
    software: rawTags.Software || rawTags.XMPCreatorTool || null,
    colorSpace: colorSpaceMap[rawTags.ColorSpace] || null,
    gps: lat && lon ? `${lat}, ${lon}` : null,
    embeddedTitle: rawTags.XMPTitle || rawTags.ImageDescription || null,
    embeddedDescription: rawTags.XMPDescription || null,
    width: rawTags.PixelXDimension || rawTags.SOFWidth || null,
    height: rawTags.PixelYDimension || rawTags.SOFHeight || null,
    fileName: filename,
    fileSize: arrayBuffer.byteLength,
    fileSizeLabel: formatFileSize(arrayBuffer.byteLength),
    tagCount: Object.keys(rawTags).length,
  };
}

function renderResizedBlob(img, maxEdge, quality) {
  const nw = img.naturalWidth, nh = img.naturalHeight;
  const scale = Math.min(1, maxEdge / Math.max(nw, nh));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(nw * scale));
  c.height = Math.max(1, Math.round(nh * scale));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((resolve) => {
    c.toBlob((blob) => resolve({ blob, dataUrl: c.toDataURL('image/jpeg', quality), width: c.width, height: c.height }), 'image/jpeg', quality);
  });
}

/**
 * Loads an image File, generates a high-resolution archival JPEG Blob (max 2000px)
 * plus a crisp gallery thumbnail Blob (max 640px) for fast cloud loading, and extracts
 * 5 dominant pigment swatches while de-weighting blank paper.
 */
export function processImageVisuals(file, fullMaxEdge = 2000, thumbMaxEdge = 640) {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async () => {
      try {
        const naturalWidth = img.naturalWidth;
        const naturalHeight = img.naturalHeight;
        const [fullRes, thumbRes] = await Promise.all([
          renderResizedBlob(img, fullMaxEdge, 0.88),
          renderResizedBlob(img, thumbMaxEdge, 0.82),
        ]);
        const palette = extractPigmentPalette(img, 5);
        URL.revokeObjectURL(objectUrl);
        resolve({
          previewable: true,
          fullBlob: fullRes.blob,
          thumbBlob: thumbRes.blob,
          dataUrl: fullRes.dataUrl,
          thumbDataUrl: thumbRes.dataUrl,
          naturalWidth,
          naturalHeight,
          palette,
        });
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve({ previewable: false, fullBlob: null, thumbBlob: null, dataUrl: '', thumbDataUrl: '', naturalWidth: null, naturalHeight: null, palette: [] });
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ previewable: false, fullBlob: null, thumbBlob: null, dataUrl: '', thumbDataUrl: '', naturalWidth: null, naturalHeight: null, palette: [] });
    };
    img.src = objectUrl;
  });
}

export function extractPigmentPalette(imgEl, count = 5) {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(imgEl, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;

  const buckets = new Map();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const sat = max === 0 ? 0 : (max - min) / max;
    const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const weight = lum > 0.80 && sat < 0.16 ? 0.08 : 1 + sat * 2.8;
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const cur = buckets.get(key) || { w: 0, r: 0, g: 0, b: 0 };
    cur.w += weight; cur.r += r * weight; cur.g += g * weight; cur.b += b * weight;
    buckets.set(key, cur);
  }

  const sorted = [...buckets.values()]
    .map((b) => ({ w: b.w, r: Math.round(b.r / b.w), g: Math.round(b.g / b.w), b: Math.round(b.b / b.w) }))
    .sort((a, b) => b.w - a.w);

  const chosen = [];
  for (const col of sorted) {
    if (chosen.every((c0) => Math.hypot(col.r - c0.r, col.g - c0.g, col.b - c0.b) > 54)) chosen.push(col);
    if (chosen.length >= count) break;
  }

  return chosen.map((c0) => `#${[c0.r, c0.g, c0.b].map((v) => v.toString(16).padStart(2, '0')).join('')}`);
}
