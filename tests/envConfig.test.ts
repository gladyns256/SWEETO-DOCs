import { describe, expect, it } from 'vitest';
import { cleanEnvValue, GEMINI_PRIMARY_MODEL } from '../server/config/env.js';

describe('server/config/env', () => {
  it('strips accidental surrounding double and single quotes and whitespace', () => {
    expect(cleanEnvValue('  "abc-123"  ')).toBe('abc-123');
    expect(cleanEnvValue("  'secret_key' ")).toBe('secret_key');
    expect(cleanEnvValue('plain-value\r\n')).toBe('plain-value');
    expect(cleanEnvValue(undefined)).toBe('');
    expect(cleanEnvValue('')).toBe('');
  });

  it('uses fast validated primary Gemini model', () => {
    expect(GEMINI_PRIMARY_MODEL).toBe('gemini-3.5-flash-lite');
  });
});
