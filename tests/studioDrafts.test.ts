import { describe, expect, it } from 'vitest';
import {
  deleteStudioDraft,
  detectStudioFileKind,
  duplicateStudioDraft,
  renameStudioDraft,
  STUDIO_MAX_FILE_BYTES,
  StudioRecentDraft,
  upsertStudioDraft,
  validateStudioUploadFile,
} from '../src/utils/studioDrafts';

describe('src/utils/studioDrafts', () => {
  it('auto-detects Word, PDF, Image, and unsupported file types accurately', () => {
    expect(detectStudioFileKind({ name: 'report.docx', type: '' })).toBe('word');
    expect(detectStudioFileKind({ name: 'contract.PDF', type: 'application/pdf' })).toBe('pdf');
    expect(detectStudioFileKind({ name: 'scan.png', type: 'image/png' })).toBe('image');
    expect(detectStudioFileKind({ name: 'photo.jpg', type: 'image/jpeg' })).toBe('image');
    expect(detectStudioFileKind({ name: 'archive.zip', type: 'application/zip' })).toBe('unsupported');
  });

  it('validates file format and 15 MB size limit with clear messages', () => {
    const ok = validateStudioUploadFile(
      { name: 'cv.docx', type: '', size: 1024 * 50 },
      false
    );
    expect(ok).toEqual({ ok: true, kind: 'word' });

    const tooBig = validateStudioUploadFile(
      { name: 'big.pdf', type: 'application/pdf', size: STUDIO_MAX_FILE_BYTES + 10 },
      false
    );
    expect(tooBig.ok).toBe(false);

    const badType = validateStudioUploadFile(
      { name: 'malware.exe', type: 'application/octet-stream', size: 1024 },
      true
    );
    expect(badType.ok).toBe(false);
  });

  it('supports upserting, renaming, duplicating, and deleting recent studio drafts', () => {
    const d1: StudioRecentDraft = {
      id: 'st_1',
      title: 'Application Letter',
      type: 'DOCX',
      sourceFilename: 'application.docx',
      updatedAt: '2026-12-31T10:00:00.000Z',
    };
    let list = upsertStudioDraft([], d1);
    expect(list).toHaveLength(1);

    list = renameStudioDraft(list, 'st_1', 'Embassy Visa Letter');
    expect(list[0].title).toBe('Embassy Visa Letter');

    list = duplicateStudioDraft(list, 'st_1', 'st_2', false);
    expect(list).toHaveLength(2);
    expect(list[0].title).toBe('Embassy Visa Letter (Copy)');

    list = deleteStudioDraft(list, 'st_2');
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe('st_1');
  });
});
