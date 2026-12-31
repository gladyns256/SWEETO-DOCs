import { describe, expect, it } from 'vitest';
import { parseAppRoute, publicPageToPath, viewToPath } from '../src/utils/urlRouting';

describe('src/utils/urlRouting', () => {
  it('maps primary app views to clean URL paths and back', () => {
    expect(viewToPath('landing')).toBe('/');
    expect(viewToPath('library')).toBe('/app/dashboard');
    expect(viewToPath('documents')).toBe('/app/documents');
    expect(viewToPath('templates')).toBe('/templates');
    expect(viewToPath('editor')).toBe('/app/cv-builder');
    expect(viewToPath('profile')).toBe('/app/settings');

    expect(parseAppRoute('/app/dashboard')).toMatchObject({ view: 'library', publicPage: null });
    expect(parseAppRoute('/library')).toMatchObject({ view: 'library', publicPage: null });
    expect(parseAppRoute('/app/documents')).toMatchObject({ view: 'documents', publicPage: null });
    expect(parseAppRoute('/app/trash')).toMatchObject({
      view: 'documents',
      docsSubfilter: 'trash',
    });
    expect(parseAppRoute('/app/starred')).toMatchObject({
      view: 'documents',
      docsSubfilter: 'starred',
    });
    expect(parseAppRoute('/CV')).toMatchObject({ view: 'editor', publicPage: null });
  });

  it('resolves direct studio deep links cleanly', () => {
    expect(parseAppRoute('/app/pdf')).toMatchObject({
      view: 'landing',
      studioModal: 'pdf-editor',
    });
    expect(parseAppRoute('/app/business-documents')).toMatchObject({
      view: 'landing',
      studioModal: 'invoices',
    });
    expect(parseAppRoute('/app/photo-studio')).toMatchObject({
      view: 'landing',
      studioModal: 'passport-photo',
    });
    expect(parseAppRoute('/app/converter')).toMatchObject({
      view: 'landing',
      studioModal: 'converter',
    });
  });

  it('resolves all public marketing, feature, pricing, resource & legal pages', () => {
    expect(parseAppRoute('/features').publicPage).toEqual({ kind: 'features' });
    expect(parseAppRoute('/features/word-editor').publicPage).toEqual({
      kind: 'feature-detail',
      slug: 'word-editor',
    });
    expect(parseAppRoute('/features/pdf-editor').publicPage).toEqual({
      kind: 'feature-detail',
      slug: 'pdf-editor',
    });
    expect(parseAppRoute('/pricing').publicPage).toEqual({ kind: 'pricing' });
    expect(parseAppRoute('/resources').publicPage).toEqual({ kind: 'resources' });
    expect(parseAppRoute('/help').publicPage).toEqual({ kind: 'resources' });
    expect(parseAppRoute('/about').publicPage).toEqual({ kind: 'about' });
    expect(parseAppRoute('/contact').publicPage).toEqual({ kind: 'contact' });
    expect(parseAppRoute('/privacy').publicPage).toEqual({ kind: 'legal', section: 'privacy' });
    expect(parseAppRoute('/security').publicPage).toEqual({ kind: 'legal', section: 'security' });

    expect(publicPageToPath({ kind: 'feature-detail', slug: 'invoice-generator' })).toBe(
      '/features/invoice-generator'
    );
    expect(publicPageToPath({ kind: 'pricing' })).toBe('/pricing');
  });

  it('falls back to landing for unknown routes', () => {
    expect(parseAppRoute('/does-not-exist')).toMatchObject({
      view: 'landing',
      studioModal: null,
      publicPage: null,
    });
  });
});
