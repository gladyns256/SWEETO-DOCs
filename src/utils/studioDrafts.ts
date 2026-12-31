import { EditableDocument } from './documentEditor';

export type StudioDraftType = 'DOCX' | 'PDF' | 'IMG';

export interface StudioRecentDraft {
  id: string;
  title: string;
  type: StudioDraftType;
  sourceFilename: string;
  updatedAt: string;
  wordCount?: number;
  pageCount?: number;
  /** Full editable Word payload for instant recovery/reopening */
  doc?: EditableDocument;
}

const STORAGE_KEY = 'sweeto_studio02_drafts_v1';
const MAX_DRAFTS = 30;
export const STUDIO_MAX_FILE_BYTES = 15 * 1024 * 1024;

export type DetectedStudioFileKind = 'word' | 'pdf' | 'image' | 'unsupported';

export function detectStudioFileKind(file: Pick<File, 'name' | 'type'>): DetectedStudioFileKind {
  const name = (file.name || '').toLowerCase();
  const mime = (file.type || '').toLowerCase();

  if (
    name.endsWith('.docx') ||
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'word';
  }
  if (name.endsWith('.pdf') || mime === 'application/pdf') {
    return 'pdf';
  }
  if (
    mime.startsWith('image/') ||
    /\.(png|jpe?g|webp|bmp)$/i.test(name)
  ) {
    return 'image';
  }
  return 'unsupported';
}

export function validateStudioUploadFile(
  file: Pick<File, 'name' | 'type' | 'size'>,
  isFr: boolean
): { ok: true; kind: 'word' | 'pdf' | 'image' } | { ok: false; error: string } {
  const kind = detectStudioFileKind(file);
  if (kind === 'unsupported') {
    return {
      ok: false,
      error: isFr
        ? `Format non pris en charge (« ${file.name} »). Importez un fichier .docx, .pdf, .png, .jpg ou .webp.`
        : `Unsupported file format ("${file.name}"). Please upload a .docx, .pdf, .png, .jpg, or .webp file.`,
    };
  }
  if (file.size > STUDIO_MAX_FILE_BYTES) {
    return {
      ok: false,
      error: isFr
        ? `Le fichier dépasse 15 Mo (${(file.size / (1024 * 1024)).toFixed(1)} Mo). Compressez-le d’abord gratuitement.`
        : `File exceeds 15 MB limit (${(file.size / (1024 * 1024)).toFixed(1)} MB). Compress it for free first.`,
    };
  }
  return { ok: true, kind };
}

export function loadStudioDrafts(): StudioRecentDraft[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is StudioRecentDraft => Boolean(item && item.id && item.title))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  } catch {
    return [];
  }
}

export function saveStudioDrafts(drafts: StudioRecentDraft[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts.slice(0, MAX_DRAFTS)));
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertStudioDraft(
  list: StudioRecentDraft[],
  draft: StudioRecentDraft
): StudioRecentDraft[] {
  const next = [draft, ...list.filter((item) => item.id !== draft.id)].slice(0, MAX_DRAFTS);
  return next;
}

export function renameStudioDraft(
  list: StudioRecentDraft[],
  id: string,
  nextTitle: string
): StudioRecentDraft[] {
  const clean = nextTitle.trim();
  if (!clean) return list;
  return list.map((item) =>
    item.id === id
      ? {
          ...item,
          title: clean,
          updatedAt: new Date().toISOString(),
          doc: item.doc ? { ...item.doc, title: clean } : undefined,
        }
      : item
  );
}

export function duplicateStudioDraft(
  list: StudioRecentDraft[],
  id: string,
  newId: string,
  isFr: boolean
): StudioRecentDraft[] {
  const source = list.find((item) => item.id === id);
  if (!source) return list;
  const copyTitle = `${source.title} (${isFr ? 'Copie' : 'Copy'})`;
  const copy: StudioRecentDraft = {
    ...source,
    id: newId,
    title: copyTitle,
    updatedAt: new Date().toISOString(),
    doc: source.doc ? { ...JSON.parse(JSON.stringify(source.doc)), title: copyTitle } : undefined,
  };
  return [copy, ...list].slice(0, MAX_DRAFTS);
}

export function deleteStudioDraft(list: StudioRecentDraft[], id: string): StudioRecentDraft[] {
  return list.filter((item) => item.id !== id);
}
