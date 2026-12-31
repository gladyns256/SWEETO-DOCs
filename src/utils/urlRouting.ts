import { StudioView } from '../types/cv';

export type StudioModalDeepLink =
  | 'pdf-editor'
  | 'converter'
  | 'smart-letters'
  | 'invoices'
  | 'passport-photo'
  | null;

export interface ParsedRoute {
  view: StudioView;
  studioModal: StudioModalDeepLink;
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
  auth: '/auth',
};

const PATH_TO_VIEW: Record<string, StudioView> = {
  '/': 'landing',
  '/home': 'landing',
  '/library': 'library',
  '/dashboard': 'library',
  '/app/dashboard': 'library',
  '/documents': 'documents',
  '/app/documents': 'documents',
  '/templates': 'templates',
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

export function normalizePathname(pathname: string): string {
  const clean = (pathname || '/').trim().toLowerCase().replace(/\/+$/, '');
  return clean || '/';
}

export function parseAppRoute(pathname: string): ParsedRoute {
  const norm = normalizePathname(pathname);
  if (norm in PATH_TO_MODAL) {
    return { view: 'landing', studioModal: PATH_TO_MODAL[norm] };
  }
  return {
    view: PATH_TO_VIEW[norm] ?? 'landing',
    studioModal: null,
  };
}

export function viewToPath(view: StudioView): string {
  return VIEW_TO_PATH[view] ?? '/';
}
