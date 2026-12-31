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
  library: '/library',
  documents: '/documents',
  templates: '/templates',
  editor: '/cv',
  preview: '/cv/preview',
  letters: '/letters',
  'letter-editor': '/letters/edit',
  'letter-preview': '/letters/preview',
  profile: '/profile',
  auth: '/auth',
};

const PATH_TO_VIEW: Record<string, StudioView> = {
  '/': 'landing',
  '/home': 'landing',
  '/library': 'library',
  '/documents': 'documents',
  '/dashboard': 'library',
  '/templates': 'templates',
  '/cv': 'editor',
  '/cv/edit': 'editor',
  '/cv/preview': 'preview',
  '/letters': 'letters',
  '/letters/edit': 'letter-editor',
  '/letters/preview': 'letter-preview',
  '/profile': 'profile',
  '/auth': 'auth',
  '/login': 'auth',
  '/signup': 'auth',
};

const PATH_TO_MODAL: Record<string, StudioModalDeepLink> = {
  '/pdf-editor': 'pdf-editor',
  '/word-editor': 'pdf-editor',
  '/editor': 'pdf-editor',
  '/converter': 'converter',
  '/tools': 'converter',
  '/smart-letters': 'smart-letters',
  '/invoices': 'invoices',
  '/passport-photo': 'passport-photo',
  '/photo': 'passport-photo',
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
