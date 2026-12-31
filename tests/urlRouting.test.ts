import { describe, expect, it } from 'vitest';
import { parseAppRoute, viewToPath } from '../src/utils/urlRouting';

describe('src/utils/urlRouting', () => {
  it('maps primary views to clean URL paths and back', () => {
    expect(viewToPath('landing')).toBe('/');
    expect(viewToPath('library')).toBe('/app/dashboard');
    expect(viewToPath('documents')).toBe('/app/documents');
    expect(viewToPath('templates')).toBe('/templates');
    expect(viewToPath('editor')).toBe('/app/cv-builder');
    expect(viewToPath('profile')).toBe('/app/settings');

    expect(parseAppRoute('/app/dashboard')).toEqual({ view: 'library', studioModal: null });
    expect(parseAppRoute('/library')).toEqual({ view: 'library', studioModal: null });
    expect(parseAppRoute('/app/documents')).toEqual({ view: 'documents', studioModal: null });
    expect(parseAppRoute('/templates/')).toEqual({ view: 'templates', studioModal: null });
    expect(parseAppRoute('/CV')).toEqual({ view: 'editor', studioModal: null });
  });

  it('resolves direct studio deep links cleanly', () => {
    expect(parseAppRoute('/app/pdf')).toEqual({
      view: 'landing',
      studioModal: 'pdf-editor',
    });
    expect(parseAppRoute('/app/business-documents')).toEqual({
      view: 'landing',
      studioModal: 'invoices',
    });
    expect(parseAppRoute('/app/photo-studio')).toEqual({
      view: 'landing',
      studioModal: 'passport-photo',
    });
    expect(parseAppRoute('/smart-letters')).toEqual({
      view: 'landing',
      studioModal: 'smart-letters',
    });
    expect(parseAppRoute('/app/converter')).toEqual({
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
