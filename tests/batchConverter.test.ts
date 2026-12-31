import { describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { validateSafeRemoteUrl } from '../server/utils/urlSecurity';
import {
  buildBatchZipBlob,
  formatFileBytes,
  getAllowedTargetsForFormat,
  swapConversionPair,
} from '../src/utils/batchConverter';

describe('Universal Batch Converter & URL Security', () => {
  it('blocks SSRF / private / non-HTTP URLs and accepts valid public HTTPS URLs', () => {
    expect(validateSafeRemoteUrl('http://localhost:3000/a.pdf').ok).toBe(false);
    expect(validateSafeRemoteUrl('http://127.0.0.1/secret.pdf').ok).toBe(false);
    expect(validateSafeRemoteUrl('http://169.254.169.254/latest/meta-data').ok).toBe(false);
    expect(validateSafeRemoteUrl('http://192.168.1.25/doc.pdf').ok).toBe(false);
    expect(validateSafeRemoteUrl('http://10.0.0.4/doc.pdf').ok).toBe(false);
    expect(validateSafeRemoteUrl('file:///etc/passwd').ok).toBe(false);

    const okRes = validateSafeRemoteUrl('https://example.org/forms/formulaire_enrolement.pdf');
    expect(okRes.ok).toBe(true);
  });

  it('swaps conversion directions and formats file sizes cleanly', () => {
    expect(swapConversionPair('pdf', 'docx')).toEqual({ from: 'docx', to: 'pdf' });
    expect(swapConversionPair('docx', 'pdf')).toEqual({ from: 'pdf', to: 'docx' });
    expect(swapConversionPair('pdf', 'png')).toEqual({ from: 'png', to: 'pdf' });
    expect(getAllowedTargetsForFormat('pdf')).toEqual(['docx', 'png', 'jpg']);

    expect(formatFileBytes(37_888)).toBe('37 KB');
    expect(formatFileBytes(2 * 1024 * 1024)).toBe('2.00 MB');
  });

  it('packs multiple converted files into a valid ZIP archive with unique names', async () => {
    const zipBlob = await buildBatchZipBlob([
      { fileName: 'form.docx', blob: new Blob(['doc-one'], { type: 'application/octet-stream' }) },
      { fileName: 'form.docx', blob: new Blob(['doc-two'], { type: 'application/octet-stream' }) },
    ]);

    const entries = unzipSync(new Uint8Array(await zipBlob.arrayBuffer()));
    expect(Object.keys(entries).sort()).toEqual(['form-2.docx', 'form.docx']);
    expect(strFromU8(entries['form.docx'])).toBe('doc-one');
    expect(strFromU8(entries['form-2.docx'])).toBe('doc-two');
  });
});
