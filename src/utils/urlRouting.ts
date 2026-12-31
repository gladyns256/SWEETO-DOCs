import { StudioView } from '../types/cv';

export type StudioModalDeepLink =
  | 'pdf-editor'
  | 'converter'
  | 'smart-letters'
  | 'invoices'
  | 'passport-photo'
  | null;

export type PublicFeatureSlug =
  | 'word-editor'
  | 'pdf-editor'
  | 'cv-builder'
  | 'invoice-generator'
  | 'document-converter'
  | 'ai-assistant'
  | 'photo-editor';

export type PublicPageRoute =
  | { kind: 'features' }
  | { kind: 'feature-detail'; slug: PublicFeatureSlug }
  | { kind: 'templates' }
  | { kind: 'template-detail'; slug: string }
  | { kind: 'pricing' }
  | { kind: 'resources' }
  | { kind: 'about' }
  | { kind: 'contact' }
  | { kind: 'legal'; section: 'privacy' | 'terms' | 'cookies' | 'security' };

export type AppDocumentsSubfilter = 'all' | 'recent' | 'starred' | 'shared' | 'trash';

export interface ParsedRoute {
  view: StudioView;
  studioModal: StudioModalDeepLink;
  publicPage: PublicPageRoute | null;
  docsSubfilter?: AppDocumentsSubfilter;
}

const VIEW_TO_PATH: Record<StudioView, string> = {
  landing: '/',
  library: '/app/dashboard',
  documents: '/app/documents',
  templates: '/templates',
  editor: '/app/cv-builder',
  preview: '/app/cv-builder/preview',
  letters: '/app/letter-studio',
  'letter-editor': '/app/letter-studio/edit',
  'letter-preview': '/app/letter-studio/preview',
  profile: '/app/settings',
  auth: '/login',
};

const PATH_TO_VIEW: Record<string, StudioView> = {
  '/': 'landing',
  '/home': 'landing',
  '/library': 'library',
  '/dashboard': 'library',
  '/app/dashboard': 'library',
  '/app/library': 'documents',
  '/documents': 'documents',
  '/app/documents': 'documents',
  '/app/recent': 'documents',
  '/app/starred': 'documents',
  '/app/shared': 'documents',
  '/app/trash': 'documents',
  '/app/templates': 'templates',
  '/cv': 'editor',
  '/cv/edit': 'editor',
  '/app/cv-builder': 'editor',
  '/cv/preview': 'preview',
  '/app/cv-builder/preview': 'preview',
  '/letters': 'letters',
  '/app/letter-studio': 'letters',
  '/letters/edit': 'letter-editor',
  '/app/letter-studio/edit': 'letter-editor',
  '/letters/preview': 'letter-preview',
  '/app/letter-studio/preview': 'letter-preview',
  '/profile': 'profile',
  '/settings': 'profile',
  '/app/settings': 'profile',
  '/auth': 'auth',
  '/login': 'auth',
  '/signup': 'auth',
};

const PATH_TO_SUBFILTER: Record<string, AppDocumentsSubfilter> = {
  '/app/recent': 'recent',
  '/app/starred': 'starred',
  '/app/shared': 'shared',
  '/app/trash': 'trash',
};

const PATH_TO_MODAL: Record<string, StudioModalDeepLink> = {
  '/pdf-editor': 'pdf-editor',
  '/word-editor': 'pdf-editor',
  '/editor': 'pdf-editor',
  '/app/pdf': 'pdf-editor',
  '/app/editor': 'pdf-editor',
  '/app/ai-studio': 'pdf-editor',
  '/converter': 'converter',
  '/tools': 'converter',
  '/app/converter': 'converter',
  '/smart-letters': 'smart-letters',
  '/invoices': 'invoices',
  '/app/business-documents': 'invoices',
  '/passport-photo': 'passport-photo',
  '/photo': 'passport-photo',
  '/app/photo-studio': 'passport-photo',
};

const VALID_FEATURE_SLUGS = new Set<PublicFeatureSlug>([
  'word-editor',
  'pdf-editor',
  'cv-builder',
  'invoice-generator',
  'document-converter',
  'ai-assistant',
  'photo-editor',
]);

export function normalizePathname(pathname: string): string {
  const clean = (pathname || '/').trim().toLowerCase().replace(/\/+$/, '');
  return clean || '/';
}

export function publicPageToPath(page: PublicPageRoute): string {
  switch (page.kind) {
    case 'features':
      return '/features';
    case 'feature-detail':
      return `/features/${page.slug}`;
    case 'templates':
      return '/templates';
    case 'template-detail':
      return `/templates/${page.slug}`;
    case 'pricing':
      return '/pricing';
    case 'resources':
      return '/resources';
    case 'about':
      return '/about';
    case 'contact':
      return '/contact';
    case 'legal':
      return `/${page.section}`;
  }
}

export function parsePublicPage(pathname: string): PublicPageRoute | null {
  const norm = normalizePathname(pathname);
  if (norm === '/features') return { kind: 'features' };
  if (norm.startsWith('/features/')) {
    const slug = norm.slice('/features/'.length) as PublicFeatureSlug;
    if (VALID_FEATURE_SLUGS.has(slug)) {
      return { kind: 'feature-detail', slug };
    }
    return { kind: 'features' };
  }
  if (norm === '/templates') return { kind: 'templates' };
  if (norm.startsWith('/templates/')) {
    const slug = norm.slice('/templates/'.length).trim();
    if (slug) return { kind: 'template-detail', slug };
    return { kind: 'templates' };
  }
  if (norm === '/pricing') return { kind: 'pricing' };
  if (norm === '/resources' || norm === '/help' || norm === '/blog') {
    return { kind: 'resources' };
  }
  if (norm === '/about') return { kind: 'about' };
  if (norm === '/contact') return { kind: 'contact' };
  if (norm === '/privacy') return { kind: 'legal', section: 'privacy' };
  if (norm === '/terms' || norm === '/acceptable-use') {
    return { kind: 'legal', section: 'terms' };
  }
  if (norm === '/cookies') return { kind: 'legal', section: 'cookies' };
  if (norm === '/security') return { kind: 'legal', section: 'security' };
  return null;
}

export function parseAppRoute(pathname: string): ParsedRoute {
  const norm = normalizePathname(pathname);

  const publicPage = parsePublicPage(norm);
  if (publicPage) {
    return { view: 'landing', studioModal: null, publicPage };
  }

  if (norm in PATH_TO_MODAL) {
    return { view: 'landing', studioModal: PATH_TO_MODAL[norm], publicPage: null };
  }

  return {
    view: PATH_TO_VIEW[norm] ?? 'landing',
    studioModal: null,
    publicPage: null,
    docsSubfilter: PATH_TO_SUBFILTER[norm],
  };
}

export function viewToPath(view: StudioView): string {
  return VIEW_TO_PATH[view] ?? '/';
}
