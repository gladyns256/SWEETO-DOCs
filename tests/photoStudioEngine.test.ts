import { describe, expect, it } from 'vitest';
import {
  ALL_STUDIO_FORMATS,
  blendAdjustments,
  FILTER_PRESETS,
  FULL_PHOTO_FORMATS,
  NEUTRAL_ADJUSTMENTS,
  PASSPORT_FORMATS,
  resolveOutputDimensions,
} from '../src/utils/photoStudioEngine';

describe('photoStudioEngine', () => {
  it('provides both full photo editor formats and 300 DPI passport/visa formats', () => {
    expect(FULL_PHOTO_FORMATS.length).toBeGreaterThanOrEqual(8);
    expect(PASSPORT_FORMATS.length).toBeGreaterThanOrEqual(6);
    expect(ALL_STUDIO_FORMATS.length).toBe(FULL_PHOTO_FORMATS.length + PASSPORT_FORMATS.length);

    const eu = PASSPORT_FORMATS.find((f) => f.id === 'passport_eu');
    const us = PASSPORT_FORMATS.find((f) => f.id === 'passport_us');
    const ca = PASSPORT_FORMATS.find((f) => f.id === 'visa_canada');
    expect(eu).toMatchObject({ mmW: 35, mmH: 45, pxW: 413, pxH: 531, isPassport: true });
    expect(us).toMatchObject({ mmW: 51, mmH: 51, pxW: 600, pxH: 600, isPassport: true });
    expect(ca).toMatchObject({ mmW: 50, mmH: 70, pxW: 591, pxH: 827, isPassport: true });
  });

  it('resolves original aspect ratio with 90-degree rotation & max edge cap', () => {
    const origFmt = FULL_PHOTO_FORMATS.find((f) => f.id === 'original')!;
    const normal = resolveOutputDimensions(origFmt, 4000, 2000, 0, 0, 0);
    expect(normal).toEqual({ pxW: 2000, pxH: 1000 });

    const rotated = resolveOutputDimensions(origFmt, 4000, 2000, 0, 0, 90);
    expect(rotated).toEqual({ pxW: 1000, pxH: 2000 });
  });

  it('resolves custom pixel dimensions within safe bounds', () => {
    const customFmt = FULL_PHOTO_FORMATS.find((f) => f.id === 'custom')!;
    expect(resolveOutputDimensions(customFmt, 1000, 800, 1920, 1080, 0)).toEqual({
      pxW: 1920,
      pxH: 1080,
    });
    expect(resolveOutputDimensions(customFmt, 1000, 800, 50, 9000, 0)).toEqual({
      pxW: 100,
      pxH: 4000,
    });
  });

  it('blends filter presets cleanly by strength (0%, 50%, 100%)', () => {
    expect(FILTER_PRESETS.length).toBeGreaterThanOrEqual(15);
    const noir = FILTER_PRESETS.find((p) => p.id === 'noir')!;
    expect(blendAdjustments(noir.adjustments, 0)).toEqual(NEUTRAL_ADJUSTMENTS);
    expect(blendAdjustments(noir.adjustments, 100)).toEqual(noir.adjustments);

    const half = blendAdjustments(noir.adjustments, 50);
    expect(half.saturate).toBe(50);
    expect(half.contrast).toBe(Math.round((100 + noir.adjustments.contrast) / 2));
  });
});
