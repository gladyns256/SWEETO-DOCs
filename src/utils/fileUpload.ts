export const DOCUMENT_UPLOAD_ACCEPT =
  '.pdf,.docx,.txt,.md,.json,image/*,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown,application/json';

export const TEMPLATE_UPLOAD_ACCEPT = '.pdf,image/*,application/pdf';

export const MAX_UPLOAD_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

const DOCX_MIME =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function getFileExtension(name: string): string {
  const lower = (name || '').toLowerCase();
  const idx = lower.lastIndexOf('.');
  return idx >= 0 ? lower.slice(idx) : '';
}

export function isLegacyDocFile(file: File): boolean {
  const ext = getFileExtension(file.name);
  const mime = (file.type || '').toLowerCase();
  return ext === '.doc' || mime === 'application/msword';
}

export function isDocxFile(file: File): boolean {
  const ext = getFileExtension(file.name);
  const mime = (file.type || '').toLowerCase();
  return ext === '.docx' || mime === DOCX_MIME;
}

/**
 * Resolves a reliable MIME type even when Android/mobile browsers report
 * an empty string or generic "application/octet-stream".
 */
export function resolveUploadMimeType(file: File): string {
  const ext = getFileExtension(file.name);
  const rawMime = (file.type || '').trim().toLowerCase();

  if (ext === '.pdf') return 'application/pdf';
  if (ext === '.docx') return DOCX_MIME;
  if (ext === '.doc') return 'application/msword';
  if (ext === '.json') return 'application/json';
  if (ext === '.md') return 'text/markdown';
  if (ext === '.txt') return 'text/plain';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.gif') return 'image/gif';
  if (ext === '.heic') return 'image/heic';
  if (ext === '.heif') return 'image/heif';

  if (rawMime === 'image/jpg') return 'image/jpeg';
  if (rawMime && rawMime !== 'application/octet-stream' && rawMime !== 'binary/octet-stream') {
    return rawMime;
  }

  return 'application/pdf';
}

/**
 * Safely parses JSON from an API response, falling back to a readable error
 * when a server or proxy returns plain text or HTML (e.g. 413 / 502 / 504).
 */
export async function readApiJson(
  response: Response,
  fallbackError: string
): Promise<Record<string, unknown>> {
  const text = await response.text();
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    if (!response.ok) {
      throw new Error(
        response.status === 413
          ? 'File is too large to upload. Please use a file under 15 MB.'
          : response.status === 504
          ? 'The server took too long to read this document. Please try again.'
          : fallbackError
      );
    }
    return {};
  }
}

export interface PortraitBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

/**
 * Crops the candidate portrait photo out of an uploaded image CV using normalized
 * 0-1000 coordinates returned by the layout analyzer.
 */
export async function cropPortraitFromImageFile(
  file: File,
  box: PortraitBox
): Promise<string | null> {
  if (!box) return null;
  const ymin = Number(box.ymin);
  const xmin = Number(box.xmin);
  const ymax = Number(box.ymax);
  const xmax = Number(box.xmax);
  if (
    !Number.isFinite(ymin) ||
    !Number.isFinite(xmin) ||
    !Number.isFinite(ymax) ||
    !Number.isFinite(xmax)
  ) {
    return null;
  }
  const bw = xmax - xmin;
  const bh = ymax - ymin;
  if (bw < 60 || bh < 60 || bw > 750 || bh > 750) return null;
  if (xmin < 0 || ymin < 0 || xmax > 1000 || ymax > 1000) return null;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = objectUrl;
    });

    const sx = Math.max(0, Math.round((xmin / 1000) * img.naturalWidth));
    const sy = Math.max(0, Math.round((ymin / 1000) * img.naturalHeight));
    const sw = Math.min(img.naturalWidth - sx, Math.round((bw / 1000) * img.naturalWidth));
    const sh = Math.min(img.naturalHeight - sy, Math.round((bh / 1000) * img.naturalHeight));
    if (sw < 32 || sh < 32) return null;

    const targetMax = 420;
    const scale = Math.min(1, targetMax / Math.max(sw, sh));
    const cw = Math.max(1, Math.round(sw * scale));
    const ch = Math.max(1, Math.round(sh * scale));

    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
    return canvas.toDataURL('image/jpeg', 0.9);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Downscales large uploaded photos (e.g. 5–12 MB phone camera scans) to a crisp
 * <= 1800px JPEG (~200–450 KB) so API uploads stay fast and never exceed Vercel's
 * 4.5 MB serverless body limit.
 */
export async function compressImageFileToBase64(
  file: File,
  maxDimension = 1800,
  quality = 0.86
): Promise<{ base64Data: string; mimeType: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
      el.src = objectUrl;
    });
    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const idx = dataUrl.indexOf(',');
    return {
      base64Data: idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl,
      mimeType: 'image/jpeg',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
