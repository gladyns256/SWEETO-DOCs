import { describe, expect, it } from 'vitest';
import {
  createFolderInMeta,
  deleteFolderInMeta,
  formatBytesCompact,
  LibraryMetaState,
  moveDocsToFolderInMeta,
  moveDocsToTrashInMeta,
  purgeDocsFromMeta,
  renameFolderInMeta,
  restoreDocsFromTrashInMeta,
  toggleStarInMeta,
} from '../src/utils/documentLibrary';

const baseMeta: LibraryMetaState = {
  folders: [],
  folderByDocId: {},
  starredIds: [],
  trashedAtById: {},
};

describe('src/utils/documentLibrary', () => {
  it('creates, renames, assigns docs to, and deletes folders safely', () => {
    let state = createFolderInMeta(baseMeta, 'Visa 2026', 'fld_1');
    expect(state.folders).toHaveLength(1);
    expect(state.folders[0].name).toBe('Visa 2026');

    state = renameFolderInMeta(state, 'fld_1', 'Embassy Visa');
    expect(state.folders[0].name).toBe('Embassy Visa');

    state = moveDocsToFolderInMeta(state, ['cv_1', 'ltr_1'], 'fld_1');
    expect(state.folderByDocId['cv_1']).toBe('fld_1');
    expect(state.folderByDocId['ltr_1']).toBe('fld_1');

    // Deleting folder keeps documents unassigned at root
    state = deleteFolderInMeta(state, 'fld_1');
    expect(state.folders).toHaveLength(0);
    expect(state.folderByDocId['cv_1']).toBeUndefined();
    expect(state.folderByDocId['ltr_1']).toBeUndefined();
  });

  it('toggles stars and supports reversible Trash + permanent purge', () => {
    let state = toggleStarInMeta(baseMeta, 'cv_1');
    expect(state.starredIds).toEqual(['cv_1']);
    state = toggleStarInMeta(state, 'cv_1');
    expect(state.starredIds).toEqual([]);

    state = toggleStarInMeta(state, 'cv_2');
    state = moveDocsToTrashInMeta(state, ['cv_2']);
    expect(state.trashedAtById['cv_2']).toBeTruthy();

    state = restoreDocsFromTrashInMeta(state, ['cv_2']);
    expect(state.trashedAtById['cv_2']).toBeUndefined();

    state = moveDocsToTrashInMeta(state, ['cv_2']);
    state = purgeDocsFromMeta(state, ['cv_2']);
    expect(state.trashedAtById['cv_2']).toBeUndefined();
    expect(state.starredIds).toEqual([]);
  });

  it('formats compact byte counts cleanly', () => {
    expect(formatBytesCompact(512)).toBe('512 B');
    expect(formatBytesCompact(2048)).toBe('2.0 KB');
    expect(formatBytesCompact(2 * 1024 * 1024)).toBe('2.00 MB');
  });
});
