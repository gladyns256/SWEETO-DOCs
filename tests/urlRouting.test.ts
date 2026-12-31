import { describe, expect, it } from 'vitest';
import { parseAppRoute, viewToPath } from '../src/utils/urlRouting';

describe('src/utils/urlRouting', () => {
  it('maps primary views to clean URL paths and back', () => {
    expect(viewToPath('landing')).toBe('/');
    expect(viewToPath('library')).toBe('/library');
    expect(viewToPath('templates')).toBe('/templates');
    expect(viewToPath('editor')).toBe('/cv');
    expect(viewToPath('profile')).toBe('/profile');

    expect(parseAppRoute('/library')).toEqual({ view: 'library', studioModal: null });
    expect(parseAppRoute('/templates/')).toEqual({ view: 'templates', studioModal: null });
    expect(parseAppRoute('/CV')).toEqual({ view: 'editor', studioModal: null });
  });

  it('resolves direct studio deep links cleanly', () => {
    expect(parseAppRoute('/pdf-editor')).toEqual({
      view: 'landing',
      studioModal: 'pdf-editor',
    });
    expect(parseAppRoute('/invoices')).toEqual({
      view: 'landing',
      studioModal: 'invoices',
    });
    expect(parseAppRoute('/passport-photo')).toEqual({
      view: 'landing',
      studioModal: 'passport-photo',
    });
    expect(parseAppRoute('/smart-letters')).toEqual({
      view: 'landing',
      studioModal: 'smart-letters',
    });
    expect(parseAppRoute('/tools')).toEqual({
      view: 'landing',
      studioModal: 'converter',
    });
  });

  it('falls back to landing for unknown routes', () => {
    expect(parseAppRoute('/does-not-exist')).toEqual({
      view: 'landing',
      studioModal: null,
    });
  });
});
