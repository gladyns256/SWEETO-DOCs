import { CoverLetterDocument, CVDocument } from '../types/cv';

export type LibraryDocKind = 'cv' | 'letter';

export interface LibraryFolder {
  id: string;
  name: string;
  createdAt: string;
}

export interface LibraryMetaState {
  folders: LibraryFolder[];
  /** Maps document ID -> folderId */
  folderByDocId: Record<string, string>;
  /** Starred document IDs */
  starredIds: string[];
  /** Soft-deleted document IDs -> ISO timestamp */
  trashedAtById: Record<string, string>;
}

export interface UnifiedLibraryItem {
  id: string;
  kind: LibraryDocKind;
  title: string;
  subtitle: string;
  updatedAt: string;
  folderId: string | null;
  starred: boolean;
  trashedAt: string | null;
  sizeBytes: number;
}

const EMPTY_META: LibraryMetaState = {
  folders: [],
  folderByDocId: {},
  starredIds: [],
  trashedAtById: {},
};

function getMetaKey(userId: string): string {
  return `sweeto_library_meta_v1_${userId || 'guest'}`;
}

export function loadLibraryMeta(userId: string): LibraryMetaState {
  try {
    const raw = localStorage.getItem(getMetaKey(userId));
    if (!raw) return EMPTY_META;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return EMPTY_META;
    return {
      folders: Array.isArray(parsed.folders) ? parsed.folders : [],
      folderByDocId:
        parsed.folderByDocId && typeof parsed.folderByDocId === 'object'
          ? parsed.folderByDocId
          : {},
      starredIds: Array.isArray(parsed.starredIds) ? parsed.starredIds : [],
      trashedAtById:
        parsed.trashedAtById && typeof parsed.trashedAtById === 'object'
          ? parsed.trashedAtById
          : {},
    };
  } catch {
    return EMPTY_META;
  }
}

export function saveLibraryMeta(userId: string, state: LibraryMetaState): void {
  try {
    localStorage.setItem(getMetaKey(userId), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function createFolderInMeta(
  state: LibraryMetaState,
  name: string,
  id: string
): LibraryMetaState {
  const clean = name.trim().slice(0, 60);
  if (!clean) return state;
  return {
    ...state,
    folders: [
      { id, name: clean, createdAt: new Date().toISOString() },
      ...state.folders,
    ],
  };
}

export function renameFolderInMeta(
  state: LibraryMetaState,
  folderId: string,
  nextName: string
): LibraryMetaState {
  const clean = nextName.trim().slice(0, 60);
  if (!clean) return state;
  return {
    ...state,
    folders: state.folders.map((f) => (f.id === folderId ? { ...f, name: clean } : f)),
  };
}

export function deleteFolderInMeta(
  state: LibraryMetaState,
  folderId: string
): LibraryMetaState {
  const nextMap = { ...state.folderByDocId };
  for (const [docId, fId] of Object.entries(nextMap)) {
    if (fId === folderId) delete nextMap[docId];
  }
  return {
    ...state,
    folders: state.folders.filter((f) => f.id !== folderId),
    folderByDocId: nextMap,
  };
}

export function moveDocsToFolderInMeta(
  state: LibraryMetaState,
  docIds: string[],
  folderId: string | null
): LibraryMetaState {
  const nextMap = { ...state.folderByDocId };
  for (const docId of docIds) {
    if (folderId) {
      nextMap[docId] = folderId;
    } else {
      delete nextMap[docId];
    }
  }
  return { ...state, folderByDocId: nextMap };
}

export function toggleStarInMeta(state: LibraryMetaState, docId: string): LibraryMetaState {
  const exists = state.starredIds.includes(docId);
  return {
    ...state,
    starredIds: exists
      ? state.starredIds.filter((id) => id !== docId)
      : [...state.starredIds, docId],
  };
}

export function moveDocsToTrashInMeta(
  state: LibraryMetaState,
  docIds: string[]
): LibraryMetaState {
  const now = new Date().toISOString();
  const nextTrash = { ...state.trashedAtById };
  for (const id of docIds) {
    nextTrash[id] = now;
  }
  return { ...state, trashedAtById: nextTrash };
}

export function restoreDocsFromTrashInMeta(
  state: LibraryMetaState,
  docIds: string[]
): LibraryMetaState {
  const nextTrash = { ...state.trashedAtById };
  for (const id of docIds) {
    delete nextTrash[id];
  }
  return { ...state, trashedAtById: nextTrash };
}

export function purgeDocsFromMeta(
  state: LibraryMetaState,
  docIds: string[]
): LibraryMetaState {
  const removeSet = new Set(docIds);
  const nextFolderMap = { ...state.folderByDocId };
  const nextTrash = { ...state.trashedAtById };
  for (const id of docIds) {
    delete nextFolderMap[id];
    delete nextTrash[id];
  }
  return {
    ...state,
    folderByDocId: nextFolderMap,
    starredIds: state.starredIds.filter((id) => !removeSet.has(id)),
    trashedAtById: nextTrash,
  };
}

export function buildUnifiedLibraryItems(
  documents: CVDocument[],
  letters: CoverLetterDocument[],
  meta: LibraryMetaState
): UnifiedLibraryItem[] {
  const starredSet = new Set(meta.starredIds);

  const cvItems: UnifiedLibraryItem[] = documents.map((doc) => ({
    id: doc.id,
    kind: 'cv',
    title: doc.title || 'Untitled CV',
    subtitle:
      [doc.personal.firstName, doc.personal.lastName].filter(Boolean).join(' ') ||
      doc.personal.role ||
      'CV',
    updatedAt: doc.updatedAt || new Date().toISOString(),
    folderId: meta.folderByDocId[doc.id] ?? null,
    starred: starredSet.has(doc.id),
    trashedAt: meta.trashedAtById[doc.id] ?? null,
    sizeBytes: JSON.stringify(doc).length,
  }));

  const letterItems: UnifiedLibraryItem[] = letters.map((ltr) => ({
    id: ltr.id,
    kind: 'letter',
    title: ltr.title || ltr.subject || 'Untitled Letter',
    subtitle: ltr.recipient?.company || ltr.subject || 'Letter',
    updatedAt: ltr.updatedAt || new Date().toISOString(),
    folderId: meta.folderByDocId[ltr.id] ?? null,
    starred: starredSet.has(ltr.id),
    trashedAt: meta.trashedAtById[ltr.id] ?? null,
    sizeBytes: JSON.stringify(ltr).length,
  }));

  return [...cvItems, ...letterItems].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
