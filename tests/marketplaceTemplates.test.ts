import { describe, expect, it } from 'vitest';
import {
  ALL_MARKETPLACE_TEMPLATES,
  findMarketplaceTemplateBySlug,
} from '../src/data/marketplaceTemplates';
import { parseAppRoute, publicPageToPath } from '../src/utils/urlRouting';

describe('src/data/marketplaceTemplates', () => {
  it('includes structured templates across all 6 required categories', () => {
    const categories = new Set(ALL_MARKETPLACE_TEMPLATES.map((t) => t.category));
    expect(categories.has('cv')).toBe(true);
    expect(categories.has('business')).toBe(true);
    expect(categories.has('letters')).toBe(true);
    expect(categories.has('education')).toBe(true);
    expect(categories.has('productivity')).toBe(true);
    expect(categories.has('personal')).toBe(true);
    expect(ALL_MARKETPLACE_TEMPLATES.length).toBeGreaterThanOrEqual(60);
  });

  it('has unique slugs and resolves lookup by slug cleanly', () => {
    const slugs = ALL_MARKETPLACE_TEMPLATES.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);

    const invoice = findMarketplaceTemplateBySlug('business-invoice-fcfa');
    expect(invoice?.category).toBe('business');
    expect(invoice?.editorTarget).toBe('invoice');

    const apa = findMarketplaceTemplateBySlug('apa-academic-research-paper');
    expect(apa?.category).toBe('education');
    expect(apa?.wordSeedBlocks?.length).toBeGreaterThan(3);
  });

  it('routes /templates, /templates/:slug, /app/templates, and /app/library cleanly', () => {
    expect(parseAppRoute('/templates').publicPage).toEqual({ kind: 'templates' });
    expect(parseAppRoute('/templates/business-invoice-fcfa').publicPage).toEqual({
      kind: 'template-detail',
      slug: 'business-invoice-fcfa',
    });
    expect(publicPageToPath({ kind: 'template-detail', slug: 'apa-academic-research-paper' })).toBe(
      '/templates/apa-academic-research-paper'
    );
    expect(parseAppRoute('/app/templates').view).toBe('templates');
    expect(parseAppRoute('/app/library').view).toBe('documents');
  });
});
