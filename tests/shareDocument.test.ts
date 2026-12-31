import { afterEach, describe, expect, it, vi } from 'vitest';
import { shareRealFile } from '../src/utils/shareDocument';

describe('Real-File WhatsApp Share Engine', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses Web Share Level 2 with an actual File object when supported by the device', async () => {
    const shareMock = vi.fn().mockResolvedValue(undefined);
    const canShareMock = vi.fn().mockReturnValue(true);

    vi.stubGlobal('navigator', {
      share: shareMock,
      canShare: canShareMock,
    });

    const blob = new Blob(['%PDF-1.4 sample'], { type: 'application/pdf' });
    const res = await shareRealFile(blob, 'facture-001.pdf', {
      title: 'Facture 001',
      locale: 'fr',
    });

    expect(res.method).toBe('native-file-share');
    expect(canShareMock).toHaveBeenCalledTimes(1);
    expect(shareMock).toHaveBeenCalledTimes(1);
    const passed = shareMock.mock.calls[0][0];
    expect(Array.isArray(passed.files)).toBe(true);
    expect(passed.files[0]).toBeInstanceOf(File);
    expect(passed.files[0].name).toBe('facture-001.pdf');
    expect(passed.files[0].type).toBe('application/pdf');
  });

  it('handles user cancellation cleanly without throwing', async () => {
    const abortErr = new DOMException('User cancelled', 'AbortError');
    vi.stubGlobal('navigator', {
      share: vi.fn().mockRejectedValue(abortErr),
      canShare: vi.fn().mockReturnValue(true),
    });

    const blob = new Blob(['hello'], { type: 'application/pdf' });
    const res = await shareRealFile(blob, 'cv.pdf', { locale: 'en' });
    expect(res.method).toBe('cancelled');
    expect(res.message).toBe('');
  });
});
