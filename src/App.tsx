import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ClipboardCheck,
  CloudCheck,
  Download,
  FileSearch,
  FileText,
  Loader2,
  Menu,
  MoreVertical,
  UserCircle2,
} from 'lucide-react';
import { AccordionCVEditor } from './components/AccordionCVEditor';
import { AIAssistantDrawer } from './components/AIAssistantDrawer';
import { AIDraftModal } from './components/AIDraftModal';
import { AIReviewModal } from './components/AIReviewModal';
import { AppSidebarDrawer } from './components/AppSidebarDrawer';
import { AuthenticatedUser, AuthPage } from './components/AuthPage';
import type { CareerSuiteTabId } from './components/CareerSuiteModal';
import { CookieConsentBanner } from './components/CookieConsentBanner';
import { CountryResidenceModal } from './components/CountryResidenceModal';
import { CoverLetterEditor } from './components/CoverLetterEditor';
import { CoverLetterPreview } from './components/CoverLetterPreview';
import { CVDocumentPreview } from './components/CVDocumentPreview';
import type { ConverterToolId } from './components/DocumentConverterModal';
import type { DocumentEditorSeed } from './components/DocumentEditorModal';
import { FreeCVToolsModal, FreeCVToolTab } from './components/FreeCVToolsModal';
import { RedesignedHomePage } from './components/RedesignedHomePage';
import { HelpGuideModal } from './components/HubUtilityModals';
import { LegalInfoModal, LegalTabId } from './components/LegalInfoModal';
import { LinkedinImportModal } from './components/LinkedinImportModal';
import { ResignationLetterModal } from './components/ResignationLetterModal';
import { AppNotificationItem, NotificationToggle } from './components/NotificationToggle';
import { PreviewDesk } from './components/PreviewDesk';
import { ProfilePage } from './components/ProfilePage';
import { ExportPaymentModal } from './components/ExportPaymentModal';
import { TemplateExtractorModal } from './components/TemplateExtractorModal';
import {
  TemplateShelfTab,
  UnlockModalReason,
  UnlockTemplatesModal,
} from './components/TemplatesHubView';
import { WorkspaceHub } from './components/WorkspaceHub';
import { AppShell, ShellNavId } from './components/AppShell';
import { UnifiedDashboardView } from './components/UnifiedDashboardView';
import {
  DocumentsFilterView,
  UnifiedDocumentsView,
} from './components/UnifiedDocumentsView';
import { PublicPagesView } from './components/PublicPagesView';
import { TemplatesMarketplaceView } from './components/TemplatesMarketplaceView';
import { MarketplaceTemplate } from './data/marketplaceTemplates';
import { createBlockId } from './utils/documentEditor';
import {
  parseAppRoute,
  PublicFeatureSlug,
  PublicPageRoute,
  publicPageToPath,
  viewToPath,
} from './utils/urlRouting';
import { applyTheme, AppTheme, getStoredTheme } from './utils/theme';
import {
  buildUnifiedLibraryItems,
  createFolderInMeta,
  deleteFolderInMeta,
  LibraryDocKind,
  LibraryMetaState,
  loadLibraryMeta,
  moveDocsToFolderInMeta,
  moveDocsToTrashInMeta,
  purgeDocsFromMeta,
  restoreDocsFromTrashInMeta,
  saveLibraryMeta,
  toggleStarInMeta,
} from './utils/documentLibrary';

import { lazyWithReload } from './utils/lazyWithReload';

const CareerSuiteModal = lazyWithReload(() =>
  import('./components/CareerSuiteModal').then((m) => ({ default: m.CareerSuiteModal }))
);
const DocumentConverterModal = lazyWithReload(() =>
  import('./components/DocumentConverterModal').then((m) => ({
    default: m.DocumentConverterModal,
  }))
);
const DocumentEditorModal = lazyWithReload(() =>
  import('./components/DocumentEditorModal').then((m) => ({ default: m.DocumentEditorModal }))
);
const HeadshotProModal = lazyWithReload(() =>
  import('./components/HeadshotProModal').then((m) => ({ default: m.HeadshotProModal }))
);
const InvoiceStudioModal = lazyWithReload(() =>
  import('./components/InvoiceStudioModal').then((m) => ({ default: m.InvoiceStudioModal }))
);
const SmartLetterStudioModal = lazyWithReload(() =>
  import('./components/SmartLetterStudioModal').then((m) => ({
    default: m.SmartLetterStudioModal,
  }))
);
import {
  detectDeviceLocale,
  isLocaleManuallySet,
  setLocaleManuallySet,
  STRINGS,
} from './data/i18n';
import {
  CountryOption,
  findCountryByCode,
  getCountryLabel,
  loadResidenceCountry,
  saveResidenceCountry,
} from './data/countries';
import {
  CORE_SECTION_KEYS,
  createBlankCoverLetter,
  createBlankDocument,
  createId,
  TEMPLATE_CATALOG,
} from './data/presets';
import {
  compressImageFileToBase64,
  cropPortraitFromImageFile,
  isLegacyDocFile,
  MAX_UPLOAD_FILE_BYTES,
  PortraitBox,
  readApiJson,
  resolveUploadMimeType,
} from './utils/fileUpload';
import { extractPdfTextInBrowser } from './utils/documentConverter';
import {
  COVER_LETTER_TEMPLATES,
  getCoverLetterTemplateMeta,
  resolveCoverLetterTemplateId,
} from './data/coverLetterTemplates';
import {
  ALL_PROFESSION_TEMPLATES,
  buildProfessionCVDocument,
  ProfessionTemplatePreset,
} from './data/professionTemplates';
import {
  FREE_UPLOAD_LIMIT,
  getCurrentMonthKey,
  getTodayDateKey,
  isCoverLetterTemplateLocked,
  isExtractedTemplateLocked,
  isLayoutTemplateLocked,
  isProfessionTemplateLocked,
  PASS_24H_PRICE_FCFA,
  PRO_CV_TEMPLATE_LIMIT,
  PRO_DAILY_UPLOAD_LIMIT,
  PRO_LETTER_TEMPLATE_LIMIT,
  PRO_MAX_DEVICES,
  PRO_MONTHLY_EXTRACT_LIMIT,
  PRO_MONTHLY_PRICE_FCFA,
  SINGLE_EXPORT_PRICE_FCFA,
  UserPlanTier,
  YEARLY_MONTHLY_EQUIVALENT_FCFA,
  YEARLY_PRICE_FCFA,
  normalizePlanTier,
} from './data/templateAccess';
import {
  BuiltInTemplateId,
  CoverLetterDocument,
  CoverLetterTemplateId,
  CVAccentId,
  CVDocument,
  CVSectionKey,
  CVTemplateId,
  ExtractedTemplateConfig,
  PersonalOptionalFieldKey,
  ProfileDefaults,
  StudioView,
  UILocale,
} from './types/cv';
import {
  countDocumentWords,
  exportDocumentAsJSON,
  exportDocumentAsMarkdown,
  exportLetterAsJSON,
  exportLetterAsMarkdown,
  parsePlainTextProfile,
} from './utils/cvExport';
import {
  buildDocumentWordBlob,
  buildLetterWordBlob,
  exportDocumentAsWord,
  exportLetterAsWord,
} from './utils/wordExport';
import { shareRealFile } from './utils/shareDocument';
import {
  loadTrackedJobs,
  saveTrackedJobs,
  TrackedJobApplication,
} from './utils/jobTrackerStorage';
import {
  DailyQuotaRecord,
  generateUserAccountId,
  getActiveUserId,
  getUserStorageKeys,
  loadOwnerTokens,
  loadUserAccounts,
  loadUserDailyUploads,
  loadUserMonthlyExtracts,
  loadUserPaidExports,
  loadUserPlanTier,
  loadUserUploadCount,
  markDeviceSignedIn,
  MonthlyQuotaRecord,
  purgeAllWorkspaceStorage,
  purgeUserWorkspaceData,
  removeOwnerToken,
  saveOwnerToken,
  saveUserAccounts,
  saveUserDailyUploads,
  saveUserMonthlyExtracts,
  saveUserPaidExports,
  saveUserPlanTier,
  saveUserUploadCount,
  setActiveUserId,
  upsertAuthenticatedAccount,
  UserWorkspaceAccount,
  wasDeviceSignedIn,
} from './utils/userWorkspace';

const MAX_HISTORY = 30;

const EMPTY_PROFILE_DEFAULTS: ProfileDefaults = {
  firstName: '',
  lastName: '',
  role: '',
  email: '',
  phone: '',
  address: '',
  postalCode: '',
  city: '',
  photoUrl: '',
};

function loadUserLocale(userId: string): UILocale {
  if (isLocaleManuallySet()) {
    try {
      const saved = localStorage.getItem(getUserStorageKeys(userId).locale);
      if (saved === 'fr' || saved === 'en') return saved;
    } catch {
      // Ignore
    }
  }
  return detectDeviceLocale();
}

function loadUserDefaults(userId: string): ProfileDefaults {
  try {
    const raw = localStorage.getItem(getUserStorageKeys(userId).defaults);
    if (!raw) return EMPTY_PROFILE_DEFAULTS;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return { ...EMPTY_PROFILE_DEFAULTS, ...parsed };
    }
  } catch {
    // Ignore
  }
  return EMPTY_PROFILE_DEFAULTS;
}

function isUntouchedStarterDocument(doc: CVDocument): boolean {
  if (!doc || !doc.personal) return false;
  if (doc.id === 'cv_untitled_fresh' && doc.personal.email === 'clara@lindholm.studio') {
    return true;
  }
  if (doc.id === 'cv_marcus_vance' && doc.personal.email === 'marcus.vance@protonmail.com') {
    return true;
  }
  return false;
}

function isUntouchedStarterLetter(letter: CoverLetterDocument): boolean {
  if (!letter || !letter.personal) return false;
  return letter.id === 'ltr_clara_nordic' && letter.personal.email === 'clara@lindholm.studio';
}

function loadUserDocuments(userId: string, isBrandNew = false): CVDocument[] {
  if (isBrandNew) {
    return [];
  }
  try {
    const raw = localStorage.getItem(getUserStorageKeys(userId).docs);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (d): d is CVDocument =>
          Boolean(d?.personal) &&
          'firstName' in d.personal &&
          !isUntouchedStarterDocument(d)
      );
    }
  } catch {
    // Fallback to empty personal workspace
  }
  return [];
}

function loadUserActiveDocId(userId: string, fallbackDocs: CVDocument[]): string {
  if (fallbackDocs.length === 0) return '';
  try {
    const saved = localStorage.getItem(getUserStorageKeys(userId).activeDocId);
    if (saved && fallbackDocs.some((d) => d.id === saved)) return saved;
  } catch {
    // Ignore
  }
  return fallbackDocs[0]?.id || '';
}

function loadUserLetters(userId: string, isBrandNew = false): CoverLetterDocument[] {
  if (isBrandNew) {
    return [];
  }
  try {
    const raw = localStorage.getItem(getUserStorageKeys(userId).letters);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (l): l is CoverLetterDocument => Boolean(l) && !isUntouchedStarterLetter(l)
      );
    }
  } catch {
    // Fallback to empty personal workspace
  }
  return [];
}

function loadUserActiveLetterId(userId: string, fallbackLetters: CoverLetterDocument[]): string {
  try {
    const saved = localStorage.getItem(getUserStorageKeys(userId).activeLetterId);
    if (saved && fallbackLetters.some((l) => l.id === saved)) return saved;
  } catch {
    // Ignore
  }
  return fallbackLetters[0]?.id || '';
}

function loadUserLocalTemplates(userId: string): ExtractedTemplateConfig[] {
  try {
    const raw = localStorage.getItem(getUserStorageKeys(userId).templatesCache);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Ignore
  }
  return [];
}

function isExtractedCoverLetterId(id: string): boolean {
  return id.startsWith('extracted_');
}

function readFileBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const idx = dataUrl.indexOf(',');
      if (idx === -1) reject(new Error('Could not read file'));
      else resolve(dataUrl.slice(idx + 1));
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

function countLetterWords(letter: CoverLetterDocument): number {
  const text = [letter.subject, letter.greeting, letter.body, letter.closing]
    .join(' ')
    .trim();
  return text ? text.split(/\s+/).length : 0;
}

export default function App() {
  const [accounts, setAccounts] = useState<UserWorkspaceAccount[]>(() => loadUserAccounts());
  const [currentUserId, setCurrentUserId] = useState<string>(() => {
    const initialAccounts = loadUserAccounts();
    return getActiveUserId(initialAccounts);
  });
  const [authUser, setAuthUser] = useState<AuthenticatedUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const hydratedAuthUserIdRef = useRef<string | null>(null);
  const skipNextSyncRef = useRef(false);
  const syncTimerRef = useRef<number | null>(null);
  const [syncReadyTick, setSyncReadyTick] = useState(0);

  const currentUser = useMemo<UserWorkspaceAccount>(
    () =>
      accounts.find((a) => a.id === currentUserId) ||
      accounts[0] || {
        id: currentUserId,
        displayName: 'Personal Workspace',
        createdAt: new Date().toISOString(),
      },
    [accounts, currentUserId]
  );

  const [locale, setLocale] = useState<UILocale>(() => loadUserLocale(currentUserId));
  const [theme, setTheme] = useState<AppTheme>(() => getStoredTheme());
  const [workspaceMode, setWorkspaceMode] = useState<'personal' | 'business'>('personal');
  const [shellSearchQuery, setShellSearchQuery] = useState('');
  const [docsFilterView, setDocsFilterView] = useState<DocumentsFilterView>(
    () => parseAppRoute(typeof window !== 'undefined' ? window.location.pathname : '/').docsSubfilter || 'all'
  );
  const [activePublicPage, setActivePublicPage] = useState<PublicPageRoute | null>(
    () => parseAppRoute(typeof window !== 'undefined' ? window.location.pathname : '/').publicPage
  );
  const [libraryMeta, setLibraryMeta] = useState<LibraryMetaState>(() =>
    loadLibraryMeta(currentUserId)
  );

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    setLibraryMeta(loadLibraryMeta(currentUserId));
  }, [currentUserId]);

  useEffect(() => {
    saveLibraryMeta(currentUserId, libraryMeta);
  }, [currentUserId, libraryMeta]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);
  const [documents, setDocuments] = useState<CVDocument[]>(() =>
    loadUserDocuments(currentUserId)
  );
  const [letters, setLetters] = useState<CoverLetterDocument[]>(() =>
    loadUserLetters(currentUserId)
  );
  const [localExtractedTemplates, setLocalExtractedTemplates] = useState<
    ExtractedTemplateConfig[]
  >(() => loadUserLocalTemplates(currentUserId));
  const [communityTemplates, setCommunityTemplates] = useState<ExtractedTemplateConfig[]>([]);
  const [ownerTokensMap, setOwnerTokensMap] = useState<Record<string, string>>(() =>
    loadOwnerTokens(currentUserId)
  );

  const [activeDocId, setActiveDocId] = useState<string>(() =>
    loadUserActiveDocId(currentUserId, loadUserDocuments(currentUserId))
  );
  const [activeLetterId, setActiveLetterId] = useState<string>(() =>
    loadUserActiveLetterId(currentUserId, loadUserLetters(currentUserId))
  );

  const extractedTemplates = useMemo<ExtractedTemplateConfig[]>(() => {
    const seen = new Set<string>();
    const merged: ExtractedTemplateConfig[] = [];
    for (const tpl of [...communityTemplates, ...localExtractedTemplates]) {
      if (!tpl?.id || seen.has(tpl.id)) continue;
      seen.add(tpl.id);
      merged.push(tpl);
    }
    return merged;
  }, [communityTemplates, localExtractedTemplates]);

  const ownedTemplateIds = useMemo<Set<string>>(() => {
    const ids = new Set<string>(Object.keys(ownerTokensMap));
    for (const tpl of localExtractedTemplates) {
      if (!tpl.isCommunity || tpl.createdById === currentUser.id) {
        ids.add(tpl.id);
      }
    }
    return ids;
  }, [ownerTokensMap, localExtractedTemplates, currentUser.id]);

  const initialRoute = useMemo(
    () =>
      parseAppRoute(typeof window !== 'undefined' ? window.location.pathname : '/'),
    []
  );

  const [navState, setNavState] = useState<{
    current: StudioView;
    history: StudioView[];
  }>(() => ({ current: initialRoute.view, history: [] }));
  const view = navState.current;

  const navigateTo = useCallback((nextView: StudioView) => {
    setActivePublicPage(null);
    setNavState((prev) => {
      if (prev.current === nextView) return prev;
      try {
        const nextPath = viewToPath(nextView);
        if (window.location.pathname !== nextPath) {
          window.history.pushState({ view: nextView }, '', nextPath);
        }
      } catch {
        // Ignore history API restrictions
      }
      return {
        current: nextView,
        history: [...prev.history.slice(-19), prev.current],
      };
    });
  }, []);

  const navigateToPublicPage = useCallback((page: PublicPageRoute) => {
    setActivePublicPage(page);
    setNavState((prev) => ({ current: 'landing', history: [...prev.history.slice(-19), prev.current] }));
    try {
      const nextPath = publicPageToPath(page);
      if (window.location.pathname !== nextPath) {
        window.history.pushState({ publicPage: page }, '', nextPath);
      }
    } catch {
      // Ignore history API restrictions
    }
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseAppRoute(window.location.pathname);
      setActivePublicPage(parsed.publicPage);
      if (parsed.docsSubfilter) setDocsFilterView(parsed.docsSubfilter);
      setNavState((prev) =>
        prev.current === parsed.view ? prev : { current: parsed.view, history: prev.history }
      );
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleHeaderBack = useCallback(() => {
    setNavState((prev) => {
      let target: StudioView = 'landing';
      let nextHistory: StudioView[] = [];
      if (prev.history.length > 0) {
        target = prev.history[prev.history.length - 1];
        nextHistory = prev.history.slice(0, -1);
      } else if (prev.current === 'preview') {
        target = 'editor';
      } else if (prev.current === 'letter-preview') {
        target = 'letter-editor';
      }
      try {
        const nextPath = viewToPath(target);
        if (window.location.pathname !== nextPath) {
          window.history.pushState({ view: target }, '', nextPath);
        }
      } catch {
        // Ignore history API restrictions
      }
      return { current: target, history: nextHistory };
    });
  }, []);

  const [expandedSection, setExpandedSection] = useState<'personal' | CVSectionKey | null>(
    'personal'
  );
  const [past, setPast] = useState<CVDocument[]>([]);
  const [future, setFuture] = useState<CVDocument[]>([]);
  const [topMenuOpen, setTopMenuOpen] = useState(false);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);

  useEffect(() => {
    if (!topMenuOpen && !downloadMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTopMenuOpen(false);
        setDownloadMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [topMenuOpen, downloadMenuOpen]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [templatesTab, setTemplatesTab] = useState<TemplateShelfTab>('professions');
  const [linkedinModalOpen, setLinkedinModalOpen] = useState(false);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [aiDraftModal, setAiDraftModal] = useState<'cv' | 'letter' | null>(null);
  const [aiReviewModal, setAiReviewModal] = useState<{
    kind: 'cv' | 'letter';
    tab: 'review' | 'tailor';
  } | null>(null);
  const [residenceCountryCode, setResidenceCountryCode] = useState<string>(() =>
    loadResidenceCountry()
  );
  const [countryModalOpen, setCountryModalOpen] = useState<boolean>(
    () => !loadResidenceCountry()
  );
  const [legalTab, setLegalTab] = useState<LegalTabId | null>(null);
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);
  const [templateModalMode, setTemplateModalMode] = useState<'cv' | 'letter'>('cv');
  const [planTier, setPlanTier] = useState<UserPlanTier>(() =>
    loadUserPlanTier(currentUserId)
  );
  const proUnlocked = planTier !== 'free';
  const [uploadCount, setUploadCount] = useState<number>(() =>
    loadUserUploadCount(currentUserId)
  );
  const [dailyUploads, setDailyUploads] = useState<DailyQuotaRecord>(() =>
    loadUserDailyUploads(currentUserId, getTodayDateKey())
  );
  const [monthlyExtracts, setMonthlyExtracts] = useState<MonthlyQuotaRecord>(() =>
    loadUserMonthlyExtracts(currentUserId, getCurrentMonthKey())
  );
  const [paidExportIds, setPaidExportIds] = useState<string[]>(() =>
    loadUserPaidExports(currentUserId)
  );

  const todayKey = getTodayDateKey();
  const currentMonthKey = getCurrentMonthKey();
  const dailyUploadCount = dailyUploads.date === todayKey ? dailyUploads.count : 0;
  const monthlyExtractCount =
    monthlyExtracts.month === currentMonthKey ? monthlyExtracts.count : 0;
  const [unlockModal, setUnlockModal] = useState<{
    open: boolean;
    templateName?: string;
    reason?: UnlockModalReason;
  }>({
    open: false,
  });
  const [exportPaymentModal, setExportPaymentModal] = useState<{
    open: boolean;
    docId: string;
    documentTitle: string;
    documentKind: 'cv' | 'letter' | 'document';
    actionLabel: string;
    isPrint: boolean;
    execute: () => void | Promise<void>;
  } | null>(null);
  const [pass24hUntil, setPass24hUntil] = useState<number>(() => {
    try {
      const raw = Number(localStorage.getItem('sweeto_pass24h_until') || '0');
      return Number.isFinite(raw) ? raw : 0;
    } catch {
      return 0;
    }
  });
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [resignationModalOpen, setResignationModalOpen] = useState(false);
  const [smartLetterStudioOpen, setSmartLetterStudioOpen] = useState(
    () => initialRoute.studioModal === 'smart-letters'
  );
  const [invoiceStudioOpen, setInvoiceStudioOpen] = useState(
    () => initialRoute.studioModal === 'invoices'
  );
  const [headshotModalOpen, setHeadshotModalOpen] = useState(
    () => initialRoute.studioModal === 'passport-photo'
  );
  const [freeToolTab, setFreeToolTab] = useState<FreeCVToolTab | null>(null);
  const [converterTool, setConverterTool] = useState<ConverterToolId | null>(() =>
    initialRoute.studioModal === 'converter' ? 'pdf-to-word' : null
  );
  const [docEditorSeed, setDocEditorSeed] = useState<DocumentEditorSeed | null>(() =>
    initialRoute.studioModal === 'pdf-editor' ? { mode: 'hub' } : null
  );
  const [careerSuiteTab, setCareerSuiteTab] = useState<CareerSuiteTabId | null>(null);
  const [trackedJobs, setTrackedJobs] = useState<TrackedJobApplication[]>(() =>
    loadTrackedJobs(currentUserId)
  );
  const [profileDefaults, setProfileDefaults] = useState<ProfileDefaults>(() =>
    loadUserDefaults(currentUserId)
  );
  const [importingDocument, setImportingDocument] = useState(false);
  const [importingLetter, setImportingLetter] = useState(false);
  const [printTarget, setPrintTarget] = useState<
    | { type: 'cv'; doc: CVDocument }
    | { type: 'letter'; letter: CoverLetterDocument }
    | null
  >(null);
  const [toast, setToast] = useState<{ message: string; tone: 'neutral' | 'error' } | null>(
    null
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('vellum_notifications_enabled_v1');
      if (saved === 'false') return false;
    } catch {
      // Ignore storage errors
    }
    return true;
  });
  const [notifications, setNotifications] = useState<AppNotificationItem[]>([]);
  const notificationsEnabledRef = useRef(notificationsEnabled);
  useEffect(() => {
    notificationsEnabledRef.current = notificationsEnabled;
    try {
      localStorage.setItem('vellum_notifications_enabled_v1', String(notificationsEnabled));
    } catch {
      // Ignore storage errors
    }
  }, [notificationsEnabled]);

  const s = STRINGS[locale];
  const fallbackBlankDoc = useMemo(
    () => createBlankDocument(locale, s.untitledCv),
    [locale, s.untitledCv]
  );
  const activeDoc =
    documents.find((d) => d.id === activeDocId) || documents[0] || fallbackBlankDoc;
  const activeLetter = useMemo(
    () =>
      letters.find((l) => l.id === activeLetterId) ||
      letters[0] ||
      createBlankCoverLetter(locale, documents.length > 0 ? activeDoc : undefined),
    [letters, activeLetterId, locale, documents.length, activeDoc]
  );

  useEffect(() => {
    if (documents.length === 0) {
      if (activeDocId !== '') setActiveDocId('');
      return;
    }
    if (activeDoc && activeDoc.id !== activeDocId) {
      setActiveDocId(activeDoc.id);
    }
  }, [documents.length, activeDoc, activeDocId]);

  useEffect(() => {
    const keys = getUserStorageKeys(currentUserId);
    try {
      localStorage.setItem(keys.docs, JSON.stringify(documents));
      localStorage.setItem(keys.activeDocId, documents.length > 0 ? activeDoc.id : '');
      localStorage.setItem(keys.letters, JSON.stringify(letters));
      localStorage.setItem(keys.activeLetterId, letters.length > 0 ? activeLetter.id : '');
      localStorage.setItem(keys.templatesCache, JSON.stringify(localExtractedTemplates));
      localStorage.setItem(keys.defaults, JSON.stringify(profileDefaults));
      if (isLocaleManuallySet()) {
        localStorage.setItem(keys.locale, locale);
      }
      saveUserPlanTier(currentUserId, planTier);
      saveTrackedJobs(trackedJobs, currentUserId);
    } catch {
      // Ignore storage quota errors
    }
  }, [
    currentUserId,
    documents,
    activeDoc.id,
    letters,
    activeLetter.id,
    localExtractedTemplates,
    profileDefaults,
    locale,
    planTier,
    trackedJobs,
  ]);

  // Keep <html lang>, <title>, and meta descriptions synced with active language
  useEffect(() => {
    document.documentElement.lang = locale;
    const nextTitle =
      locale === 'fr'
        ? 'SWEETO DOCs — Créateur de CV & Lettres'
        : 'SWEETO DOCs — CV & Cover Letters Studio';
    const nextDesc =
      locale === 'fr'
        ? 'Créez des CV et lettres de motivation professionnels avec aperçu en direct A4/Lettre US, modèles soignés et export PDF ou Word.'
        : 'Editorial CV and cover letter creator with live A4 and US Letter preview, curated templates, multi-document drafts, and PDF or Word export.';
    document.title = nextTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', nextDesc);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', nextTitle);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', nextDesc);
  }, [locale]);

  // Automatically follow device language changes when user hasn't manually overridden language
  useEffect(() => {
    const handleLanguageChange = () => {
      if (!isLocaleManuallySet()) {
        setLocale(detectDeviceLocale());
      }
    };
    window.addEventListener('languagechange', handleLanguageChange);
    return () => window.removeEventListener('languagechange', handleLanguageChange);
  }, []);

  const handleToggleLocale = useCallback(() => {
    setLocale((prev) => {
      const next: UILocale = prev === 'en' ? 'fr' : 'en';
      setLocaleManuallySet(true);
      try {
        localStorage.setItem(getUserStorageKeys(currentUserId).locale, next);
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, [currentUserId]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/community-templates')
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (cancelled || !payload || !Array.isArray(payload.templates)) return;
        setCommunityTemplates(payload.templates);
      })
      .catch(() => {
        // Keep working with local templates if server is unreachable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const showToast = useCallback((message: string, tone: 'neutral' | 'error' = 'neutral') => {
    if (notificationsEnabledRef.current || tone === 'error') {
      const entry: AppNotificationItem = {
        id: createId('ntf'),
        message,
        tone,
        createdAt: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => [entry, ...prev].slice(0, 25));
      setToast({ message, tone });
    }
  }, []);

  const handleToggleNotifications = useCallback(() => {
    setNotificationsEnabled((prev) => {
      const next = !prev;
      notificationsEnabledRef.current = next;
      if (!next) {
        setToast((cur) => (cur?.tone === 'error' ? cur : null));
      } else {
        setToast({
          message:
            locale === 'fr'
              ? 'Notifications activées'
              : 'Notifications turned on',
          tone: 'neutral',
        });
      }
      return next;
    });
  }, [locale]);

  const handleMarkNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  }, []);

  const handleMarkAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  }, []);

  const handleClearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const handleAfterPrint = () => setPrintTarget(null);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => window.removeEventListener('afterprint', handleAfterPrint);
  }, []);

  const triggerPrintDocument = useCallback(
    (
      target:
        | { type: 'cv'; doc: CVDocument }
        | { type: 'letter'; letter: CoverLetterDocument }
    ) => {
      setPrintTarget(target);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.print();
        });
      });
    },
    []
  );

  const updateActiveDocument = useCallback(
    (updater: (prev: CVDocument) => CVDocument) => {
      setDocuments((prevDocs) => {
        const current = prevDocs.find((d) => d.id === activeDoc.id);
        if (!current) {
          const created = {
            ...updater(activeDoc),
            updatedAt: new Date().toISOString(),
          };
          setActiveDocId(created.id);
          return [created, ...prevDocs];
        }
        const next = {
          ...updater(current),
          updatedAt: new Date().toISOString(),
        };
        setPast((h) => [...h.slice(-(MAX_HISTORY - 1)), current]);
        setFuture([]);
        return prevDocs.map((d) => (d.id === activeDoc.id ? next : d));
      });
    },
    [activeDoc]
  );

  const updateActiveLetter = useCallback(
    (updater: (prev: CoverLetterDocument) => CoverLetterDocument) => {
      setLetters((prevLetters) => {
        const exists = prevLetters.some((l) => l.id === activeLetter.id);
        if (!exists) {
          const created = {
            ...updater(activeLetter),
            updatedAt: new Date().toISOString(),
          };
          return [created, ...prevLetters];
        }
        return prevLetters.map((l) =>
          l.id === activeLetter.id
            ? { ...updater(l), updatedAt: new Date().toISOString() }
            : l
        );
      });
    },
    [activeLetter]
  );

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((h) => h.slice(0, -1));
    setFuture((f) => [activeDoc, ...f.slice(0, MAX_HISTORY - 1)]);
    setDocuments((prevDocs) =>
      prevDocs.map((d) => (d.id === activeDoc.id ? previous : d))
    );
  }, [past, activeDoc]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((h) => [...h.slice(-(MAX_HISTORY - 1)), activeDoc]);
    setDocuments((prevDocs) =>
      prevDocs.map((d) => (d.id === activeDoc.id ? next : d))
    );
  }, [future, activeDoc]);

  const switchDocument = (id: string) => {
    setActiveDocId(id);
    setPast([]);
    setFuture([]);
    setExpandedSection('personal');
    navigateTo('editor');
  };

  const handlePreviewDocument = (id: string) => {
    setActiveDocId(id);
    setPast([]);
    setFuture([]);
    navigateTo('preview');
  };

  const requestUnlock = (templateName?: string, reason: UnlockModalReason = 'template') => {
    setUnlockModal({ open: true, templateName, reason });
  };

  const runPaidExportAction = useCallback(
    (
      docId: string,
      documentTitle: string,
      documentKind: 'cv' | 'letter' | 'document',
      actionLabel: string,
      isPrint: boolean,
      execute: () => void | Promise<void>
    ) => {
      const has24hPass = pass24hUntil > Date.now();
      if (proUnlocked || has24hPass || paidExportIds.includes(docId)) {
        void execute();
        return;
      }
      setExportPaymentModal({
        open: true,
        docId,
        documentTitle:
          documentTitle || (documentKind === 'cv' ? s.untitledCv : s.untitledLetter),
        documentKind,
        actionLabel,
        isPrint,
        execute,
      });
    },
    [proUnlocked, pass24hUntil, paidExportIds, s.untitledCv, s.untitledLetter]
  );

  const handleActivate24hPass = () => {
    if (!exportPaymentModal) return;
    const { execute } = exportPaymentModal;
    const until = Date.now() + 24 * 60 * 60 * 1000;
    setPass24hUntil(until);
    try {
      localStorage.setItem('sweeto_pass24h_until', String(until));
    } catch {
      // Ignore storage quota
    }
    setExportPaymentModal(null);
    showToast(
      locale === 'fr'
        ? `Pass 24h Illimité activé (${PASS_24H_PRICE_FCFA.toLocaleString('fr-FR')} FCFA) — tous vos téléchargements et impressions sont débloqués !`
        : `24-Hour Unlimited Pass active (${PASS_24H_PRICE_FCFA.toLocaleString('en-US')} FCFA) — all downloads & prints unlocked!`
    );
    void execute();
  };

  const handleConfirmExportPayment = () => {
    if (!exportPaymentModal) return;
    const { docId, execute } = exportPaymentModal;
    setPaidExportIds((prev) => {
      const next = Array.from(new Set([...prev, docId]));
      saveUserPaidExports(currentUserId, next);
      return next;
    });
    setExportPaymentModal(null);
    showToast(
      locale === 'fr'
        ? `Paiement confirmé (${SINGLE_EXPORT_PRICE_FCFA} FCFA) — export débloqué pour ce document`
        : `Confirmed ${SINGLE_EXPORT_PRICE_FCFA} FCFA — download & print unlocked for this document`
    );
    void execute();
  };

  const handleLibraryPaidExport = useCallback(
    (
      target: { kind: 'cv'; doc: CVDocument } | { kind: 'letter'; letter: CoverLetterDocument },
      format: 'pdf' | 'word' | 'markdown' | 'json'
    ) => {
      const id = target.kind === 'cv' ? target.doc.id : target.letter.id;
      const title =
        target.kind === 'cv'
          ? target.doc.title || s.untitledCv
          : target.letter.title || s.untitledLetter;
      const label =
        format === 'pdf'
          ? locale === 'fr'
            ? 'PDF / Impression'
            : 'PDF / Print'
          : format === 'word'
          ? locale === 'fr'
            ? 'Document Word (.docx)'
            : 'Word Document (.docx)'
          : format === 'markdown'
          ? 'Markdown (.md)'
          : 'JSON Backup';

      runPaidExportAction(id, title, target.kind, label, format === 'pdf', async () => {
        if (format === 'pdf') {
          if (target.kind === 'cv') triggerPrintDocument({ type: 'cv', doc: target.doc });
          else triggerPrintDocument({ type: 'letter', letter: target.letter });
        } else if (format === 'word') {
          if (target.kind === 'cv') await exportDocumentAsWord(target.doc, locale);
          else await exportLetterAsWord(target.letter, locale);
          showToast(
            locale === 'fr'
              ? `« ${title} » téléchargé (.docx)`
              : `Downloaded "${title}" (.docx)`
          );
        } else if (format === 'markdown') {
          if (target.kind === 'cv') exportDocumentAsMarkdown(target.doc, locale);
          else exportLetterAsMarkdown(target.letter);
          showToast(
            locale === 'fr'
              ? `« ${title} » téléchargé (.md)`
              : `Downloaded "${title}" (.md)`
          );
        } else {
          if (target.kind === 'cv') exportDocumentAsJSON(target.doc);
          else exportLetterAsJSON(target.letter);
          showToast(
            locale === 'fr'
              ? 'Sauvegarde JSON téléchargée'
              : `Downloaded backup for "${title}"`
          );
        }
      });
    },
    [locale, runPaidExportAction, s.untitledCv, s.untitledLetter, showToast, triggerPrintDocument]
  );

  const handleUnlockAllTemplates = (tier: UserPlanTier = 'pro') => {
    setPlanTier(tier);
    if (tier === 'yearly') {
      showToast(
        locale === 'fr'
          ? `Annuel Illimité activé (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('fr-FR')} F × 12 = ${YEARLY_PRICE_FCFA.toLocaleString('fr-FR')} F/an) : TOUS les modèles, imports, extractions et appareils illimités.`
          : `Yearly Unlimited activated (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('en-US')} F × 12 = ${YEARLY_PRICE_FCFA.toLocaleString('en-US')} F/yr): ALL templates, uploads, extractions & devices unlimited.`
      );
      return;
    }
    if (tier === 'free') {
      showToast(
        locale === 'fr'
          ? 'Mode gratuit rétabli (2 modèles)'
          : 'Restored Free Tier (2 templates)'
      );
      return;
    }
    showToast(
      locale === 'fr'
        ? `Forfait Pro activé (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('fr-FR')} FCFA/mois) : ${PRO_CV_TEMPLATE_LIMIT} modèles CV, ${PRO_LETTER_TEMPLATE_LIMIT} lettres, ${PRO_DAILY_UPLOAD_LIMIT} imports/jour, ${PRO_MONTHLY_EXTRACT_LIMIT} extractions/mois et ${PRO_MAX_DEVICES} appareils.`
        : `Pro activated (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('en-US')} FCFA/mo): ${PRO_CV_TEMPLATE_LIMIT} CV & ${PRO_LETTER_TEMPLATE_LIMIT} letter templates, ${PRO_DAILY_UPLOAD_LIMIT} uploads/day, ${PRO_MONTHLY_EXTRACT_LIMIT} extracts/mo, ${PRO_MAX_DEVICES} devices.`
    );
  };

  const handleToggleProLock = () => {
    setPlanTier((prev) => {
      const next: UserPlanTier = prev === 'free' ? 'pro' : 'free';
      showToast(
        next === 'pro'
          ? locale === 'fr'
            ? `Mode Pro actif (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('fr-FR')} FCFA/mois)`
            : `Pro mode active (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('en-US')} FCFA/mo)`
          : locale === 'fr'
          ? 'Mode gratuit rétabli (2 modèles)'
          : 'Restored Free Tier (2 templates)'
      );
      return next;
    });
  };

  const handleCreateBlank = (
    templateOverride?: BuiltInTemplateId,
    accentOverride?: CVAccentId
  ) => {
    if (templateOverride && isLayoutTemplateLocked(templateOverride, planTier)) {
      const name =
        TEMPLATE_CATALOG.find((t) => t.id === templateOverride)?.name || templateOverride;
      requestUnlock(name);
      return;
    }
    const fresh = createBlankDocument(locale, s.untitledCv);
    const residenceCountry = findCountryByCode(residenceCountryCode);
    const hasDefaults = Boolean(
      profileDefaults.firstName || profileDefaults.lastName || profileDefaults.email
    );
    const populated: CVDocument = {
      ...fresh,
      templateId: templateOverride || fresh.templateId,
      design: {
        ...fresh.design,
        accent: accentOverride || fresh.design.accent,
        paperSize: residenceCountry?.defaultPaperSize || fresh.design.paperSize,
        photoShape:
          residenceCountry && !residenceCountry.photoRecommended
            ? 'hidden'
            : fresh.design.photoShape,
      },
      personal: hasDefaults
        ? {
            ...fresh.personal,
            firstName: profileDefaults.firstName,
            lastName: profileDefaults.lastName,
            role: profileDefaults.role,
            email: profileDefaults.email,
            phone: profileDefaults.phone,
            address: profileDefaults.address,
            postalCode: profileDefaults.postalCode,
            city: profileDefaults.city,
            photoUrl: profileDefaults.photoUrl,
          }
        : fresh.personal,
    };
    setDocuments((prev) => [populated, ...prev]);
    setActiveDocId(populated.id);
    setPast([]);
    setFuture([]);
    setExpandedSection('personal');
    navigateTo('editor');
    showToast(locale === 'fr' ? 'Nouveau CV créé' : 'Created new blank CV');
  };

  const openTemplatesPage = (tab: TemplateShelfTab = 'professions') => {
    setTemplatesTab(tab);
    navigateTo('templates');
  };

  const openTemplateExtractor = (mode: 'cv' | 'letter' = 'cv') => {
    setTemplateModalMode(mode);
    setTemplateModalOpen(true);
  };

  const loadWorkspaceForUser = useCallback((userId: string, isBrandNew = false) => {
    setActiveUserId(userId);
    setCurrentUserId(userId);
    const nextLocale = loadUserLocale(userId);
    const nextDocs = loadUserDocuments(userId, isBrandNew);
    const nextLetters = loadUserLetters(userId, isBrandNew);
    const today = getTodayDateKey();
    const month = getCurrentMonthKey();
    setLocale(nextLocale);
    setDocuments(nextDocs);
    setActiveDocId(loadUserActiveDocId(userId, nextDocs));
    setLetters(nextLetters);
    setActiveLetterId(loadUserActiveLetterId(userId, nextLetters));
    setLocalExtractedTemplates(isBrandNew ? [] : loadUserLocalTemplates(userId));
    setOwnerTokensMap(isBrandNew ? {} : loadOwnerTokens(userId));
    setProfileDefaults(isBrandNew ? EMPTY_PROFILE_DEFAULTS : loadUserDefaults(userId));
    setPlanTier(isBrandNew ? 'free' : loadUserPlanTier(userId));
    setUploadCount(isBrandNew ? 0 : loadUserUploadCount(userId));
    setDailyUploads(isBrandNew ? { date: today, count: 0 } : loadUserDailyUploads(userId, today));
    setMonthlyExtracts(
      isBrandNew ? { month, count: 0 } : loadUserMonthlyExtracts(userId, month)
    );
    setPaidExportIds(isBrandNew ? [] : loadUserPaidExports(userId));
    setTrackedJobs(isBrandNew ? [] : loadTrackedJobs(userId));
    setPast([]);
    setFuture([]);
    setExpandedSection('personal');
  }, []);

  const handleSwitchAccount = (userId: string) => {
    if (userId === currentUserId) return;
    if (!accounts.some((a) => a.id === userId)) return;
    loadWorkspaceForUser(userId, false);
    const target = accounts.find((a) => a.id === userId);
    showToast(
      locale === 'fr'
        ? `Espace changé : ${target?.displayName || userId}`
        : `Switched to ${target?.displayName || userId}`
    );
  };

  const handleCreateAccount = (displayName: string) => {
    const cleanName = displayName.trim().slice(0, 60) || 'New Workspace';
    const nextAccount: UserWorkspaceAccount = {
      id: generateUserAccountId(),
      displayName: cleanName,
      createdAt: new Date().toISOString(),
    };
    const nextAccounts = [...accounts, nextAccount];
    setAccounts(nextAccounts);
    saveUserAccounts(nextAccounts);
    loadWorkspaceForUser(nextAccount.id, true);
    showToast(
      locale === 'fr'
        ? `Nouvel identifiant privé créé : ${nextAccount.id}`
        : `Created private ID ${nextAccount.id}`
    );
  };

  const handleDeleteAccount = (userId: string) => {
    if (accounts.length <= 1) return;
    if (userId === currentUserId) return;
    const nextAccounts = accounts.filter((a) => a.id !== userId);
    setAccounts(nextAccounts);
    saveUserAccounts(nextAccounts);
    purgeUserWorkspaceData(userId);
    showToast(
      locale === 'fr'
        ? `Espace ${userId} supprimé`
        : `Deleted workspace ${userId}`
    );
  };

  const clearSignedOutWorkspace = useCallback(
    (previousUserId: string | null) => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      hydratedAuthUserIdRef.current = null;

      if (previousUserId) {
        purgeUserWorkspaceData(previousUserId);
      }
      purgeAllWorkspaceStorage();
      markDeviceSignedIn(false);

      const freshGuest: UserWorkspaceAccount = {
        id: generateUserAccountId(),
        displayName: 'Guest Workspace',
        createdAt: new Date().toISOString(),
      };
      setLocaleManuallySet(false);
      const deviceLocale = detectDeviceLocale();

      setAccounts([freshGuest]);
      saveUserAccounts([freshGuest]);
      setActiveUserId(freshGuest.id);
      setCurrentUserId(freshGuest.id);
      setLocale(deviceLocale);
      setDocuments([]);
      setActiveDocId('');
      setLetters([]);
      setActiveLetterId('');
      setLocalExtractedTemplates([]);
      setOwnerTokensMap({});
      setProfileDefaults(EMPTY_PROFILE_DEFAULTS);
      setPlanTier('free');
      setUploadCount(0);
      setDailyUploads({ date: getTodayDateKey(), count: 0 });
      setMonthlyExtracts({ month: getCurrentMonthKey(), count: 0 });
      setPaidExportIds([]);
      setTrackedJobs([]);
      setNotifications([]);
      setPast([]);
      setFuture([]);
      setExpandedSection('personal');
      setSidebarOpen(false);
      setTopMenuOpen(false);
      setDownloadMenuOpen(false);
      setAuthUser(null);
      setAuthToken(null);
    },
    []
  );

  const handleSessionReplaced = useCallback(
    (replaced: boolean) => {
      const previousId = authUser?.id || currentUserId;
      clearSignedOutWorkspace(previousId);
      setAuthMode('login');
      const notice = replaced
        ? locale === 'fr'
          ? 'Vous avez été déconnecté car votre compte a atteint sa limite d’appareils ailleurs. Vos données locales ont été effacées de cet appareil.'
          : 'You were signed out because your account signed in on another device. Local data was cleared from this device.'
        : locale === 'fr'
        ? 'Votre session a expiré. Veuillez vous reconnecter.'
        : 'Your session expired. Please sign in again.';
      setAuthNotice(notice);
      setNavState({ current: 'auth', history: [] });
      showToast(notice);
    },
    [authUser?.id, currentUserId, clearSignedOutWorkspace, locale]
  );

  const pushWorkspaceSnapshot = useCallback(
    async (
      token: string | null,
      snapshot: {
        locale: UILocale;
        documents: CVDocument[];
        activeDocId: string;
        letters: CoverLetterDocument[];
        activeLetterId: string;
        localExtractedTemplates: ExtractedTemplateConfig[];
        ownerTokensMap: Record<string, string>;
        profileDefaults: ProfileDefaults;
        proUnlocked: boolean;
        planTier: UserPlanTier;
        uploadCount: number;
        dailyUploads: DailyQuotaRecord;
        monthlyExtracts: MonthlyQuotaRecord;
        paidExportIds: string[];
      },
      skip401Handler = false
    ) => {
      try {
        const res = await fetch('/api/workspace', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'Vellum',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          credentials: 'same-origin',
          body: JSON.stringify({ workspace: snapshot }),
        });
        if (res.status === 401 && !skip401Handler) {
          const payload = await res.json().catch(() => null);
          handleSessionReplaced(payload?.code === 'SESSION_REPLACED');
        }
      } catch {
        // Ignore transient network errors; next edit retries sync automatically
      }
    },
    [handleSessionReplaced]
  );

  const pullRemoteWorkspace = useCallback(
    async (userId: string, token: string | null, skipIfMissing = false) => {
      try {
        const res = await fetch('/api/workspace', {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          credentials: 'same-origin',
        });
        if (res.status === 401) {
          const payload = await res.json().catch(() => null);
          handleSessionReplaced(payload?.code === 'SESSION_REPLACED');
          return;
        }
        if (!res.ok) {
          hydratedAuthUserIdRef.current = userId;
          return;
        }
        const payload = await res.json().catch(() => null);
        const ws = payload?.workspace;
        if (ws && typeof ws === 'object') {
          skipNextSyncRef.current = true;
          if (ws.locale === 'fr' || ws.locale === 'en') {
            setLocale(ws.locale);
          }
          if (Array.isArray(ws.documents)) {
            const cleanedDocs = (ws.documents as CVDocument[]).filter(
              (d) => Boolean(d?.personal) && !isUntouchedStarterDocument(d)
            );
            setDocuments(cleanedDocs);
            const nextDocId =
              typeof ws.activeDocId === 'string' &&
              cleanedDocs.some((d) => d.id === ws.activeDocId)
                ? ws.activeDocId
                : cleanedDocs[0]?.id || '';
            setActiveDocId(nextDocId);
          }
          if (Array.isArray(ws.letters)) {
            const cleanedLetters = (ws.letters as CoverLetterDocument[]).filter(
              (l) => Boolean(l) && !isUntouchedStarterLetter(l)
            );
            setLetters(cleanedLetters);
            const nextLetterId =
              typeof ws.activeLetterId === 'string' &&
              cleanedLetters.some((l) => l.id === ws.activeLetterId)
                ? ws.activeLetterId
                : cleanedLetters[0]?.id || '';
            setActiveLetterId(nextLetterId);
          }
          if (Array.isArray(ws.localExtractedTemplates)) {
            setLocalExtractedTemplates(
              ws.localExtractedTemplates as ExtractedTemplateConfig[]
            );
          }
          if (ws.ownerTokensMap && typeof ws.ownerTokensMap === 'object') {
            const nextTokens = ws.ownerTokensMap as Record<string, string>;
            setOwnerTokensMap(nextTokens);
            try {
              localStorage.setItem(
                getUserStorageKeys(userId).ownerTokens,
                JSON.stringify(nextTokens)
              );
            } catch {
              // Ignore storage quota errors
            }
          }
          if (ws.profileDefaults && typeof ws.profileDefaults === 'object') {
            setProfileDefaults({
              ...EMPTY_PROFILE_DEFAULTS,
              ...(ws.profileDefaults as Partial<ProfileDefaults>),
            });
          }
          if (ws.planTier || typeof ws.proUnlocked === 'boolean') {
            setPlanTier(normalizePlanTier(ws.planTier, ws.proUnlocked));
          }
          if (typeof ws.uploadCount === 'number' && Number.isFinite(ws.uploadCount)) {
            setUploadCount(ws.uploadCount);
            saveUserUploadCount(userId, ws.uploadCount);
          }
          if (ws.dailyUploads && typeof ws.dailyUploads === 'object') {
            const today = getTodayDateKey();
            const du = ws.dailyUploads as { date?: string; count?: number };
            const normalized: DailyQuotaRecord =
              du.date === today && Number.isFinite(Number(du.count))
                ? { date: today, count: Math.max(0, Math.floor(Number(du.count))) }
                : { date: today, count: 0 };
            setDailyUploads(normalized);
            saveUserDailyUploads(userId, normalized);
          }
          if (ws.monthlyExtracts && typeof ws.monthlyExtracts === 'object') {
            const month = getCurrentMonthKey();
            const me = ws.monthlyExtracts as { month?: string; count?: number };
            const normalized: MonthlyQuotaRecord =
              me.month === month && Number.isFinite(Number(me.count))
                ? { month, count: Math.max(0, Math.floor(Number(me.count))) }
                : { month, count: 0 };
            setMonthlyExtracts(normalized);
            saveUserMonthlyExtracts(userId, normalized);
          }
          if (Array.isArray(ws.paidExportIds)) {
            const cleanedPaid = ws.paidExportIds.filter(
              (x: unknown): x is string => typeof x === 'string'
            );
            setPaidExportIds(cleanedPaid);
            saveUserPaidExports(userId, cleanedPaid);
          }
          setPast([]);
          setFuture([]);
          hydratedAuthUserIdRef.current = userId;
          return;
        }
        hydratedAuthUserIdRef.current = userId;
        skipNextSyncRef.current = false;
        setSyncReadyTick((t) => t + 1);
      } catch {
        hydratedAuthUserIdRef.current = userId;
      }
    },
    []
  );

  // Debounced auto-save to server whenever the signed-in user's workspace changes
  useEffect(() => {
    if (!authUser) return;
    if (currentUserId !== authUser.id) return;
    if (hydratedAuthUserIdRef.current !== authUser.id) return;

    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
    }

    const snapshot = {
      locale,
      documents,
      activeDocId: documents.length > 0 ? activeDoc.id : '',
      letters,
      activeLetterId: letters.length > 0 ? activeLetter.id : '',
      localExtractedTemplates,
      ownerTokensMap,
      profileDefaults,
      proUnlocked,
      planTier,
      uploadCount,
      dailyUploads,
      monthlyExtracts,
      paidExportIds,
    };

    syncTimerRef.current = window.setTimeout(() => {
      pushWorkspaceSnapshot(authToken, snapshot);
    }, 500);

    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
    };
  }, [
    authUser,
    authToken,
    currentUserId,
    locale,
    documents,
    activeDoc.id,
    letters,
    activeLetter?.id,
    localExtractedTemplates,
    ownerTokensMap,
    profileDefaults,
    proUnlocked,
    planTier,
    uploadCount,
    dailyUploads,
    monthlyExtracts,
    paidExportIds,
    syncReadyTick,
    pushWorkspaceSnapshot,
  ]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/auth/me?optional=1', {
          credentials: 'same-origin',
        });
        const payload = await res.json().catch(() => null);
        const user = payload?.user as AuthenticatedUser | undefined;
        if (!res.ok || !user?.id) {
          if ((res.status === 401 || payload?.authenticated === false) && !cancelled) {
            const hasStaleAccount =
              wasDeviceSignedIn() ||
              accounts.some((a) => a.isAuthenticated) ||
              Boolean(
                profileDefaults.firstName ||
                  profileDefaults.lastName ||
                  profileDefaults.email ||
                  profileDefaults.phone ||
                  profileDefaults.address
              );
            if (hasStaleAccount) {
              clearSignedOutWorkspace(currentUserId);
            }
          }
          return;
        }
        if (cancelled) return;
        markDeviceSignedIn(true);
        setAuthUser(user);
        const nextAccounts = upsertAuthenticatedAccount(user);
        setAccounts(nextAccounts);
        if (user.id !== currentUserId) {
          loadWorkspaceForUser(user.id, false);
        }
        await pullRemoteWorkspace(user.id, null);
      } catch {
        // Ignore offline/network errors on initial session check
      }
    })();
    return () => {
      cancelled = true;
    };
    // Run once on mount to check existing server session cookie
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep checking session validity on idle, tab focus, and visibility return
  // so a free-tier device is logged out promptly when another device signs in
  useEffect(() => {
    if (!authUser) return;
    let active = true;

    const verifySession = async () => {
      try {
        const res = await fetch('/api/auth/me', {
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
          credentials: 'same-origin',
        });
        if (!active) return;
        if (res.status === 401) {
          const payload = await res.json().catch(() => null);
          handleSessionReplaced(payload?.code === 'SESSION_REPLACED');
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const intervalId = window.setInterval(verifySession, 20000);
    const onFocus = () => {
      void verifySession();
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void verifySession();
      }
    };

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [authUser, authToken, handleSessionReplaced]);

  const openAuth = useCallback(
    (mode: 'login' | 'signup' = 'login') => {
      setAuthNotice(null);
      setAuthMode(mode);
      navigateTo('auth');
    },
    [navigateTo]
  );

  const handleAuthSuccess = useCallback(
    (
      user: AuthenticatedUser,
      token: string | null,
      isNewSignup: boolean,
      signupProfile?: ProfileDefaults,
      replacedOtherDevice?: boolean
    ) => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      hydratedAuthUserIdRef.current = null;
      setAuthNotice(null);
      markDeviceSignedIn(true);
      setAuthUser(user);
      setAuthToken(token);
      const nextAccounts = upsertAuthenticatedAccount(user);
      setAccounts(nextAccounts);

      const isAlreadyKnown = accounts.some((a) => a.id === user.id);
      loadWorkspaceForUser(user.id, isNewSignup && !isAlreadyKnown);

      if (isNewSignup) {
        const nameParts = user.displayName.trim().split(/\s+/);
        const fallbackFirst = nameParts[0] || '';
        const fallbackLast = nameParts.slice(1).join(' ');
        setProfileDefaults({
          ...EMPTY_PROFILE_DEFAULTS,
          firstName: signupProfile?.firstName || fallbackFirst,
          lastName: signupProfile?.lastName || fallbackLast,
          role: signupProfile?.role || '',
          email: signupProfile?.email || user.email,
          phone: signupProfile?.phone || '',
          address: signupProfile?.address || '',
          postalCode: signupProfile?.postalCode || '',
          city: signupProfile?.city || '',
          photoUrl: signupProfile?.photoUrl || '',
        });
        hydratedAuthUserIdRef.current = user.id;
        skipNextSyncRef.current = false;
        setSyncReadyTick((t) => t + 1);
      } else {
        void pullRemoteWorkspace(user.id, token);
      }

      navigateTo(isNewSignup ? 'profile' : 'library');
      showToast(
        isNewSignup
          ? locale === 'fr'
            ? `Compte créé ! Votre ID unique : ${user.id}`
            : `Account created! Your unique ID: ${user.id}`
          : replacedOtherDevice
          ? locale === 'fr'
            ? `Connecté ici. L’autre appareil a été déconnecté (offre gratuite).`
            : `Signed in here. Your previous device was signed out (free plan).`
          : locale === 'fr'
          ? `Bienvenue, ${user.displayName}`
          : `Welcome back, ${user.displayName}`
      );
    },
    [accounts, loadWorkspaceForUser, navigateTo, locale, pullRemoteWorkspace]
  );

  const handleLogout = useCallback(async () => {
    const previousUserId = authUser?.id || currentUserId;
    const previousToken = authToken;
    const wasHydrated =
      Boolean(authUser) &&
      currentUserId === authUser?.id &&
      hydratedAuthUserIdRef.current === authUser?.id;

    if (syncTimerRef.current !== null) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }

    // Flush the latest changes to the server before clearing local device data
    if (wasHydrated) {
      await pushWorkspaceSnapshot(
        previousToken,
        {
          locale,
          documents,
          activeDocId: documents.length > 0 ? activeDoc.id : '',
          letters,
          activeLetterId: letters.length > 0 ? activeLetter.id : '',
          localExtractedTemplates,
          ownerTokensMap,
          profileDefaults,
          proUnlocked,
          planTier,
          uploadCount,
          dailyUploads,
          monthlyExtracts,
          paidExportIds,
        },
        true
      );
    }

    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'X-Requested-With': 'Vellum',
          ...(previousToken ? { Authorization: `Bearer ${previousToken}` } : {}),
        },
        credentials: 'same-origin',
      });
    } catch {
      // Clear local session state even if network request fails
    }

    // Wipe all signed-in user data from this device and clear navigation history
    const currentLocale = locale;
    clearSignedOutWorkspace(previousUserId);
    setAuthNotice(null);
    setNavState({ current: 'landing', history: [] });
    showToast(
      currentLocale === 'fr'
        ? 'Déconnecté : votre activité locale a été effacée. Reconnectez-vous pour tout retrouver.'
        : 'Signed out: local activity cleared from this device. Sign back in anytime to restore everything.'
    );
  }, [
    authUser,
    authToken,
    currentUserId,
    locale,
    documents,
    activeDoc.id,
    letters,
    activeLetter?.id,
    localExtractedTemplates,
    ownerTokensMap,
    profileDefaults,
    proUnlocked,
    planTier,
    uploadCount,
    dailyUploads,
    monthlyExtracts,
    paidExportIds,
    pushWorkspaceSnapshot,
    clearSignedOutWorkspace,
  ]);

  const handleCreateFromProfession = (preset: ProfessionTemplatePreset) => {
    if (isProfessionTemplateLocked(preset.id, planTier)) {
      requestUnlock(locale === 'fr' ? preset.nameFr : preset.name);
      return;
    }
    const fresh = buildProfessionCVDocument(preset, locale, profileDefaults);
    setDocuments((prev) => [fresh, ...prev]);
    setActiveDocId(fresh.id);
    setPast([]);
    setFuture([]);
    setExpandedSection('personal');
    navigateTo('editor');
    showToast(
      locale === 'fr'
        ? `Modèle « ${preset.nameFr} » créé avec toutes les rubriques requises`
        : `Created ${preset.name} CV with required job fields & sections`
    );
  };

  const handleApplyProfessionStyleAndFields = (preset: ProfessionTemplatePreset) => {
    if (isProfessionTemplateLocked(preset.id, planTier)) {
      requestUnlock(locale === 'fr' ? preset.nameFr : preset.name);
      return;
    }
    updateActiveDocument((prev) => {
      const nextOptional = new Set<PersonalOptionalFieldKey>(
        prev.personal.enabledOptionalFields
      );
      if (preset.licenseNumber) nextOptional.add('licenseNumber');
      if (preset.securityClearance) nextOptional.add('securityClearance');
      if (preset.drivingLicense) nextOptional.add('drivingLicense');
      if (preset.workAuthorization) nextOptional.add('workAuthorization');
      if (preset.availability) nextOptional.add('availability');
      if (preset.website) nextOptional.add('website');
      if (preset.linkedin) nextOptional.add('linkedin');

      const nextSections = new Set<CVSectionKey>(prev.activeSections);
      if (preset.certifications.length > 0) nextSections.add('certifications');
      if (preset.languages.length > 0) nextSections.add('languages');
      if (preset.courses && preset.courses.length > 0) nextSections.add('courses');
      if (preset.achievements && preset.achievements.length > 0) {
        nextSections.add('achievements');
      }
      if (preset.references && preset.references.length > 0) nextSections.add('references');

      return {
        ...prev,
        templateId: preset.layout,
        activeSections: Array.from(nextSections),
        design: {
          ...prev.design,
          accent: preset.accent,
          fontFamily: preset.fontFamily,
          columnLayout: preset.columnLayout || prev.design.columnLayout,
          photoShape: preset.photoShape || prev.design.photoShape,
        },
        personal: {
          ...prev.personal,
          enabledOptionalFields: Array.from(nextOptional),
        },
      };
    });
    navigateTo('editor');
    showToast(
      locale === 'fr'
        ? `Mise en page et rubriques « ${preset.nameFr} » appliquées`
        : `Applied ${preset.name} layout & required job fields`
    );
  };

  const handleDuplicate = (id: string) => {
    const source = documents.find((d) => d.id === id);
    if (!source) return;
    const copy: CVDocument = {
      ...JSON.parse(JSON.stringify(source)),
      id: createId('cv'),
      title: `${source.title} (${locale === 'fr' ? 'Copie' : 'Copy'})`,
      updatedAt: new Date().toISOString(),
    };
    setDocuments((prev) => [copy, ...prev]);
    showToast(locale === 'fr' ? 'CV dupliqué' : 'Duplicated CV document');
  };

  const handleDelete = (id: string) => {
    const nextDocs = documents.filter((d) => d.id !== id);
    setDocuments(nextDocs);
    if (activeDocId === id) {
      setActiveDocId(nextDocs[0]?.id || '');
      setPast([]);
      setFuture([]);
    }
    showToast(locale === 'fr' ? 'CV supprimé' : 'Deleted CV document');
  };

  const handleOpenLetter = (id: string) => {
    setActiveLetterId(id);
    navigateTo('letter-editor');
  };

  const handlePreviewLetter = (id: string) => {
    setActiveLetterId(id);
    navigateTo('letter-preview');
  };

  const handleCreateLetter = (templateOverride?: CoverLetterTemplateId) => {
    const targetTpl: CoverLetterTemplateId = templateOverride || 'cl_sovereign';
    const meta = getCoverLetterTemplateMeta(targetTpl);
    if (isCoverLetterTemplateLocked(targetTpl, planTier)) {
      requestUnlock(locale === 'fr' ? meta.nameFr : meta.name);
      return;
    }

    const fresh = createBlankCoverLetter(locale, activeDoc, targetTpl);
    const populated: CoverLetterDocument = {
      ...fresh,
      templateId: targetTpl,
      design: {
        ...fresh.design,
        accent: templateOverride ? meta.defaultAccent : fresh.design.accent,
        fontFamily: meta.defaultFont,
      },
      personal: {
        ...fresh.personal,
        firstName: fresh.personal.firstName || profileDefaults.firstName,
        lastName: fresh.personal.lastName || profileDefaults.lastName,
        role: fresh.personal.role || profileDefaults.role,
        email: fresh.personal.email || profileDefaults.email,
        phone: fresh.personal.phone || profileDefaults.phone,
        address: fresh.personal.address || profileDefaults.address,
        postalCode: fresh.personal.postalCode || profileDefaults.postalCode,
        city: fresh.personal.city || profileDefaults.city,
        photoUrl: fresh.personal.photoUrl || profileDefaults.photoUrl,
      },
    };
    setLetters((prev) => [populated, ...prev]);
    setActiveLetterId(populated.id);
    navigateTo('letter-editor');
    showToast(
      templateOverride
        ? locale === 'fr'
          ? `Lettre créée avec « ${meta.nameFr} »`
          : `Created cover letter with "${meta.name}"`
        : locale === 'fr'
        ? 'Nouvelle lettre de motivation créée'
        : 'Created new cover letter'
    );
  };

  const handleDuplicateLetter = (id: string) => {
    const source = letters.find((l) => l.id === id);
    if (!source) return;
    const copy: CoverLetterDocument = {
      ...JSON.parse(JSON.stringify(source)),
      id: createId('ltr'),
      title: `${source.title} (${locale === 'fr' ? 'Copie' : 'Copy'})`,
      updatedAt: new Date().toISOString(),
    };
    setLetters((prev) => [copy, ...prev]);
    showToast(locale === 'fr' ? 'Lettre dupliquée' : 'Duplicated cover letter');
  };

  const handleDeleteLetter = (id: string) => {
    const next = letters.filter((l) => l.id !== id);
    setLetters(next);
    if (activeLetterId === id) {
      setActiveLetterId(next[0]?.id || '');
    }
    showToast(locale === 'fr' ? 'Lettre supprimée' : 'Deleted cover letter');
  };

  const applyExtractedTemplate = (tpl: ExtractedTemplateConfig) => {
    if (isExtractedTemplateLocked(tpl, planTier, currentUser.id, ownedTemplateIds)) {
      requestUnlock(tpl.name);
      return;
    }
    if (tpl.kind === 'letter') {
      updateActiveLetter((prev) => ({
        ...prev,
        templateId: tpl.id,
        design: {
          ...prev.design,
          photoShape: tpl.photoShape,
          font: tpl.headingFont,
          density: tpl.density,
        },
      }));
      if (view !== 'letter-editor' && view !== 'letter-preview') {
        navigateTo('letter-editor');
      }
      showToast(
        locale === 'fr'
          ? `Modèle de lettre « ${tpl.name} » appliqué`
          : `Applied letter template "${tpl.name}"`
      );
      return;
    }
    updateActiveDocument((prev) => ({
      ...prev,
      templateId: tpl.id,
      design: {
        ...prev.design,
        photoShape: tpl.photoShape,
        font: tpl.headingFont,
        density: tpl.density,
      },
    }));
    if (view !== 'editor' && view !== 'preview') {
      navigateTo('editor');
    }
    showToast(
      locale === 'fr'
        ? `Modèle CV « ${tpl.name} » appliqué`
        : `Applied CV template "${tpl.name}"`
    );
  };

  const incrementMonthlyExtractCount = () => {
    const monthKey = getCurrentMonthKey();
    setMonthlyExtracts((prev) => {
      const nextCount = prev.month === monthKey ? prev.count + 1 : 1;
      const next = { month: monthKey, count: nextCount };
      saveUserMonthlyExtracts(currentUserId, next);
      return next;
    });
  };

  const handleSaveAndApplyTemplate = async (
    template: ExtractedTemplateConfig,
    publishToCommunity: boolean
  ) => {
    const taggedTemplate: ExtractedTemplateConfig = {
      ...template,
      kind: template.kind === 'letter' ? 'letter' : 'cv',
      createdById: currentUser.id,
      createdByName: currentUser.displayName,
      isCommunity: publishToCommunity,
    };

    if (publishToCommunity) {
      try {
        const res = await fetch('/api/community-templates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ template: taggedTemplate }),
        });
        if (res.ok) {
          const payload = await res.json();
          const savedTpl: ExtractedTemplateConfig = payload.template || taggedTemplate;
          if (typeof payload.ownerToken === 'string' && payload.ownerToken) {
            saveOwnerToken(currentUser.id, savedTpl.id, payload.ownerToken);
            setOwnerTokensMap((prev) => ({ ...prev, [savedTpl.id]: payload.ownerToken }));
          }
          setCommunityTemplates((prev) => [
            savedTpl,
            ...prev.filter((t) => t.id !== savedTpl.id),
          ]);
          setLocalExtractedTemplates((prev) => prev.filter((t) => t.id !== savedTpl.id));
          incrementMonthlyExtractCount();
          applyExtractedTemplate(savedTpl);
          showToast(
            locale === 'fr'
              ? `« ${savedTpl.name} » partagé sur la page Modèles pour tous`
              : `"${savedTpl.name}" shared on Templates for everyone`
          );
          return;
        }
      } catch {
        // Fallback to private local copy if publishing fails
      }
    }

    const localCopy: ExtractedTemplateConfig = { ...taggedTemplate, isCommunity: false };
    setLocalExtractedTemplates((prev) => [
      localCopy,
      ...prev.filter((t) => t.id !== localCopy.id),
    ]);
    incrementMonthlyExtractCount();
    applyExtractedTemplate(localCopy);
  };

  const handleDeleteExtractedTemplate = async (templateId: `extracted_${string}`) => {
    const isCommunityTpl = communityTemplates.some((t) => t.id === templateId);
    const ownerToken = ownerTokensMap[templateId];

    if (isCommunityTpl && ownerToken) {
      try {
        const res = await fetch(`/api/community-templates/${encodeURIComponent(templateId)}`, {
          method: 'DELETE',
          headers: { 'x-owner-token': ownerToken },
        });
        if (!res.ok) {
          const payload = await res.json().catch(() => null);
          showToast(
            payload?.error ||
              (locale === 'fr'
                ? 'Seul le créateur peut supprimer ce modèle partagé.'
                : 'Only the creator can delete this shared template.'),
            'error'
          );
          return;
        }
        removeOwnerToken(currentUser.id, templateId);
        setOwnerTokensMap((prev) => {
          const copy = { ...prev };
          delete copy[templateId];
          return copy;
        });
        setCommunityTemplates((prev) => prev.filter((t) => t.id !== templateId));
      } catch {
        showToast(
          locale === 'fr'
            ? 'Impossible de supprimer le modèle partagé pour le moment.'
            : 'Could not delete shared template right now.',
          'error'
        );
        return;
      }
    } else {
      setLocalExtractedTemplates((prev) => prev.filter((t) => t.id !== templateId));
    }

    setDocuments((prev) =>
      prev.map((d) => (d.templateId === templateId ? { ...d, templateId: 'circulaire' } : d))
    );
    setLetters((prev) =>
      prev.map((l) => (l.templateId === templateId ? { ...l, templateId: 'cl_sovereign' } : l))
    );
    showToast(locale === 'fr' ? 'Modèle supprimé' : 'Deleted extracted template');
  };

  const applyParsedServerDocument = useCallback(
    (
      parsed: Record<string, unknown>,
      fileName: string,
      templateIdOverride?: CVTemplateId,
      photoUrlOverride?: string
    ) => {
      const cleanStr = (val: unknown) => (typeof val === 'string' ? val.trim() : '');
      const toStrArray = (val: unknown): string[] =>
        Array.isArray(val) ? val.map((item) => String(item || '').trim()).filter(Boolean) : [];
      const toSimpleEntries = (val: unknown) =>
        Array.isArray(val)
          ? val
              .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
              .map((item) => ({
                id: createId('ent'),
                title: String(item.title || '').trim(),
                subtitle: String(item.subtitle || '').trim(),
                date: String(item.date || '').trim(),
                description: String(item.description || '').trim(),
              }))
              .filter((item) => item.title || item.subtitle || item.description)
          : [];
      const toExperienceEntries = (val: unknown) =>
        Array.isArray(val)
          ? val
              .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
              .map((e) => ({
                id: createId('exp'),
                role: String(e.role || '').trim(),
                company: String(e.company || '').trim(),
                location: String(e.location || '').trim(),
                startDate: String(e.startDate || '').trim(),
                endDate: String(e.endDate || '').trim(),
                current: Boolean(e.current),
                description: String(e.description || '').trim(),
                highlights: toStrArray(e.highlights),
              }))
              .filter(
                (e) =>
                  e.role || e.company || e.description || e.highlights.length > 0
              )
          : [];

      const isDocBlank = (d: CVDocument) =>
        !d.personal.firstName.trim() &&
        !d.personal.lastName.trim() &&
        !d.personal.email.trim() &&
        !d.summary.trim() &&
        d.experience.length === 0 &&
        d.education.length === 0 &&
        d.skills.length === 0;

      const buildImportedDoc = (base: CVDocument): CVDocument => {
        const optKeys: PersonalOptionalFieldKey[] = [
          'dateOfBirth',
          'placeOfBirth',
          'drivingLicense',
          'licenseNumber',
          'securityClearance',
          'workAuthorization',
          'availability',
          'gender',
          'nationality',
          'maritalStatus',
          'website',
          'linkedin',
        ];
        const nextOptional = new Set<PersonalOptionalFieldKey>();
        for (const k of optKeys) {
          if (cleanStr(parsed[k])) nextOptional.add(k);
        }

        const customFields = Array.isArray(parsed.customFields)
          ? parsed.customFields
              .filter((cf): cf is Record<string, unknown> => Boolean(cf && typeof cf === 'object'))
              .map((cf) => ({
                id: createId('cf'),
                label: String(cf.label || '').trim(),
                value: String(cf.value || '').trim(),
              }))
              .filter((cf) => cf.label || cf.value)
          : [];

        const rawEdu = Array.isArray(parsed.education) ? parsed.education : [];
        const education = rawEdu
          .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === 'object'))
          .map((e) => ({
            id: createId('edu'),
            degree: String(e.degree || '').trim(),
            institution: String(e.institution || '').trim(),
            location: String(e.location || '').trim(),
            startDate: String(e.startDate || '').trim(),
            endDate: String(e.endDate || '').trim(),
            current: Boolean(e.current),
            honors: String(e.honors || '').trim(),
            notes: String(e.notes || '').trim(),
          }))
          .filter((e) => e.degree || e.institution || e.notes);

        const experience = toExperienceEntries(parsed.experience);
        const internships = toExperienceEntries(parsed.internships);

        const rawSkills = Array.isArray(parsed.skills) ? parsed.skills : [];
        const skills = rawSkills
          .filter((sk): sk is Record<string, unknown> => Boolean(sk && typeof sk === 'object'))
          .map((sk) => ({
            id: createId('sk'),
            name: String(sk.name || '').trim(),
            category: String(sk.category || '').trim(),
            level: String(sk.level || 'Advanced').trim() || 'Advanced',
          }))
          .filter((sk) => sk.name);

        const rawLangs = Array.isArray(parsed.languages) ? parsed.languages : [];
        const languages = rawLangs
          .filter((l): l is Record<string, unknown> => Boolean(l && typeof l === 'object'))
          .map((l) => ({
            id: createId('lang'),
            name: String(l.name || '').trim(),
            level: String(l.level || '').trim(),
          }))
          .filter((l) => l.name);

        const interests = toStrArray(parsed.interests);
        const qualities = toStrArray(parsed.qualities);
        const courses = toSimpleEntries(parsed.courses);
        const extracurricular = toSimpleEntries(parsed.extracurricular);
        const certifications = toSimpleEntries(parsed.certifications);
        const achievements = toSimpleEntries(parsed.achievements);

        const rawRefs = Array.isArray(parsed.references) ? parsed.references : [];
        const references = rawRefs
          .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
          .map((r) => ({
            id: createId('ref'),
            name: String(r.name || '').trim(),
            organization: String(r.organization || '').trim(),
            phone: String(r.phone || '').trim(),
            email: String(r.email || '').trim(),
          }))
          .filter((r) => r.name || r.organization || r.phone || r.email);

        const rawSig =
          parsed.signature && typeof parsed.signature === 'object'
            ? (parsed.signature as Record<string, unknown>)
            : {};
        const signatureCity = cleanStr(rawSig.city);
        const signatureDate = cleanStr(rawSig.date);
        const signatureTypedName = cleanStr(rawSig.typedName);
        const hasSignature = Boolean(signatureCity || signatureDate || signatureTypedName);

        const footerText = cleanStr(parsed.footerText);

        const rawCustomSections = Array.isArray(parsed.customSections)
          ? parsed.customSections
          : [];
        const customSections = rawCustomSections
          .filter((sec): sec is Record<string, unknown> => Boolean(sec && typeof sec === 'object'))
          .map((sec) => ({
            id: createId('custom') as `custom_${string}`,
            title: String(sec.title || '').trim() || (locale === 'fr' ? 'Autres informations' : 'Additional Details'),
            items: toSimpleEntries(sec.items),
          }))
          .filter((sec) => sec.items.length > 0);

        const summary = cleanStr(parsed.summary);

        const nextActiveSections = new Set<CVSectionKey>([...CORE_SECTION_KEYS]);
        if (summary) nextActiveSections.add('summary');
        if (internships.length > 0) nextActiveSections.add('internships');
        if (qualities.length > 0) nextActiveSections.add('qualities');
        if (courses.length > 0) nextActiveSections.add('courses');
        if (extracurricular.length > 0) nextActiveSections.add('extracurricular');
        if (certifications.length > 0) nextActiveSections.add('certifications');
        if (achievements.length > 0) nextActiveSections.add('achievements');
        if (references.length > 0) nextActiveSections.add('references');
        if (hasSignature) nextActiveSections.add('signature');
        if (footerText) nextActiveSections.add('footer');
        for (const sec of customSections) {
          nextActiveSections.add(sec.id);
        }

        const firstName = cleanStr(parsed.firstName);
        const lastName = cleanStr(parsed.lastName);
        const fullName = `${firstName} ${lastName}`.trim();

        return {
          ...base,
          updatedAt: new Date().toISOString(),
          title: fullName || fileName.replace(/\.[^.]+$/, '') || base.title,
          activeSections: Array.from(nextActiveSections),
          personal: {
            ...base.personal,
            firstName,
            lastName,
            role: cleanStr(parsed.role),
            email: cleanStr(parsed.email),
            phone: cleanStr(parsed.phone),
            address: cleanStr(parsed.address),
            postalCode: cleanStr(parsed.postalCode),
            city: cleanStr(parsed.city),
            photoUrl: photoUrlOverride || base.personal.photoUrl,
            dateOfBirth: cleanStr(parsed.dateOfBirth),
            placeOfBirth: cleanStr(parsed.placeOfBirth),
            drivingLicense: cleanStr(parsed.drivingLicense),
            licenseNumber: cleanStr(parsed.licenseNumber),
            securityClearance: cleanStr(parsed.securityClearance),
            workAuthorization: cleanStr(parsed.workAuthorization),
            availability: cleanStr(parsed.availability),
            gender: cleanStr(parsed.gender),
            nationality: cleanStr(parsed.nationality),
            maritalStatus: cleanStr(parsed.maritalStatus),
            website: cleanStr(parsed.website),
            linkedin: cleanStr(parsed.linkedin),
            enabledOptionalFields: Array.from(nextOptional),
            customFields,
          },
          summary,
          education,
          experience,
          internships,
          skills,
          languages,
          interests,
          qualities,
          courses,
          extracurricular,
          certifications,
          achievements,
          references,
          signature: {
            ...base.signature,
            city: signatureCity,
            date: signatureDate,
            typedName: signatureTypedName,
          },
          footerText,
          customSections,
        };
      };

      setDocuments((prevDocs) => {
        const current = prevDocs.find((d) => d.id === activeDoc.id) || prevDocs[0];
        if (current && isDocBlank(current)) {
          const next = buildImportedDoc({
            ...current,
            templateId: templateIdOverride || current.templateId,
          });
          setActiveDocId(next.id);
          return prevDocs.map((d) => (d.id === current.id ? next : d));
        }
        const templateBase = createBlankDocument(locale, s.untitledCv);
        const fresh = buildImportedDoc({
          ...templateBase,
          templateId: templateIdOverride || current?.templateId || templateBase.templateId,
          design: current?.design || templateBase.design,
        });
        setActiveDocId(fresh.id);
        return [fresh, ...prevDocs];
      });
      setPast([]);
      setFuture([]);
    },
    [activeDoc.id, locale, s.untitledCv]
  );

  const incrementUploadCount = () => {
    const today = getTodayDateKey();
    setUploadCount((prev) => {
      const next = prev + 1;
      saveUserUploadCount(currentUserId, next);
      return next;
    });
    setDailyUploads((prev) => {
      const nextCount = prev.date === today ? prev.count + 1 : 1;
      const next = { date: today, count: nextCount };
      saveUserDailyUploads(currentUserId, next);
      return next;
    });
  };

  const canUploadDocumentNow = (): boolean => {
    // Allow free document uploads so users can import, edit, and preview freely (pay only to download/print)
    return true;
  };

  const handleImportCVFile = async (file: File) => {
    if (!canUploadDocumentNow()) return;

    if (file.size > MAX_UPLOAD_FILE_BYTES) {
      showToast(
        locale === 'fr'
          ? 'Fichier trop volumineux. Veuillez choisir un fichier de moins de 15 Mo.'
          : 'File is too large. Please choose a file under 15 MB.',
        'error'
      );
      return;
    }

    if (isLegacyDocFile(file)) {
      showToast(
        locale === 'fr'
          ? 'Le format .doc ancien n’est pas pris en charge. Enregistrez-le en .docx ou .pdf puis réessayez.'
          : 'Legacy .doc files are not supported. Please save your CV as .docx or .pdf and upload again.',
        'error'
      );
      return;
    }

    if (file.name.toLowerCase().endsWith('.json')) {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object' && parsed.personal) {
          const base = createBlankDocument(locale, parsed.title || s.untitledCv);
          const imported: CVDocument = {
            ...base,
            ...parsed,
            id: createId('cv'),
            updatedAt: new Date().toISOString(),
            activeSections: Array.isArray(parsed.activeSections)
              ? parsed.activeSections
              : [...CORE_SECTION_KEYS],
            personal: {
              ...base.personal,
              ...parsed.personal,
            },
          };
          setDocuments((prev) => [imported, ...prev]);
          setActiveDocId(imported.id);
          setPast([]);
          setFuture([]);
          incrementUploadCount();
          navigateTo('editor');
          showToast(locale === 'fr' ? 'CV JSON importé' : `Imported "${imported.title}"`);
          return;
        }
      } catch {
        showToast(
          locale === 'fr' ? 'Fichier JSON invalide.' : 'Invalid JSON backup file.',
          'error'
        );
        return;
      }
    }

    setImportingDocument(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 95000);
    try {
      const mimeType = resolveUploadMimeType(file);
      let body: Record<string, string>;
      if (mimeType.startsWith('text/')) {
        body = { mimeType, fileName: file.name, textContent: await file.text() };
      } else if (mimeType.startsWith('image/') && file.size > 1024 * 1024) {
        const compressed = await compressImageFileToBase64(file, 1800, 0.86);
        body = { mimeType: compressed.mimeType, fileName: file.name, base64Data: compressed.base64Data };
      } else if (mimeType === 'application/pdf' && file.size > 2.8 * 1024 * 1024) {
        const extractedText = await extractPdfTextInBrowser(file);
        body = extractedText.trim()
          ? { mimeType: 'text/plain', fileName: file.name, textContent: extractedText }
          : { mimeType, fileName: file.name, base64Data: await readFileBase64(file) };
      } else {
        body = { mimeType, fileName: file.name, base64Data: await readFileBase64(file) };
      }

      const response = await fetch('/api/parse-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      const payload = await readApiJson(
        response,
        locale === 'fr'
          ? 'Impossible de lire ce document CV.'
          : 'Could not parse uploaded CV document.'
      );
      if (!response.ok) {
        // Local browser fallback for selectable PDFs & text files if server AI is temporarily unavailable
        let fallbackRaw = '';
        if (mimeType === 'application/pdf') {
          fallbackRaw = await extractPdfTextInBrowser(file).catch(() => '');
        } else if (mimeType.startsWith('text/')) {
          fallbackRaw = await file.text().catch(() => '');
        }
        if (fallbackRaw.trim()) {
          const localParsed = parsePlainTextProfile(fallbackRaw);
          applyParsedServerDocument(localParsed as unknown as Record<string, unknown>, file.name);
          incrementUploadCount();
          navigateTo('editor');
          showToast(
            locale === 'fr'
              ? `Document « ${file.name} » importé (mode local)`
              : `Imported "${file.name}" (local parser)`
          );
          return;
        }
        throw new Error(
          typeof payload.error === 'string' && payload.error
            ? payload.error
            : locale === 'fr'
            ? 'Impossible de lire ce document CV.'
            : 'Could not parse uploaded CV document.'
        );
      }

      const data =
        payload.data && typeof payload.data === 'object'
          ? (payload.data as Record<string, unknown>)
          : {};

      let matchedTemplateId: CVTemplateId | undefined;
      let croppedPhotoUrl: string | undefined;
      if (payload.template && typeof payload.template === 'object') {
        const t = payload.template as Partial<ExtractedTemplateConfig> & {
          photoBox?: PortraitBox;
        };
        if (mimeType.startsWith('image/') && t.photoBox) {
          const cropped = await cropPortraitFromImageFile(file, t.photoBox);
          if (cropped) croppedPhotoUrl = cropped;
        }
        const newTemplate: ExtractedTemplateConfig = {
          id: createId('extracted') as `extracted_${string}`,
          kind: 'cv',
          name:
            (typeof t.name === 'string' && t.name.trim()) ||
            file.name.replace(/\.[^.]+$/, '') ||
            'Uploaded CV Style',
          description:
            typeof t.description === 'string'
              ? t.description
              : 'Visual style matched from your uploaded CV.',
          createdAt: new Date().toISOString(),
          createdById: currentUser.id,
          createdByName: currentUser.displayName,
          isCommunity: false,
          layout: t.layout || 'top-banner-left-sidebar',
          sidebarWidth: t.sidebarWidth || 'medium',
          headerSurface: t.headerSurface || 'taupe',
          sidebarSurface: t.sidebarSurface || 'espresso',
          accentSurface: t.accentSurface || 'espresso',
          headerAlign: t.headerAlign || 'left',
          headingFont: t.headingFont || 'swiss',
          sectionStyle: t.sectionStyle || 'minimal',
          photoShape: t.photoShape || 'circle',
          sidebarSections:
            Array.isArray(t.sidebarSections) && t.sidebarSections.length > 0
              ? t.sidebarSections
              : ['skills', 'languages', 'interests'],
          density: t.density || 'balanced',
        };
        setLocalExtractedTemplates((prev) => [newTemplate, ...prev]);
        matchedTemplateId = newTemplate.id;
      }

      applyParsedServerDocument(data, file.name, matchedTemplateId, croppedPhotoUrl);
      incrementUploadCount();
      navigateTo('editor');
      setExpandedSection('personal');
      showToast(
        locale === 'fr'
          ? 'Document CV importé avec sa mise en page'
          : 'CV loaded with matched layout — ready to edit'
      );
    } catch (err) {
      // Automatic client-side fallback (PDF text layer or Tesseract OCR) so CV import works even if AI API is busy/offline
      try {
        const mimeType = resolveUploadMimeType(file);
        let fallbackRaw = '';
        if (mimeType === 'application/pdf') {
          fallbackRaw = await extractPdfTextInBrowser(file).catch(() => '');
        } else if (mimeType.startsWith('text/')) {
          fallbackRaw = await file.text().catch(() => '');
        } else if (mimeType.startsWith('image/')) {
          const Tesseract = await import('tesseract.js');
          const url = URL.createObjectURL(file);
          try {
            const ocr = await Tesseract.recognize(url, 'fra+eng');
            fallbackRaw = (ocr.data?.text || '').trim();
          } finally {
            URL.revokeObjectURL(url);
          }
        }
        if (fallbackRaw.trim()) {
          const localParsed = parsePlainTextProfile(fallbackRaw);
          applyParsedServerDocument(localParsed as unknown as Record<string, unknown>, file.name);
          incrementUploadCount();
          navigateTo('editor');
          setExpandedSection('personal');
          showToast(
            locale === 'fr'
              ? `Document « ${file.name} » importé automatiquement`
              : `Imported "${file.name}" automatically`
          );
          return;
        }
      } catch {
        // Fall through to toast error below
      }
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      showToast(
        isTimeout
          ? locale === 'fr'
            ? 'La lecture a pris trop de temps. Essayez un fichier PDF ou DOCX plus léger.'
            : 'Reading took too long. Try a smaller PDF or DOCX file.'
          : err instanceof Error
          ? err.message
          : locale === 'fr'
          ? 'Impossible de lire ce document.'
          : 'Could not extract data from this document.',
        'error'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setImportingDocument(false);
    }
  };

  const applyParsedServerLetter = useCallback(
    (parsed: Record<string, unknown>, fileName: string) => {
      const isLetterBlank = (l: CoverLetterDocument) =>
        !l.personal.firstName.trim() &&
        !l.personal.lastName.trim() &&
        !l.recipient.company.trim() &&
        !l.subject.trim() &&
        !l.body.trim();

      const buildImportedLetter = (prev: CoverLetterDocument): CoverLetterDocument => {
        const clean = (key: string) => String(parsed[key] || '').trim();
        const role = clean('role');
        const company = clean('company');
        const inferredTitle =
          clean('title') ||
          (company ? `Cover Letter — ${company}` : '') ||
          fileName.replace(/\.[^.]+$/, '') ||
          prev.title;

        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          title: inferredTitle,
          personal: {
            ...prev.personal,
            firstName: clean('firstName'),
            lastName: clean('lastName'),
            role,
            email: clean('email'),
            phone: clean('phone'),
            address: clean('address'),
            postalCode: clean('postalCode'),
            city: clean('city'),
          },
          recipient: {
            ...prev.recipient,
            company,
            contactName: clean('contactName'),
            department: clean('department'),
            address: clean('recipientAddress'),
            postalCode: clean('recipientPostalCode'),
            city: clean('recipientCity'),
          },
          date: clean('date'),
          city: clean('letterCity'),
          subject: clean('subject'),
          greeting: clean('greeting'),
          body: clean('body'),
          closing: clean('closing'),
          signatureName: clean('signatureName'),
        };
      };

      setLetters((prevLetters) => {
        const current = prevLetters.find((l) => l.id === activeLetter.id) || prevLetters[0];
        if (current && isLetterBlank(current)) {
          const next = buildImportedLetter(current);
          setActiveLetterId(next.id);
          return prevLetters.map((l) => (l.id === current.id ? next : l));
        }
        const freshBase = createBlankCoverLetter(locale, activeDoc);
        const fresh = buildImportedLetter({
          ...freshBase,
          templateId: current?.templateId || freshBase.templateId,
          design: current?.design || freshBase.design,
        });
        setActiveLetterId(fresh.id);
        return [fresh, ...prevLetters];
      });
    },
    [activeDoc, activeLetter.id, locale]
  );

  const handleImportLetterFile = async (file: File) => {
    if (!canUploadDocumentNow()) return;

    if (file.size > MAX_UPLOAD_FILE_BYTES) {
      showToast(
        locale === 'fr'
          ? 'Fichier trop volumineux. Veuillez choisir un fichier de moins de 15 Mo.'
          : 'File is too large. Please choose a file under 15 MB.',
        'error'
      );
      return;
    }

    if (isLegacyDocFile(file)) {
      showToast(
        locale === 'fr'
          ? 'Le format .doc ancien n’est pas pris en charge. Enregistrez-le en .docx ou .pdf puis réessayez.'
          : 'Legacy .doc files are not supported. Please save your letter as .docx or .pdf and upload again.',
        'error'
      );
      return;
    }

    if (file.name.toLowerCase().endsWith('.json')) {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object' && ('body' in parsed || 'recipient' in parsed)) {
          const base = createBlankCoverLetter(locale, activeDoc);
          const imported: CoverLetterDocument = {
            ...base,
            ...parsed,
            id: createId('ltr'),
            updatedAt: new Date().toISOString(),
            personal: {
              ...base.personal,
              ...(parsed.personal || {}),
            },
            design: {
              ...base.design,
              ...(parsed.design || {}),
            },
          };
          setLetters((prev) => [imported, ...prev]);
          setActiveLetterId(imported.id);
          incrementUploadCount();
          navigateTo('letter-editor');
          showToast(
            locale === 'fr'
              ? `Lettre « ${imported.title} » importée`
              : `Imported "${imported.title}"`
          );
          return;
        }
      } catch {
        showToast(
          locale === 'fr' ? 'Fichier JSON de lettre invalide.' : 'Invalid cover letter JSON file.',
          'error'
        );
        return;
      }
    }

    setImportingLetter(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 95000);
    try {
      const mimeType = resolveUploadMimeType(file);
      const body = mimeType.startsWith('text/')
        ? { mimeType, fileName: file.name, textContent: await file.text() }
        : { mimeType, fileName: file.name, base64Data: await readFileBase64(file) };

      const response = await fetch('/api/parse-cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      const payload = await readApiJson(
        response,
        locale === 'fr'
          ? 'Impossible de lire cette lettre.'
          : 'Could not parse uploaded cover letter.'
      );
      if (!response.ok) {
        throw new Error(
          typeof payload.error === 'string' && payload.error
            ? payload.error
            : locale === 'fr'
            ? 'Impossible de lire cette lettre.'
            : 'Could not parse uploaded cover letter.'
        );
      }

      const data =
        payload.data && typeof payload.data === 'object'
          ? (payload.data as Record<string, unknown>)
          : {};
      applyParsedServerLetter(data, file.name);
      incrementUploadCount();
      navigateTo('letter-editor');
      showToast(
        locale === 'fr'
          ? 'Lettre de motivation importée — prête à modifier'
          : 'Cover letter loaded — ready to edit'
      );
    } catch (err) {
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      showToast(
        isTimeout
          ? locale === 'fr'
            ? 'La lecture a pris trop de temps. Essayez un fichier PDF ou DOCX plus léger.'
            : 'Reading took too long. Try a smaller PDF or DOCX file.'
          : err instanceof Error
          ? err.message
          : locale === 'fr'
          ? 'Impossible de lire cette lettre.'
          : 'Could not extract data from this cover letter.',
        'error'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setImportingLetter(false);
    }
  };

  const handleLinkedinImport = (rawText: string) => {
    const extracted = parsePlainTextProfile(rawText);
    updateActiveDocument((prev) => {
      const nextOptional = new Set(prev.personal.enabledOptionalFields);
      if (extracted.linkedin) nextOptional.add('linkedin');
      if (extracted.website) nextOptional.add('website');

      const existingSkillNames = new Set(prev.skills.map((sk) => sk.name.toLowerCase()));
      const addedSkills = (extracted.skills || [])
        .filter((name) => !existingSkillNames.has(name.toLowerCase()))
        .map((name) => ({ id: createId('sk'), name, category: '', level: 'Advanced' }));

      const existingLangNames = new Set(prev.languages.map((l) => l.name.toLowerCase()));
      const addedLangs = (extracted.languages || [])
        .filter((name) => !existingLangNames.has(name.toLowerCase()))
        .map((name) => ({ id: createId('lang'), name, level: 'Fluent (C2)' }));

      return {
        ...prev,
        personal: {
          ...prev.personal,
          firstName: extracted.firstName ?? prev.personal.firstName,
          lastName: extracted.lastName ?? prev.personal.lastName,
          role: extracted.role ?? prev.personal.role,
          email: extracted.email ?? prev.personal.email,
          phone: extracted.phone ?? prev.personal.phone,
          city: extracted.city ?? prev.personal.city,
          linkedin: extracted.linkedin ?? prev.personal.linkedin,
          website: extracted.website ?? prev.personal.website,
          enabledOptionalFields: Array.from(nextOptional),
        },
        summary: extracted.summary ?? prev.summary,
        skills: addedSkills.length > 0 ? [...prev.skills, ...addedSkills] : prev.skills,
        languages: addedLangs.length > 0 ? [...prev.languages, ...addedLangs] : prev.languages,
      };
    });
    setLinkedinModalOpen(false);
    showToast(
      locale === 'fr'
        ? 'Profil LinkedIn importé dans le CV'
        : 'Imported LinkedIn profile details'
    );
  };

  const handleApplyProfileToActiveCv = (next: ProfileDefaults) => {
    updateActiveDocument((prev) => ({
      ...prev,
      personal: {
        ...prev.personal,
        firstName: next.firstName || prev.personal.firstName,
        lastName: next.lastName || prev.personal.lastName,
        role: next.role || prev.personal.role,
        email: next.email || prev.personal.email,
        phone: next.phone || prev.personal.phone,
        address: next.address || prev.personal.address,
        postalCode: next.postalCode || prev.personal.postalCode,
        city: next.city || prev.personal.city,
        photoUrl: next.photoUrl || prev.personal.photoUrl,
      },
    }));
    showToast(
      locale === 'fr'
        ? 'Profil appliqué à votre CV actif'
        : 'Applied profile details to your active CV'
    );
  };

  const unifiedLibraryItems = useMemo(
    () => buildUnifiedLibraryItems(documents, letters, libraryMeta),
    [documents, letters, libraryMeta]
  );

  const trashCount = useMemo(
    () => unifiedLibraryItems.filter((it) => Boolean(it.trashedAt)).length,
    [unifiedLibraryItems]
  );

  const handleOpenLibraryItem = (id: string, kind: LibraryDocKind) => {
    if (kind === 'cv') {
      switchDocument(id);
    } else {
      handleOpenLetter(id);
    }
  };

  const handleDuplicateLibraryItem = (id: string, kind: LibraryDocKind) => {
    if (kind === 'cv') {
      handleDuplicate(id);
    } else {
      handleDuplicateLetter(id);
    }
  };

  const handleRenameLibraryItem = (id: string, kind: LibraryDocKind, nextTitle: string) => {
    if (kind === 'cv') {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === id ? { ...d, title: nextTitle, updatedAt: new Date().toISOString() } : d
        )
      );
    } else {
      setLetters((prev) =>
        prev.map((l) =>
          l.id === id ? { ...l, title: nextTitle, updatedAt: new Date().toISOString() } : l
        )
      );
    }
    showToast(locale === 'fr' ? 'Document renommé' : 'Document renamed');
  };

  const handleMoveItemsToTrash = (ids: string[]) => {
    setLibraryMeta((prev) => moveDocsToTrashInMeta(prev, ids));
    showToast(
      locale === 'fr'
        ? `${ids.length} document(s) déplacé(s) dans la corbeille`
        : `Moved ${ids.length} document(s) to Trash`
    );
  };

  const handleRestoreItemsFromTrash = (ids: string[]) => {
    setLibraryMeta((prev) => restoreDocsFromTrashInMeta(prev, ids));
    showToast(
      locale === 'fr'
        ? `${ids.length} document(s) restauré(s)`
        : `Restored ${ids.length} document(s)`
    );
  };

  const handleDeleteItemsPermanently = (
    targets: Array<{ id: string; kind: LibraryDocKind }>
  ) => {
    const cvIds = new Set(targets.filter((t) => t.kind === 'cv').map((t) => t.id));
    const letterIds = new Set(targets.filter((t) => t.kind === 'letter').map((t) => t.id));
    if (cvIds.size > 0) {
      setDocuments((prev) => prev.filter((d) => !cvIds.has(d.id)));
    }
    if (letterIds.size > 0) {
      setLetters((prev) => prev.filter((l) => !letterIds.has(l.id)));
    }
    setLibraryMeta((prev) =>
      purgeDocsFromMeta(
        prev,
        targets.map((t) => t.id)
      )
    );
    showToast(
      locale === 'fr'
        ? `${targets.length} document(s) supprimé(s) définitivement`
        : `Permanently deleted ${targets.length} document(s)`
    );
  };

  const [selectedTemplateSlug, setSelectedTemplateSlug] = useState<string | null>(null);

  const handleUseMarketplaceTemplate = (tpl: MarketplaceTemplate) => {
    setActivePublicPage(null);
    setSelectedTemplateSlug(null);
    if (tpl.editorTarget === 'cv-profession' && tpl.sourceRefId) {
      const preset = ALL_PROFESSION_TEMPLATES.find((p) => p.id === tpl.sourceRefId);
      if (preset) {
        handleCreateFromProfession(preset);
        return;
      }
      handleCreateBlank();
      return;
    }
    if (tpl.editorTarget === 'cover-letter' && tpl.sourceRefId) {
      handleCreateLetter(tpl.sourceRefId as CoverLetterTemplateId);
      return;
    }
    if (tpl.editorTarget === 'smart-letter') {
      setSmartLetterStudioOpen(true);
      return;
    }
    if (tpl.editorTarget === 'invoice') {
      setInvoiceStudioOpen(true);
      return;
    }
    // Word document template — clone fresh blocks into Word Editor (never mutates original)
    const isFrNow = locale === 'fr';
    const title = isFrNow ? tpl.titleFr : tpl.titleEn;
    setDocEditorSeed({
      mode: 'word',
      initialWordDocument: {
        title,
        sourceFilename: `${tpl.slug}.docx`,
        paperSize: tpl.pageSize === 'US Letter' ? 'letter' : 'a4',
        fontStyle: 'sans',
        accentHex: tpl.accentHex || '#2463EB',
        blocks: (tpl.wordSeedBlocks || []).map((b) => ({
          ...b,
          id: createBlockId(),
        })),
      },
    });
  };

  const handleShellSelectNav = (nav: ShellNavId) => {
    if (nav === 'dashboard') {
      navigateTo('library');
    } else if (nav === 'documents') {
      setDocsFilterView('all');
      navigateTo('documents');
    } else if (nav === 'recent') {
      setDocsFilterView('recent');
      navigateTo('documents');
    } else if (nav === 'starred') {
      setDocsFilterView('starred');
      navigateTo('documents');
    } else if (nav === 'shared') {
      setDocsFilterView('shared');
      navigateTo('documents');
    } else if (nav === 'trash') {
      setDocsFilterView('trash');
      navigateTo('documents');
    } else if (nav === 'templates') {
      setSelectedTemplateSlug(null);
      navigateTo('templates');
    } else if (nav === 'settings') {
      navigateTo('profile');
    }
  };

  const isShellView = view === 'library' || view === 'documents' || view === 'templates';
  const isHubView = view === 'letters';
  const isProfileView = view === 'profile';
  const isCenteredBar = isHubView || isProfileView;
  const isLetterView = view === 'letter-editor' || view === 'letter-preview';
  const isPreviewOnly = view === 'preview' || view === 'letter-preview';

  return (
    <>
      <div
        className={`no-print min-h-screen flex flex-col bg-[#F5F8FF] dark:bg-[#081121] text-slate-900 dark:text-slate-100 ${
          view !== 'landing' && view !== 'auth' && !isShellView ? 'pt-14' : ''
        }`}
      >
        {/* Fixed Sticky Blue & White Top Bar (Hidden on Public Home, Auth & Unified AppShell Views) */}
        {view !== 'landing' && view !== 'auth' && !isShellView && (
          <header
            className={`fixed top-0 inset-x-0 z-40 h-14 bg-white/95 backdrop-blur-sm text-slate-900 px-2.5 sm:px-5 border-b border-blue-100 ${
              isCenteredBar
                ? 'flex items-center justify-between gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:gap-3'
                : 'flex items-center justify-between gap-1.5 sm:gap-4'
            }`}
          >
            {/* Left Zone: Sidebar Button on Hub Views · Back Button on Profile/Editors/Previews */}
            <div className={`flex items-center gap-1.5 sm:gap-2 shrink-0 ${isCenteredBar ? 'sm:justify-self-start' : ''}`}>
              {isHubView ? (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  aria-label={locale === 'fr' ? 'Ouvrir le menu latéral' : 'Open sidebar menu'}
                  className="w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-md border border-blue-100 bg-white text-slate-700 hover:text-blue-700 hover:border-blue-300 hover:bg-blue-50/70 transition-colors"
                >
                  <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleHeaderBack}
                  title={locale === 'fr' ? 'Retour' : 'Back'}
                  aria-label={locale === 'fr' ? 'Retour' : 'Back'}
                  className="h-8 sm:h-9 px-2 sm:px-2.5 flex items-center justify-center gap-1.5 rounded-md border border-blue-100 text-slate-700 hover:text-blue-700 hover:border-blue-300 hover:bg-blue-50/70 text-xs font-medium transition-colors whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="hidden sm:inline">{locale === 'fr' ? 'Retour' : 'Back'}</span>
                </button>
              )}
            </div>

            {/* Center Zone: App Name on Hub Views · Profile Title · Document Title on Editors */}
            <div
              className={`flex items-center justify-center gap-1.5 min-w-0 overflow-hidden ${
                isCenteredBar ? 'sm:justify-self-center flex-1 sm:flex-none' : 'flex-1 max-w-md px-0.5 sm:px-1'
              }`}
            >
              {isHubView ? (
                <button
                  type="button"
                  onClick={() => navigateTo('landing')}
                  title={locale === 'fr' ? "Page d'accueil" : 'Home page'}
                  className="inline-flex items-center gap-1.5 sm:gap-2 font-serif text-[15px] sm:text-xl font-semibold tracking-tight text-[#0F244D] whitespace-nowrap min-w-0"
                >
                  <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-md bg-blue-600 flex items-center justify-center shrink-0">
                    <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                  </span>
                  <span className="truncate">SWEETO DOCs</span>
                </button>
              ) : isProfileView ? (
                <span className="font-serif text-base sm:text-lg font-semibold text-[#0F244D] whitespace-nowrap">
                  {locale === 'fr' ? 'Mon profil' : 'Profile'}
                </span>
              ) : isPreviewOnly ? (
                <span className="text-sm font-semibold text-[#0F244D] truncate">
                  {s.preview}
                </span>
              ) : view === 'letter-editor' ? (
                <>
                  <input
                    type="text"
                    aria-label={locale === 'fr' ? 'Titre de la lettre' : 'Cover letter title'}
                    value={activeLetter.title}
                    placeholder={s.untitledLetter}
                    onChange={(e) =>
                      updateActiveLetter((prev) => ({ ...prev, title: e.target.value }))
                    }
                    className="bg-transparent text-center text-sm font-semibold text-[#0F244D] placeholder:text-slate-400 px-1.5 py-1 rounded border border-transparent hover:border-blue-200 focus:border-blue-500 focus:bg-blue-50/40 focus:outline-none truncate min-w-0 w-full flex-1 max-w-[260px]"
                  />
                  <CloudCheck
                    className="hidden sm:block w-4 h-4 text-blue-600 shrink-0"
                    aria-label={s.saved}
                  />
                </>
              ) : (
                <>
                  <input
                    type="text"
                    aria-label={locale === 'fr' ? 'Titre du CV' : 'CV document title'}
                    value={activeDoc.title}
                    placeholder={s.untitledCv}
                    onChange={(e) =>
                      updateActiveDocument((prev) => ({ ...prev, title: e.target.value }))
                    }
                    className="bg-transparent text-center text-sm font-semibold text-[#0F244D] placeholder:text-slate-400 px-1.5 py-1 rounded border border-transparent hover:border-blue-200 focus:border-blue-500 focus:bg-blue-50/40 focus:outline-none truncate min-w-0 w-full flex-1 max-w-[260px]"
                  />
                  <CloudCheck
                    className="hidden sm:block w-4 h-4 text-blue-600 shrink-0"
                    aria-label={s.saved}
                  />
                </>
              )}
            </div>

            {/* Right Zone: Profile Logo on Hub · Home Link on Profile · Options + Export PDF on Editors */}
            <div
              className={`flex items-center gap-1 sm:gap-2 shrink-0 relative ${
                isCenteredBar ? 'sm:justify-self-end' : ''
              }`}
            >
              <NotificationToggle
                locale={locale}
                enabled={notificationsEnabled}
                notifications={notifications}
                onToggleEnabled={handleToggleNotifications}
                onMarkRead={handleMarkNotificationRead}
                onMarkAllRead={handleMarkAllNotificationsRead}
                onClearAll={handleClearNotifications}
                compact
              />
              {isHubView ? (
                <button
                  type="button"
                  onClick={() => navigateTo('profile')}
                  title={locale === 'fr' ? 'Mon profil / compte' : 'Profile / Account'}
                  aria-label={locale === 'fr' ? 'Mon profil / compte' : 'Profile / Account'}
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-blue-100 bg-blue-50/70 hover:border-blue-400 hover:bg-blue-100 text-blue-700 flex items-center justify-center overflow-hidden transition-colors shrink-0"
                >
                  {profileDefaults.photoUrl ? (
                    <img
                      src={profileDefaults.photoUrl}
                      alt={
                        [profileDefaults.firstName, profileDefaults.lastName]
                          .filter(Boolean)
                          .join(' ') || 'Account'
                      }
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserCircle2 className="w-5 h-5" />
                  )}
                </button>
              ) : isProfileView ? (
                <button
                  type="button"
                  onClick={() => navigateTo('landing')}
                  className="inline-flex items-center gap-1.5 font-serif text-sm font-semibold text-[#0F244D] hover:text-blue-700 transition-colors whitespace-nowrap"
                >
                  <span className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center shrink-0">
                    <FileText className="w-3.5 h-3.5 text-white" />
                  </span>
                  <span className="hidden sm:inline">SWEETO DOCs</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setDownloadMenuOpen(false);
                      setTopMenuOpen(false);
                      setAiReviewModal({
                        kind: isLetterView ? 'letter' : 'cv',
                        tab: 'review',
                      });
                    }}
                    title={
                      locale === 'fr'
                        ? 'Analyser ce document (compétences, mise en page, ciblage)'
                        : 'AI Review (missing skills, formatting & job tailoring)'
                    }
                    aria-label={locale === 'fr' ? 'Analyse IA' : 'AI Review'}
                    className="h-8 sm:h-9 px-2.5 sm:px-3.5 flex items-center justify-center gap-1.5 rounded-full border border-blue-200 bg-[#EEF3FA] text-[#092D64] hover:bg-blue-100 hover:border-[#2463EB] text-xs font-bold transition-colors whitespace-nowrap shrink-0"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5 text-[#2463EB]" />
                    <span className="hidden sm:inline">
                      {locale === 'fr' ? 'Analyse IA' : 'AI Review'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDownloadMenuOpen(false);
                      setTopMenuOpen((o) => !o);
                    }}
                    aria-label={locale === 'fr' ? 'Plus d’options' : 'More options'}
                    className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-full border border-slate-200 text-slate-700 hover:text-[#092D64] hover:border-[#2463EB] hover:bg-blue-50/70 transition-colors"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setTopMenuOpen(false);
                        setDownloadMenuOpen((o) => !o);
                      }}
                      title={locale === 'fr' ? 'Exporter en PDF ou Word' : 'Export as PDF or Word'}
                      aria-label={locale === 'fr' ? 'Exporter en PDF ou Word' : 'Export as PDF or Word'}
                      aria-expanded={downloadMenuOpen}
                      className="h-8 sm:h-9 px-3 sm:px-4 flex items-center justify-center gap-1.5 rounded-full bg-[#092D64] hover:bg-[#2463EB] text-white text-xs font-extrabold shadow-sm transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">
                        {locale === 'fr' ? 'Exporter' : 'Export'}
                      </span>
                    </button>

                    {downloadMenuOpen && (
                      <div className="absolute right-0 top-11 z-40 w-56 bg-white text-[#0F244D] border border-blue-100 rounded-lg shadow-xl py-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setDownloadMenuOpen(false);
                            const id = isLetterView ? activeLetter.id : activeDoc.id;
                            const title = isLetterView
                              ? activeLetter.title || s.untitledLetter
                              : activeDoc.title || s.untitledCv;
                            runPaidExportAction(
                              id,
                              title,
                              isLetterView ? 'letter' : 'cv',
                              locale === 'fr' ? 'PDF / Impression' : 'PDF / Print',
                              true,
                              () => window.print()
                            );
                          }}
                          className="w-full text-left px-3.5 py-2.5 hover:bg-blue-50 flex items-center justify-between gap-2 font-semibold text-[#0F244D]"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Download className="w-3.5 h-3.5 text-blue-600" />
                            <span>{locale === 'fr' ? 'Enregistrer en PDF' : 'Save as PDF'}</span>
                          </span>
                          {!proUnlocked &&
                            !paidExportIds.includes(
                              isLetterView ? activeLetter.id : activeDoc.id
                            ) && (
                              <span className="text-[10px] font-mono text-blue-700 whitespace-nowrap shrink-0">
                                {SINGLE_EXPORT_PRICE_FCFA} F
                              </span>
                            )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDownloadMenuOpen(false);
                            const id = isLetterView ? activeLetter.id : activeDoc.id;
                            const title = isLetterView
                              ? activeLetter.title || s.untitledLetter
                              : activeDoc.title || s.untitledCv;
                            runPaidExportAction(
                              id,
                              title,
                              isLetterView ? 'letter' : 'cv',
                              locale === 'fr' ? 'Document Word (.docx)' : 'Word Document (.docx)',
                              false,
                              async () => {
                                if (isLetterView) {
                                  await exportLetterAsWord(activeLetter, locale);
                                } else {
                                  await exportDocumentAsWord(activeDoc, locale);
                                }
                                showToast(
                                  locale === 'fr'
                                    ? 'Document Word (.docx) téléchargé'
                                    : 'Downloaded Word document (.docx)'
                                );
                              }
                            );
                          }}
                          className="w-full text-left px-3.5 py-2.5 hover:bg-blue-50 flex items-center justify-between gap-2 font-semibold text-[#0F244D]"
                        >
                          <span className="inline-flex items-center gap-2">
                            <FileText className="w-3.5 h-3.5 text-blue-600" />
                            <span>
                              {locale === 'fr' ? 'Document Word (.docx)' : 'Word Document (.docx)'}
                            </span>
                          </span>
                          {!proUnlocked &&
                            !paidExportIds.includes(
                              isLetterView ? activeLetter.id : activeDoc.id
                            ) && (
                              <span className="text-[10px] font-mono text-blue-700 whitespace-nowrap shrink-0">
                                {SINGLE_EXPORT_PRICE_FCFA} F
                              </span>
                            )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDownloadMenuOpen(false);
                            const id = isLetterView ? activeLetter.id : activeDoc.id;
                            const title = isLetterView
                              ? activeLetter.title || s.untitledLetter
                              : activeDoc.title || s.untitledCv;
                            runPaidExportAction(
                              id,
                              title,
                              isLetterView ? 'letter' : 'cv',
                              locale === 'fr' ? 'Partage WhatsApp (.docx)' : 'Share to WhatsApp (.docx)',
                              false,
                              async () => {
                                const { blob, fileName } = isLetterView
                                  ? await buildLetterWordBlob(activeLetter, locale)
                                  : await buildDocumentWordBlob(activeDoc, locale);
                                const res = await shareRealFile(blob, fileName, {
                                  title,
                                  locale,
                                });
                                if (res.message) showToast(res.message);
                              }
                            );
                          }}
                          className="w-full text-left px-3.5 py-2.5 hover:bg-emerald-50 border-t border-slate-100 flex items-center justify-between gap-2 font-semibold text-emerald-700"
                        >
                          <span className="inline-flex items-center gap-2">
                            <FileText className="w-3.5 h-3.5 text-emerald-600" />
                            <span>
                              {locale === 'fr' ? 'Partager sur WhatsApp (.docx)' : 'Share to WhatsApp (.docx)'}
                            </span>
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}

            {topMenuOpen && (
              <div className="absolute right-0 top-10 z-40 w-56 bg-white text-[#0F244D] border border-blue-100 rounded-lg shadow-xl py-1.5 text-xs">
                {isLetterView ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        openTemplatesPage('cover-letters');
                        setTopMenuOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-blue-50 font-semibold text-blue-700"
                    >
                      {locale === 'fr'
                        ? `Modèles de lettre (${COVER_LETTER_TEMPLATES.length})`
                        : `Letter Templates (${COVER_LETTER_TEMPLATES.length})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        openTemplateExtractor('letter');
                        setTopMenuOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-blue-50 font-medium text-blue-700"
                    >
                      {locale === 'fr' ? 'Extraire un modèle de lettre' : 'Extract letter template'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleCreateLetter();
                        setTopMenuOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-blue-50 font-medium"
                    >
                      {s.createNewLetter}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        openTemplatesPage('professions');
                        setTopMenuOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-blue-50 font-semibold text-blue-700"
                    >
                      {locale === 'fr'
                        ? `Modèles CV (${ALL_PROFESSION_TEMPLATES.length})`
                        : `CV Templates (${ALL_PROFESSION_TEMPLATES.length})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        openTemplateExtractor('cv');
                        setTopMenuOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-blue-50 font-medium text-blue-700"
                    >
                      {s.extractTemplate}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleCreateBlank();
                        setTopMenuOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-blue-50 font-medium"
                    >
                      {s.createNewCv}
                    </button>
                  </>
                )}

                <div className="my-1 border-t border-blue-100" />
                <button
                  type="button"
                  onClick={() => {
                    handleToggleLocale();
                    setTopMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-blue-50 flex items-center justify-between"
                >
                  <span>{locale === 'fr' ? 'Langue : Français' : 'Language: English'}</span>
                  <span className="font-mono text-[11px] text-blue-600">
                    {locale === 'fr' ? 'EN' : 'FR'}
                  </span>
                </button>
                <div className="my-1 border-t border-blue-100" />
                <button
                  type="button"
                  onClick={() => {
                    navigateTo('landing');
                    setTopMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-blue-50"
                >
                  {locale === 'fr' ? "Page d'accueil" : 'Home page'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigateTo('library');
                    setTopMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 hover:bg-blue-50 font-medium"
                >
                  {s.myLibrary}
                </button>

                {!isLetterView && !isHubView && (
                  <>
                    <div className="my-1 border-t border-blue-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setTopMenuOpen(false);
                        runPaidExportAction(
                          activeDoc.id,
                          activeDoc.title || s.untitledCv,
                          'cv',
                          locale === 'fr' ? 'Sauvegarde JSON' : 'JSON Backup',
                          false,
                          () => {
                            exportDocumentAsJSON(activeDoc);
                            showToast(
                              locale === 'fr' ? 'Fichier JSON téléchargé' : 'Downloaded JSON backup'
                            );
                          }
                        );
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-blue-50"
                    >
                      {s.exportJson}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTopMenuOpen(false);
                        runPaidExportAction(
                          activeDoc.id,
                          activeDoc.title || s.untitledCv,
                          'cv',
                          'Markdown (.md)',
                          false,
                          () => {
                            exportDocumentAsMarkdown(activeDoc, locale);
                            showToast(
                              locale === 'fr'
                                ? 'Fichier Markdown téléchargé'
                                : 'Downloaded Markdown (.md)'
                            );
                          }
                        );
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-blue-50"
                    >
                      {s.exportMarkdown}
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </header>
        )}

        {/* Main Workspace Body */}
        <main className="flex-1 min-h-0 relative">
          {/* DEDICATED PUBLIC PAGES (/features, /features/:slug, /templates, /templates/:slug, /pricing, /resources, /about, /contact, /privacy, /terms, /cookies, /security) */}
          {view === 'landing' && activePublicPage && (
            <PublicPagesView
              page={activePublicPage}
              locale={locale}
              theme={theme}
              isAuthenticated={Boolean(authUser)}
              proUnlocked={proUnlocked}
              onGoHome={() => {
                setActivePublicPage(null);
                try {
                  if (window.location.pathname !== '/') {
                    window.history.pushState({ view: 'landing' }, '', '/');
                  }
                } catch {
                  // Ignore
                }
              }}
              onNavigatePublic={navigateToPublicPage}
              onOpenTemplates={() => navigateToPublicPage({ kind: 'templates' })}
              onOpenDashboard={() => navigateTo('library')}
              onOpenAuth={openAuth}
              onToggleLocale={handleToggleLocale}
              onToggleTheme={handleToggleTheme}
              onLaunchStudio={(slug: PublicFeatureSlug) => {
                setActivePublicPage(null);
                if (slug === 'word-editor' || slug === 'pdf-editor' || slug === 'ai-assistant') {
                  setDocEditorSeed({ mode: 'hub' });
                } else if (slug === 'cv-builder') {
                  handleCreateBlank();
                } else if (slug === 'invoice-generator') {
                  setInvoiceStudioOpen(true);
                } else if (slug === 'document-converter') {
                  setConverterTool('pdf-to-word');
                } else if (slug === 'photo-editor') {
                  setHeadshotModalOpen(true);
                }
              }}
              onUseMarketplaceTemplate={handleUseMarketplaceTemplate}
              onOpenTemplateExtractor={() => openTemplateExtractor('cv')}
            />
          )}

          {/* PUBLIC LANDING HOME PAGE (/) */}
          {view === 'landing' && !activePublicPage && (
            <RedesignedHomePage
              locale={locale}
              theme={theme}
              isAuthenticated={Boolean(authUser)}
              importingDocument={importingDocument}
              onToggleLocale={handleToggleLocale}
              onToggleTheme={handleToggleTheme}
              onGoHome={() => {
                setActivePublicPage(null);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onNavigatePublic={navigateToPublicPage}
              onOpenDashboard={() => navigateTo('library')}
              onOpenDocuments={() => {
                setDocsFilterView('all');
                navigateTo('documents');
              }}
              onOpenTemplates={() => navigateToPublicPage({ kind: 'templates' })}
              onOpenAuth={openAuth}
              onLaunchStudio={(slug: PublicFeatureSlug) => {
                if (slug === 'word-editor' || slug === 'pdf-editor' || slug === 'ai-assistant') {
                  setDocEditorSeed({ mode: 'hub' });
                } else if (slug === 'cv-builder') {
                  handleCreateBlank();
                } else if (slug === 'invoice-generator') {
                  setInvoiceStudioOpen(true);
                } else if (slug === 'document-converter') {
                  setConverterTool('pdf-to-word');
                } else if (slug === 'photo-editor') {
                  setHeadshotModalOpen(true);
                }
              }}
              onOpenSmartLetters={() => setSmartLetterStudioOpen(true)}
              onUseMarketplaceTemplate={handleUseMarketplaceTemplate}
              onImportFile={(file) => {
                const lower = file.name.toLowerCase();
                if (lower.endsWith('.docx') || lower.endsWith('.pdf') || file.type.startsWith('image/')) {
                  setDocEditorSeed({
                    mode: lower.endsWith('.docx') ? 'word' : 'pdf',
                    file,
                  });
                } else {
                  void handleImportCVFile(file);
                }
              }}
            />
          )}

          {/* LOGIN / SIGN UP PAGE */}
          {view === 'auth' && (
            <AuthPage
              locale={locale}
              initialMode={authMode}
              sessionNotice={authNotice}
              onAuthSuccess={handleAuthSuccess}
              onBack={handleHeaderBack}
              onContinueGuest={() => {
                setAuthNotice(null);
                navigateTo('library');
              }}
              onToggleLocale={handleToggleLocale}
              notificationsEnabled={notificationsEnabled}
              notifications={notifications}
              onToggleNotifications={handleToggleNotifications}
              onMarkNotificationRead={handleMarkNotificationRead}
              onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
              onClearNotifications={handleClearNotifications}
            />
          )}

          {/* PROFILE PAGE */}
          {view === 'profile' && (
            <ProfilePage
              locale={locale}
              currentUser={currentUser}
              accounts={accounts}
              defaults={profileDefaults}
              documentCount={documents.length}
              letterCount={letters.length}
              onSave={(next) => {
                setProfileDefaults(next);
                showToast(
                  locale === 'fr'
                    ? 'Profil enregistré'
                    : 'Saved profile details'
                );
              }}
              onApplyToActiveCv={handleApplyProfileToActiveCv}
              onSwitchAccount={handleSwitchAccount}
              onCreateAccount={handleCreateAccount}
              onDeleteAccount={handleDeleteAccount}
              onToggleLocale={handleToggleLocale}
              onOpenHelp={() => setHelpModalOpen(true)}
              onNavigate={navigateTo}
              authUser={authUser}
              onOpenAuth={openAuth}
              onLogout={handleLogout}
            />
          )}

          {/* UNIFIED APP SHELL: Page 2 (/app/dashboard), Page 3 (/app/library & /app/documents), & In-App Templates (/app/templates) */}
          {isShellView && (
            <AppShell
              locale={locale}
              theme={theme}
              activeNav={
                view === 'library'
                  ? 'dashboard'
                  : view === 'templates'
                  ? 'templates'
                  : docsFilterView === 'recent'
                  ? 'recent'
                  : docsFilterView === 'starred'
                  ? 'starred'
                  : docsFilterView === 'shared'
                  ? 'shared'
                  : docsFilterView === 'trash'
                  ? 'trash'
                  : 'documents'
              }
              breadcrumb={
                view === 'library'
                  ? locale === 'fr'
                    ? 'Tableau de bord'
                    : 'Dashboard'
                  : view === 'templates'
                  ? locale === 'fr'
                    ? 'Bibliothèque de modèles'
                    : 'Templates Marketplace'
                  : docsFilterView === 'trash'
                  ? locale === 'fr'
                    ? 'Corbeille'
                    : 'Trash'
                  : locale === 'fr'
                  ? 'Bibliothèque · Mes Documents'
                  : 'Library · My Documents'
              }
              workspaceName={
                workspaceMode === 'business'
                  ? locale === 'fr'
                    ? 'SWEETO Entreprise'
                    : 'SWEETO Business'
                  : authUser?.displayName ||
                    currentUser.displayName ||
                    (locale === 'fr' ? 'Espace Personnel' : 'Personal Workspace')
              }
              workspaceMode={workspaceMode}
              trashCount={trashCount}
              planTier={planTier}
              saveState={authUser ? 'saved' : 'offline'}
              searchQuery={shellSearchQuery}
              authUser={authUser}
              notificationsEnabled={notificationsEnabled}
              notifications={notifications}
              onChangeSearchQuery={setShellSearchQuery}
              onSelectNav={handleShellSelectNav}
              onToggleWorkspaceMode={setWorkspaceMode}
              onToggleLocale={handleToggleLocale}
              onToggleTheme={handleToggleTheme}
              onOpenWordEditor={() => setDocEditorSeed({ mode: 'hub' })}
              onOpenPdfStudio={() => setDocEditorSeed({ mode: 'hub' })}
              onOpenCvBuilder={() => handleCreateBlank()}
              onOpenLetterStudio={() => setSmartLetterStudioOpen(true)}
              onOpenBusinessDocs={() => setInvoiceStudioOpen(true)}
              onOpenPhotoStudio={() => setHeadshotModalOpen(true)}
              onOpenConverter={() => setConverterTool('pdf-to-word')}
              onOpenAiStudio={() => setDocEditorSeed({ mode: 'hub' })}
              onOpenPricing={() => setUnlockModal({ open: true, reason: 'plans' })}
              onOpenHelp={() => setHelpModalOpen(true)}
              onOpenAuth={openAuth}
              onLogout={handleLogout}
              onGoHome={() => navigateTo('landing')}
              onToggleNotifications={handleToggleNotifications}
              onMarkNotificationRead={handleMarkNotificationRead}
              onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
              onClearNotifications={handleClearNotifications}
            >
              {view === 'library' ? (
                <UnifiedDashboardView
                  locale={locale}
                  userName={authUser?.displayName || profileDefaults.firstName || ''}
                  workspaceName={
                    workspaceMode === 'business'
                      ? locale === 'fr'
                        ? 'Espace Entreprise'
                        : 'Business Workspace'
                      : locale === 'fr'
                      ? 'Espace Personnel'
                      : 'Personal Workspace'
                  }
                  planTier={planTier}
                  items={unifiedLibraryItems}
                  searchQuery={shellSearchQuery}
                  onChangeSearchQuery={setShellSearchQuery}
                  onOpenWordEditor={() => setDocEditorSeed({ mode: 'hub' })}
                  onOpenPdfStudio={() => setDocEditorSeed({ mode: 'hub' })}
                  onCreateCv={() => handleCreateBlank()}
                  onOpenBusinessDocs={() => setInvoiceStudioOpen(true)}
                  onOpenPhotoStudio={() => setHeadshotModalOpen(true)}
                  onOpenAiStudio={() => setDocEditorSeed({ mode: 'hub' })}
                  onUploadFile={() => setDocEditorSeed({ mode: 'hub' })}
                  onViewAllDocuments={() => {
                    setDocsFilterView('all');
                    navigateTo('documents');
                  }}
                  onOpenItem={handleOpenLibraryItem}
                  onDuplicateItem={handleDuplicateLibraryItem}
                  onRenameItem={handleRenameLibraryItem}
                  onToggleStar={(id) => setLibraryMeta((prev) => toggleStarInMeta(prev, id))}
                  onMoveToTrash={(id) => handleMoveItemsToTrash([id])}
                  onOpenPricing={() => setUnlockModal({ open: true, reason: 'plans' })}
                />
              ) : view === 'templates' ? (
                <TemplatesMarketplaceView
                  locale={locale}
                  selectedSlug={selectedTemplateSlug}
                  isAppMode
                  proUnlocked={proUnlocked}
                  onSelectTemplateSlug={setSelectedTemplateSlug}
                  onUseTemplate={handleUseMarketplaceTemplate}
                  onOpenTemplateExtractor={() => openTemplateExtractor('cv')}
                />
              ) : (
                <UnifiedDocumentsView
                  locale={locale}
                  initialFilter={docsFilterView}
                  items={unifiedLibraryItems}
                  folders={libraryMeta.folders}
                  searchQuery={shellSearchQuery}
                  onChangeSearchQuery={setShellSearchQuery}
                  onCreateCv={() => handleCreateBlank()}
                  onCreateLetter={() => handleCreateLetter()}
                  onOpenWordEditor={() => setDocEditorSeed({ mode: 'word' })}
                  onOpenPdfStudio={() => setDocEditorSeed({ mode: 'hub' })}
                  onOpenInvoiceStudio={() => setInvoiceStudioOpen(true)}
                  onOpenTemplates={() => {
                    setSelectedTemplateSlug(null);
                    navigateTo('templates');
                  }}
                  onUploadFile={() => setDocEditorSeed({ mode: 'hub' })}
                  onOpenItem={handleOpenLibraryItem}
                  onDuplicateItem={handleDuplicateLibraryItem}
                  onRenameItem={handleRenameLibraryItem}
                  onToggleStar={(id) => setLibraryMeta((prev) => toggleStarInMeta(prev, id))}
                  onCreateFolder={(name) => {
                    setLibraryMeta((prev) => createFolderInMeta(prev, name, createId('fld')));
                    showToast(
                      locale === 'fr' ? `Dossier « ${name} » créé` : `Folder "${name}" created`
                    );
                  }}
                  onDeleteFolder={(folderId) => {
                    setLibraryMeta((prev) => deleteFolderInMeta(prev, folderId));
                    showToast(locale === 'fr' ? 'Dossier supprimé' : 'Folder deleted');
                  }}
                  onMoveDocsToFolder={(docIds, folderId) => {
                    setLibraryMeta((prev) => moveDocsToFolderInMeta(prev, docIds, folderId));
                    showToast(
                      locale === 'fr' ? 'Document(s) déplacé(s)' : 'Moved document(s)'
                    );
                  }}
                  onMoveDocsToTrash={handleMoveItemsToTrash}
                  onRestoreDocsFromTrash={handleRestoreItemsFromTrash}
                  onDeleteDocsPermanently={handleDeleteItemsPermanently}
                />
              )}
            </AppShell>
          )}

          {/* HUB VIEWS: Templates & Legacy Cover Letters Shelf */}
          {isHubView && (
            <WorkspaceHub
              activeTab={view}
              templatesInitialTab={templatesTab}
              locale={locale}
              planTier={planTier}
              proUnlocked={proUnlocked}
              profileDefaults={profileDefaults}
              documents={documents}
              letters={letters}
              extractedTemplates={extractedTemplates}
              currentUserId={currentUser.id}
              ownedTemplateIds={ownedTemplateIds}
              uploadCount={uploadCount}
              dailyUploadCount={dailyUploadCount}
              monthlyExtractCount={monthlyExtractCount}
              paidExportIds={paidExportIds}
              onNavigateTab={navigateTo}
              onOpenTemplatesTab={openTemplatesPage}
              onOpenDocument={switchDocument}
              onPreviewDocument={handlePreviewDocument}
              onPrintDocument={(doc) =>
                handleLibraryPaidExport({ kind: 'cv', doc }, 'pdf')
              }
              onCreateDocument={() => handleCreateBlank()}
              onDuplicateDocument={handleDuplicate}
              onDeleteDocument={handleDelete}
              onExportDocumentJson={(doc) =>
                handleLibraryPaidExport({ kind: 'cv', doc }, 'json')
              }
              importingDocument={importingDocument}
              importingLetter={importingLetter}
              onImportCVFile={handleImportCVFile}
              onImportLetterFile={handleImportLetterFile}
              onOpenTemplateExtractor={(mode = 'cv') => openTemplateExtractor(mode)}
              onOpenAIDraft={(kind) => setAiDraftModal(kind)}
              onCreateFromProfession={handleCreateFromProfession}
              onApplyProfessionStyle={handleApplyProfessionStyleAndFields}
              onStartWithLayout={(tpl, acc) => handleCreateBlank(tpl, acc)}
              onCreateLetterFromTemplate={(tplId) => handleCreateLetter(tplId)}
              onApplyExtractedTemplate={(templateId) => {
                const found = extractedTemplates.find((t) => t.id === templateId);
                if (found) {
                  applyExtractedTemplate(found);
                } else {
                  updateActiveDocument((prev) => ({ ...prev, templateId }));
                  navigateTo('editor');
                  showToast(locale === 'fr' ? 'Modèle extrait appliqué' : 'Applied extracted template');
                }
              }}
              onRequestUnlock={requestUnlock}
              onToggleProLock={handleToggleProLock}
              onOpenLetter={handleOpenLetter}
              onPreviewLetter={handlePreviewLetter}
              onPrintLetter={(letter) =>
                handleLibraryPaidExport({ kind: 'letter', letter }, 'pdf')
              }
              onPaidExport={handleLibraryPaidExport}
              onCreateLetter={() => handleCreateLetter()}
              onDuplicateLetter={handleDuplicateLetter}
              onDeleteLetter={handleDeleteLetter}
              trackedJobs={trackedJobs}
              onOpenDocEditor={() => setDocEditorSeed({ mode: 'hub' })}
              onOpenConverter={(tool = 'pdf-to-word') => setConverterTool(tool)}
              onOpenCareerSuite={(tab) => setCareerSuiteTab(tab)}
              onNotify={(msg) => showToast(msg)}
            />
          )}

          {/* CV EDITOR (+ Live Desktop Preview with Bottom 5-Tool Bar) */}
          {view === 'editor' && (
            <div className="grid grid-cols-1 xl:grid-cols-[minmax(540px,680px)_1fr] h-[calc(100vh-3.5rem)] min-h-[540px]">
              <AccordionCVEditor
                doc={activeDoc}
                locale={locale}
                expandedSection={expandedSection}
                importingDocument={importingDocument}
                onExpandSection={setExpandedSection}
                onChange={updateActiveDocument}
                onImportCVFile={handleImportCVFile}
                onOpenTemplateExtractor={() => openTemplateExtractor('cv')}
                onOpenLinkedinModal={() => setLinkedinModalOpen(true)}
                onOpenAIDraft={() => setAiDraftModal('cv')}
                onOpenAIReview={(tab) => setAiReviewModal({ kind: 'cv', tab })}
                onNotify={(msg, tone) => showToast(msg, tone === 'error' ? 'error' : 'neutral')}
              />

              <div className="hidden xl:block h-full min-h-0 border-l border-slate-200/90">
                <PreviewDesk
                  locale={locale}
                  templateId={activeDoc.templateId}
                  design={activeDoc.design}
                  wordCount={countDocumentWords(activeDoc)}
                  planTier={planTier}
                  proUnlocked={proUnlocked}
                  extractedTemplates={extractedTemplates}
                  currentUserId={currentUser.id}
                  ownedTemplateIds={ownedTemplateIds}
                  interactiveHint
                  canUndo={past.length > 0}
                  canRedo={future.length > 0}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                  onChangeTemplate={(nextTpl) => {
                    const cvTpl = nextTpl as CVTemplateId;
                    if (cvTpl.startsWith('extracted_')) {
                      const ext = extractedTemplates.find((t) => t.id === cvTpl);
                      if (
                        ext &&
                        isExtractedTemplateLocked(
                          ext,
                          planTier,
                          currentUser.id,
                          ownedTemplateIds
                        )
                      ) {
                        requestUnlock(ext.name);
                        return;
                      }
                    } else if (
                      isLayoutTemplateLocked(cvTpl as BuiltInTemplateId, planTier)
                    ) {
                      const name =
                        TEMPLATE_CATALOG.find((t) => t.id === cvTpl)?.name || cvTpl;
                      requestUnlock(name);
                      return;
                    }
                    updateActiveDocument((prev) => ({ ...prev, templateId: cvTpl }));
                  }}
                  onChangeDesign={(updater) =>
                    updateActiveDocument((prev) => ({
                      ...prev,
                      design: updater(prev.design),
                    }))
                  }
                  onOpenTemplateExtractor={() => openTemplateExtractor('cv')}
                  onOpenProfessionBrowser={() => openTemplatesPage('professions')}
                  onRequestUnlock={requestUnlock}
                  onDownloadPdf={() =>
                    runPaidExportAction(
                      activeDoc.id,
                      activeDoc.title || s.untitledCv,
                      'cv',
                      locale === 'fr' ? 'PDF / Impression' : 'PDF / Print',
                      true,
                      () => window.print()
                    )
                  }
                  onDownloadWord={() =>
                    runPaidExportAction(
                      activeDoc.id,
                      activeDoc.title || s.untitledCv,
                      'cv',
                      locale === 'fr' ? 'Document Word (.docx)' : 'Word Document (.docx)',
                      false,
                      async () => {
                        await exportDocumentAsWord(activeDoc, locale);
                        showToast(
                          locale === 'fr'
                            ? 'Document Word (.docx) téléchargé'
                            : 'Downloaded Word document (.docx)'
                        );
                      }
                    )
                  }
                  renderPaper={(blankMode) => (
                    <CVDocumentPreview
                      doc={activeDoc}
                      locale={locale}
                      extractedTemplates={extractedTemplates}
                      blankMode={blankMode}
                      interactive
                      activeSection={expandedSection}
                      onSelectSection={(sec) => setExpandedSection(sec)}
                      showPageBreakLine
                    />
                  )}
                />
              </div>
            </div>
          )}

          {/* CV FULL PREVIEW (Slide-Over Mobile & Desktop Full Preview) */}
          {view === 'preview' && (
            <div className="h-[calc(100vh-3.5rem)] min-h-[520px]">
              <PreviewDesk
                locale={locale}
                templateId={activeDoc.templateId}
                design={activeDoc.design}
                wordCount={countDocumentWords(activeDoc)}
                planTier={planTier}
                proUnlocked={proUnlocked}
                extractedTemplates={extractedTemplates}
                currentUserId={currentUser.id}
                ownedTemplateIds={ownedTemplateIds}
                interactiveHint
                canUndo={past.length > 0}
                canRedo={future.length > 0}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onChangeTemplate={(nextTpl) => {
                  const cvTpl = nextTpl as CVTemplateId;
                  if (cvTpl.startsWith('extracted_')) {
                    const ext = extractedTemplates.find((t) => t.id === cvTpl);
                    if (
                      ext &&
                      isExtractedTemplateLocked(
                        ext,
                        planTier,
                        currentUser.id,
                        ownedTemplateIds
                      )
                    ) {
                      requestUnlock(ext.name);
                      return;
                    }
                  } else if (
                    isLayoutTemplateLocked(cvTpl as BuiltInTemplateId, planTier)
                  ) {
                    const name =
                      TEMPLATE_CATALOG.find((t) => t.id === cvTpl)?.name || cvTpl;
                    requestUnlock(name);
                    return;
                  }
                  updateActiveDocument((prev) => ({ ...prev, templateId: cvTpl }));
                }}
                onChangeDesign={(updater) =>
                  updateActiveDocument((prev) => ({
                    ...prev,
                    design: updater(prev.design),
                  }))
                }
                onOpenTemplateExtractor={() => openTemplateExtractor('cv')}
                onOpenProfessionBrowser={() => openTemplatesPage('professions')}
                onRequestUnlock={requestUnlock}
                onDownloadPdf={() =>
                  runPaidExportAction(
                    activeDoc.id,
                    activeDoc.title || s.untitledCv,
                    'cv',
                    locale === 'fr' ? 'PDF / Impression' : 'PDF / Print',
                    true,
                    () => window.print()
                  )
                }
                onDownloadWord={() =>
                  runPaidExportAction(
                    activeDoc.id,
                    activeDoc.title || s.untitledCv,
                    'cv',
                    locale === 'fr' ? 'Document Word (.docx)' : 'Word Document (.docx)',
                    false,
                    async () => {
                      await exportDocumentAsWord(activeDoc, locale);
                      showToast(
                        locale === 'fr'
                          ? 'Document Word (.docx) téléchargé'
                          : 'Downloaded Word document (.docx)'
                      );
                    }
                  )
                }
                renderPaper={(blankMode) => (
                  <CVDocumentPreview
                    doc={activeDoc}
                    locale={locale}
                    extractedTemplates={extractedTemplates}
                    blankMode={blankMode}
                    interactive
                    activeSection={expandedSection}
                    onSelectSection={(sec) => {
                      setExpandedSection(sec);
                      navigateTo('editor');
                    }}
                    showPageBreakLine
                  />
                )}
              />
            </div>
          )}

          {/* COVER LETTER EDITOR (+ Live Desktop Preview) */}
          {view === 'letter-editor' && (
            <div className="grid grid-cols-1 xl:grid-cols-[minmax(540px,680px)_1fr] h-[calc(100vh-3.5rem)] min-h-[540px]">
              <CoverLetterEditor
                letter={activeLetter}
                locale={locale}
                planTier={planTier}
                proUnlocked={proUnlocked}
                currentUserId={currentUser.id}
                ownedTemplateIds={ownedTemplateIds}
                importingLetter={importingLetter}
                extractedTemplates={extractedTemplates}
                onImportLetterFile={handleImportLetterFile}
                onOpenTemplateExtractor={() => openTemplateExtractor('letter')}
                onRequestUnlock={requestUnlock}
                onOpenAIDraft={() => setAiDraftModal('letter')}
                onOpenAIReview={(tab) => setAiReviewModal({ kind: 'letter', tab })}
                onNotify={(msg, tone) => showToast(msg, tone === 'error' ? 'error' : 'neutral')}
                onChange={updateActiveLetter}
              />

              <div className="hidden xl:block h-full min-h-0 border-l border-slate-200/90">
                <PreviewDesk
                  locale={locale}
                  templateMode="letter"
                  templateId={
                    isExtractedCoverLetterId(activeLetter.templateId)
                      ? activeLetter.templateId
                      : resolveCoverLetterTemplateId(activeLetter.templateId)
                  }
                  design={activeLetter.design}
                  wordCount={countLetterWords(activeLetter)}
                  planTier={planTier}
                  proUnlocked={proUnlocked}
                  currentUserId={currentUser.id}
                  ownedTemplateIds={ownedTemplateIds}
                  extractedTemplates={extractedTemplates.filter((t) => t.kind === 'letter')}
                  allowExtractedTemplates
                  onOpenTemplateExtractor={() => openTemplateExtractor('letter')}
                  onRequestUnlock={requestUnlock}
                  onChangeTemplate={(nextTpl) => {
                    if (isExtractedCoverLetterId(nextTpl)) {
                      const ext = extractedTemplates.find((t) => t.id === nextTpl);
                      if (
                        ext &&
                        isExtractedTemplateLocked(
                          ext,
                          planTier,
                          currentUser.id,
                          ownedTemplateIds
                        )
                      ) {
                        requestUnlock(ext.name);
                        return;
                      }
                      updateActiveLetter((prev) => ({
                        ...prev,
                        templateId: nextTpl as `extracted_${string}`,
                      }));
                      return;
                    }
                    const letterTpl = resolveCoverLetterTemplateId(nextTpl);
                    const meta = getCoverLetterTemplateMeta(letterTpl);
                    if (isCoverLetterTemplateLocked(letterTpl, planTier)) {
                      requestUnlock(locale === 'fr' ? meta.nameFr : meta.name);
                      return;
                    }
                    updateActiveLetter((prev) => ({
                      ...prev,
                      templateId: letterTpl,
                      design: {
                        ...prev.design,
                        fontFamily: meta.defaultFont,
                      },
                    }));
                  }}
                  onChangeDesign={(updater) =>
                    updateActiveLetter((prev) => ({
                      ...prev,
                      design: updater(prev.design),
                    }))
                  }
                  onDownloadPdf={() =>
                    runPaidExportAction(
                      activeLetter.id,
                      activeLetter.title || s.untitledLetter,
                      'letter',
                      locale === 'fr' ? 'PDF / Impression' : 'PDF / Print',
                      true,
                      () => window.print()
                    )
                  }
                  onDownloadWord={() =>
                    runPaidExportAction(
                      activeLetter.id,
                      activeLetter.title || s.untitledLetter,
                      'letter',
                      locale === 'fr' ? 'Document Word (.docx)' : 'Word Document (.docx)',
                      false,
                      async () => {
                        await exportLetterAsWord(activeLetter, locale);
                        showToast(
                          locale === 'fr'
                            ? 'Document Word (.docx) téléchargé'
                            : 'Downloaded Word document (.docx)'
                        );
                      }
                    )
                  }
                  renderPaper={(blankMode) => (
                    <CoverLetterPreview
                      letter={activeLetter}
                      locale={locale}
                      extractedTemplates={extractedTemplates}
                      blankMode={blankMode}
                    />
                  )}
                />
              </div>
            </div>
          )}

          {/* COVER LETTER FULL PREVIEW */}
          {view === 'letter-preview' && (
            <div className="h-[calc(100vh-3.5rem)] min-h-[520px]">
              <PreviewDesk
                locale={locale}
                templateMode="letter"
                templateId={
                  isExtractedCoverLetterId(activeLetter.templateId)
                    ? activeLetter.templateId
                    : resolveCoverLetterTemplateId(activeLetter.templateId)
                }
                design={activeLetter.design}
                wordCount={countLetterWords(activeLetter)}
                planTier={planTier}
                proUnlocked={proUnlocked}
                currentUserId={currentUser.id}
                ownedTemplateIds={ownedTemplateIds}
                extractedTemplates={extractedTemplates.filter((t) => t.kind === 'letter')}
                allowExtractedTemplates
                onOpenTemplateExtractor={() => openTemplateExtractor('letter')}
                onRequestUnlock={requestUnlock}
                onChangeTemplate={(nextTpl) => {
                  if (isExtractedCoverLetterId(nextTpl)) {
                    const ext = extractedTemplates.find((t) => t.id === nextTpl);
                    if (
                      ext &&
                      isExtractedTemplateLocked(
                        ext,
                        planTier,
                        currentUser.id,
                        ownedTemplateIds
                      )
                    ) {
                      requestUnlock(ext.name);
                      return;
                    }
                    updateActiveLetter((prev) => ({
                      ...prev,
                      templateId: nextTpl as `extracted_${string}`,
                    }));
                    return;
                  }
                  const letterTpl = resolveCoverLetterTemplateId(nextTpl);
                  const meta = getCoverLetterTemplateMeta(letterTpl);
                  if (isCoverLetterTemplateLocked(letterTpl, planTier)) {
                    requestUnlock(locale === 'fr' ? meta.nameFr : meta.name);
                    return;
                  }
                  updateActiveLetter((prev) => ({
                    ...prev,
                    templateId: letterTpl,
                    design: {
                      ...prev.design,
                      fontFamily: meta.defaultFont,
                    },
                  }));
                }}
                onChangeDesign={(updater) =>
                  updateActiveLetter((prev) => ({
                    ...prev,
                    design: updater(prev.design),
                  }))
                }
                onDownloadPdf={() =>
                  runPaidExportAction(
                    activeLetter.id,
                    activeLetter.title || s.untitledLetter,
                    'letter',
                    locale === 'fr' ? 'PDF / Impression' : 'PDF / Print',
                    true,
                    () => window.print()
                  )
                }
                onDownloadWord={() =>
                  runPaidExportAction(
                    activeLetter.id,
                    activeLetter.title || s.untitledLetter,
                    'letter',
                    locale === 'fr' ? 'Document Word (.docx)' : 'Word Document (.docx)',
                    false,
                    async () => {
                      await exportLetterAsWord(activeLetter, locale);
                      showToast(
                        locale === 'fr'
                          ? 'Document Word (.docx) téléchargé'
                          : 'Downloaded Word document (.docx)'
                      );
                    }
                  )
                }
                renderPaper={(blankMode) => (
                  <CoverLetterPreview
                    letter={activeLetter}
                    locale={locale}
                    extractedTemplates={extractedTemplates}
                    blankMode={blankMode}
                  />
                )}
              />
            </div>
          )}

          {/* Floating Bottom-Right Cobalt Blue Preview Button on Editors */}
          {(view === 'editor' || view === 'letter-editor') && (
            <button
              type="button"
              onClick={() =>
                navigateTo(view === 'letter-editor' ? 'letter-preview' : 'preview')
              }
              className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-lg transition-colors whitespace-nowrap"
            >
              <FileSearch className="w-4 h-4" />
              <span>{s.preview}</span>
            </button>
          )}
        </main>

        {/* Left Slide-Over Sidebar Drawer */}
        <AppSidebarDrawer
          open={sidebarOpen}
          currentView={view}
          locale={locale}
          documentCount={documents.length}
          letterCount={letters.length}
          profileDefaults={profileDefaults}
          onClose={() => setSidebarOpen(false)}
          onNavigate={navigateTo}
          onCreateCv={() => handleCreateBlank()}
          onCreateLetter={handleCreateLetter}
          onOpenTemplateExtractor={() =>
            openTemplateExtractor(isLetterView || view === 'letters' ? 'letter' : 'cv')
          }
          onOpenResignationBuilder={() => setResignationModalOpen(true)}
          onOpenResumeChecker={() => setAiReviewModal({ kind: 'cv', tab: 'review' })}
          onOpenHeadshotPro={() => setHeadshotModalOpen(true)}
          onOpenSkillsGenerator={() => setFreeToolTab('skills')}
          onOpenSummaryGenerator={() => setFreeToolTab('summary')}
          onOpenConverter={(tool = 'pdf-to-word') => setConverterTool(tool)}
          onOpenDocEditor={() => setDocEditorSeed({ mode: 'hub' })}
          onOpenSmartLetters={() => setSmartLetterStudioOpen(true)}
          onOpenInvoiceStudio={() => setInvoiceStudioOpen(true)}
          onOpenCareerSuite={(tab) => setCareerSuiteTab(tab)}
          trackedJobCount={trackedJobs.length}
          onOpenProfile={() => navigateTo('profile')}
          onOpenPlans={() => setUnlockModal({ open: true, reason: 'plans' })}
          onOpenHelp={() => setHelpModalOpen(true)}
          onToggleLocale={handleToggleLocale}
          residenceCountryLabel={(() => {
            const c = findCountryByCode(residenceCountryCode);
            return c ? getCountryLabel(c, locale) : undefined;
          })()}
          onOpenCountryModal={() => setCountryModalOpen(true)}
          authUser={authUser}
          onOpenAuth={openAuth}
          onLogout={handleLogout}
          onOpenLegal={(tab) => setLegalTab(tab)}
          onOpenCookieSettings={() => setCookieSettingsOpen(true)}
        />

        {/* Unlock Locked Features / Plans & Pricing Modal */}
        {unlockModal.open && (
          <UnlockTemplatesModal
            locale={locale}
            planTier={planTier}
            proUnlocked={proUnlocked}
            requestedName={unlockModal.templateName}
            reason={unlockModal.reason}
            onUnlockAll={handleUnlockAllTemplates}
            onClose={() => setUnlockModal({ open: false })}
          />
        )}

        {/* 600 FCFA Per-Document Export / Print Payment Modal */}
        {exportPaymentModal?.open && (
          <ExportPaymentModal
            locale={locale}
            documentTitle={exportPaymentModal.documentTitle}
            documentKind={exportPaymentModal.documentKind}
            actionLabel={exportPaymentModal.actionLabel}
            isPrint={exportPaymentModal.isPrint}
            onPayAndProceed={handleConfirmExportPayment}
            onActivate24hPass={handleActivate24hPass}
            onUpgradePro={() => {
              setExportPaymentModal(null);
              requestUnlock(exportPaymentModal.documentTitle, 'export');
            }}
            onClose={() => setExportPaymentModal(null)}
          />
        )}

        {/* Template Extractor Modal */}
        {templateModalOpen && (
          <TemplateExtractorModal
            mode={templateModalMode}
            doc={activeDoc}
            letter={activeLetter}
            locale={locale}
            currentUserId={currentUser.id}
            currentUserName={currentUser.displayName}
            savedTemplates={extractedTemplates}
            ownedTemplateIds={ownedTemplateIds}
            planTier={planTier}
            proUnlocked={proUnlocked}
            onRequestUnlock={requestUnlock}
            onClose={() => setTemplateModalOpen(false)}
            onSaveAndApply={handleSaveAndApplyTemplate}
            onApplyExisting={(tpl) => {
              applyExtractedTemplate(tpl);
              setTemplateModalOpen(false);
            }}
            onDeleteTemplate={handleDeleteExtractedTemplate}
            onUploadDocumentToEdit={(file, targetMode) => {
              if (targetMode === 'letter') {
                handleImportLetterFile(file);
              } else {
                handleImportCVFile(file);
              }
            }}
          />
        )}

        {/* LinkedIn Import Modal */}
        {linkedinModalOpen && (
          <LinkedinImportModal
            locale={locale}
            onClose={() => setLinkedinModalOpen(false)}
            onImport={handleLinkedinImport}
          />
        )}

        {/* Quick Help Guide Modal */}
        {helpModalOpen && (
          <HelpGuideModal locale={locale} onClose={() => setHelpModalOpen(false)} />
        )}

        {/* Country of Residence Selector Modal */}
        {countryModalOpen && (
          <CountryResidenceModal
            locale={locale}
            initialCountryCode={residenceCountryCode}
            allowClose={Boolean(residenceCountryCode)}
            onClose={() => setCountryModalOpen(false)}
            onConfirm={(country: CountryOption) => {
              saveResidenceCountry(country.code);
              setResidenceCountryCode(country.code);
              setCountryModalOpen(false);
              const nextLocale =
                !isLocaleManuallySet() && country.defaultLocale
                  ? country.defaultLocale
                  : locale;
              if (nextLocale !== locale) {
                setLocale(nextLocale);
              }
              setDocuments((prev) =>
                prev.map((d) =>
                  d.id === activeDoc.id &&
                  !d.personal.firstName.trim() &&
                  d.experience.length === 0
                    ? {
                        ...d,
                        design: {
                          ...d.design,
                          paperSize: country.defaultPaperSize || d.design.paperSize,
                          photoShape: country.photoRecommended ? 'circle' : 'hidden',
                        },
                      }
                    : d
                )
              );
              const label = getCountryLabel(country, nextLocale);
              showToast(
                nextLocale === 'fr'
                  ? `Pays de résidence : ${label}`
                  : `Country of residence: ${label}`
              );
            }}
          />
        )}

        {/* Guided AI Draft Modal (CV or Cover Letter from a short note) */}
        {aiDraftModal && (
          <AIDraftModal
            initialKind={aiDraftModal}
            locale={locale}
            activeCv={activeDoc}
            onClose={() => setAiDraftModal(null)}
            onApplyDraft={(kind, data, titleHint) => {
              if (kind === 'letter') {
                applyParsedServerLetter(data, `${titleHint}.txt`);
                navigateTo('letter-editor');
              } else {
                applyParsedServerDocument(data, `${titleHint}.txt`);
                navigateTo('editor');
              }
            }}
          />
        )}

        {/* AI Check, Explain & Tailor to Job Modal */}
        {aiReviewModal && (
          <AIReviewModal
            initialTab={aiReviewModal.tab}
            kind={aiReviewModal.kind}
            locale={locale}
            cvDoc={activeDoc}
            letterDoc={activeLetter}
            onClose={() => setAiReviewModal(null)}
            onApplyCvSummary={(summary) => {
              updateActiveDocument((prev) => ({
                ...prev,
                summary,
                activeSections: prev.activeSections.includes('summary')
                  ? prev.activeSections
                  : ['summary', ...prev.activeSections],
              }));
              showToast(
                locale === 'fr'
                  ? 'Profil mis à jour dans votre CV'
                  : 'Updated your CV summary'
              );
            }}
            onAddMissingSkill={(skillName) => {
              updateActiveDocument((prev) => {
                const exists = prev.skills.some(
                  (sk) => sk.name.trim().toLowerCase() === skillName.trim().toLowerCase()
                );
                if (exists) return prev;
                return {
                  ...prev,
                  activeSections: prev.activeSections.includes('skills')
                    ? prev.activeSections
                    : [...prev.activeSections, 'skills'],
                  skills: [
                    ...prev.skills,
                    { id: createId('sk'), name: skillName, category: '', level: 'Intermediate' },
                  ],
                };
              });
              showToast(
                locale === 'fr'
                  ? `Compétence « ${skillName} » ajoutée`
                  : `Added skill "${skillName}"`
              );
            }}
            onApplyLetterOpening={(opening) => {
              updateActiveLetter((prev) => {
                const existing = prev.body.trim();
                if (!existing) return { ...prev, body: opening };
                const parts = existing.split(/\n\s*\n/);
                parts[0] = opening;
                return { ...prev, body: parts.join('\n\n') };
              });
              showToast(
                locale === 'fr'
                  ? 'Introduction mise à jour dans la lettre'
                  : 'Updated cover letter opening'
              );
            }}
            onCreateTailoredLetter={(data, titleHint) => {
              applyParsedServerLetter(data, `${titleHint}.txt`);
              navigateTo('letter-editor');
            }}
            onJumpToSection={(section) => {
              setExpandedSection(section);
              navigateTo('editor');
            }}
          />
        )}

        {/* Resignation Letter Builder Modal */}
        {resignationModalOpen && (
          <ResignationLetterModal
            locale={locale}
            activeCv={activeDoc}
            profileDefaults={profileDefaults}
            onClose={() => setResignationModalOpen(false)}
            onSaveToLetters={(draft) => {
              const nextLetter = createBlankCoverLetter(locale, activeDoc);
              const saved: CoverLetterDocument = {
                ...nextLetter,
                title: draft.title,
                personal: {
                  ...nextLetter.personal,
                  firstName: draft.senderFirstName || nextLetter.personal.firstName,
                  lastName: draft.senderLastName || nextLetter.personal.lastName,
                  role: draft.senderRole || nextLetter.personal.role,
                  email: draft.senderEmail || nextLetter.personal.email,
                  phone: draft.senderPhone || nextLetter.personal.phone,
                  city: draft.senderCity || nextLetter.personal.city,
                },
                recipient: {
                  ...nextLetter.recipient,
                  company: draft.company,
                  contactName: draft.managerName,
                },
                subject: draft.subject,
                greeting: draft.greeting,
                body: draft.body,
                closing: draft.closing,
                signatureName: draft.signatureName || nextLetter.signatureName,
                updatedAt: new Date().toISOString(),
              };
              setLetters((prev) => [saved, ...prev]);
              setActiveLetterId(saved.id);
              navigateTo('letter-editor');
              showToast(
                locale === 'fr'
                  ? 'Lettre de démission enregistrée dans vos lettres'
                  : 'Resignation letter saved to your letters'
              );
            }}
          />
        )}

        {/* Lazy-Loaded Heavy Studios (code-split for faster mobile loads) */}
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-[#071738]/55 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="rounded-2xl bg-white border border-blue-100 shadow-2xl px-6 py-4 flex items-center gap-3 text-sm font-bold text-[#071738]">
                <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                <span>{locale === 'fr' ? 'Ouverture du studio...' : 'Opening studio...'}</span>
              </div>
            </div>
          }
        >
        {/* Headshot Pro Studio Modal */}
        {headshotModalOpen && (
          <HeadshotProModal
            locale={locale}
            initialPhotoUrl={activeDoc.personal.photoUrl || profileDefaults.photoUrl}
            onClose={() => setHeadshotModalOpen(false)}
            onApplyToCv={(dataUrl, shape) => {
              updateActiveDocument((prev) => ({
                ...prev,
                personal: {
                  ...prev.personal,
                  photoUrl: dataUrl,
                },
                design: {
                  ...prev.design,
                  photoShape: shape,
                },
              }));
              setProfileDefaults((prev) => ({
                ...prev,
                photoUrl: dataUrl,
              }));
              showToast(
                locale === 'fr'
                  ? 'Photo Headshot Pro appliquée à votre CV et profil'
                  : 'Headshot Pro photo applied to your CV & profile'
              );
            }}
          />
        )}

        {/* Free Tools Modal (CV Skills Generator & CV Summary Generator) */}
        {freeToolTab && (
          <FreeCVToolsModal
            initialTab={freeToolTab}
            locale={locale}
            initialRole={activeDoc.personal.role || profileDefaults.role || ''}
            onClose={() => setFreeToolTab(null)}
            onAddSkillsToCv={(skillNames) => {
              updateActiveDocument((prev) => {
                const existing = new Set(
                  prev.skills.map((sk) => sk.name.trim().toLowerCase())
                );
                const toAdd = skillNames
                  .map((n) => n.trim())
                  .filter((n) => n && !existing.has(n.toLowerCase()))
                  .map((name) => ({
                    id: createId('sk'),
                    name,
                    category: '',
                    level: 'Intermediate' as const,
                  }));
                return {
                  ...prev,
                  activeSections: prev.activeSections.includes('skills')
                    ? prev.activeSections
                    : [...prev.activeSections, 'skills'],
                  skills: [...prev.skills, ...toAdd],
                };
              });
              navigateTo('editor');
              setExpandedSection('skills');
              showToast(
                locale === 'fr'
                  ? `${skillNames.length} compétence(s) ajoutée(s) à votre CV`
                  : `Added ${skillNames.length} skill(s) to your CV`
              );
            }}
            onApplySummaryToCv={(summary) => {
              updateActiveDocument((prev) => ({
                ...prev,
                summary,
                activeSections: prev.activeSections.includes('summary')
                  ? prev.activeSections
                  : ['summary', ...prev.activeSections],
              }));
              navigateTo('editor');
              setExpandedSection('summary');
              showToast(
                locale === 'fr'
                  ? 'Résumé professionnel appliqué à votre CV'
                  : 'Applied summary to your CV'
              );
            }}
          />
        )}

        {/* PDF, Word & Image Converter Modal */}
        {converterTool && (
          <DocumentConverterModal
            initialTool={converterTool}
            locale={locale}
            onClose={() => setConverterTool(null)}
            onNotify={(msg, tone) => showToast(msg, tone === 'error' ? 'error' : 'neutral')}
            onOpenInEditor={(seed) => {
              setConverterTool(null);
              setDocEditorSeed(seed);
            }}
          />
        )}

        {/* Interactive Word, PDF, Image & OCR AI Editor Modal */}
        {docEditorSeed && (
          <DocumentEditorModal
            locale={locale}
            theme={theme}
            seed={docEditorSeed}
            onRequestPaidExport={(docId, title, actionLabel, isPrint, execute) =>
              runPaidExportAction(docId, title, 'document', actionLabel, isPrint, execute)
            }
            onClose={() => setDocEditorSeed(null)}
            onNotify={(msg, tone) => showToast(msg, tone === 'error' ? 'error' : 'neutral')}
            onToggleLocale={handleToggleLocale}
            onToggleTheme={handleToggleTheme}
            onNavigateDashboard={() => {
              setDocEditorSeed(null);
              navigateTo('library');
            }}
            onNavigateDocuments={() => {
              setDocEditorSeed(null);
              setDocsFilterView('all');
              navigateTo('documents');
            }}
            onNavigateTemplates={() => {
              setDocEditorSeed(null);
              openTemplatesPage('professions');
            }}
            onNavigateSettings={() => {
              setDocEditorSeed(null);
              navigateTo('profile');
            }}
            onOpenCvBuilder={() => {
              setDocEditorSeed(null);
              handleCreateBlank();
            }}
            onOpenLetterStudio={() => {
              setDocEditorSeed(null);
              setSmartLetterStudioOpen(true);
            }}
            onOpenBusinessDocs={() => {
              setDocEditorSeed(null);
              setInvoiceStudioOpen(true);
            }}
            onOpenPhotoStudio={() => {
              setDocEditorSeed(null);
              setHeadshotModalOpen(true);
            }}
            onOpenConverter={() => {
              setDocEditorSeed(null);
              setConverterTool('pdf-to-word');
            }}
            onOpenHelp={() => {
              setDocEditorSeed(null);
              setHelpModalOpen(true);
            }}
          />
        )}

        {/* Studio 03: Smart Letter Creator (Courriers, Visa, HR, Housing & Admin) */}
        {smartLetterStudioOpen && (
          <SmartLetterStudioModal
            locale={locale}
            profileDefaults={profileDefaults}
            onToggleLocale={handleToggleLocale}
            onRequestPaidExport={(docId, title, actionLabel, isPrint, execute) =>
              runPaidExportAction(docId, title, 'letter', actionLabel, isPrint, execute)
            }
            onClose={() => setSmartLetterStudioOpen(false)}
            onNotify={(msg, tone) => showToast(msg, tone === 'error' ? 'error' : 'neutral')}
          />
        )}

        {/* Studio 04: Invoice, Quote & Receipt Maker (Facture, Devis & Reçu) */}
        {invoiceStudioOpen && (
          <InvoiceStudioModal
            locale={locale}
            profileDefaults={profileDefaults}
            onRequestPaidExport={(docId, title, actionLabel, isPrint, execute) =>
              runPaidExportAction(docId, title, 'document', actionLabel, isPrint, execute)
            }
            onClose={() => setInvoiceStudioOpen(false)}
            onNotify={(msg, tone) => showToast(msg, tone === 'error' ? 'error' : 'neutral')}
          />
        )}

        {/* Career Suite Modal (Career Test, Job Search, Remote Jobs, Job Tracker, Interview Prep) */}
        {careerSuiteTab && (
          <CareerSuiteModal
            initialTab={careerSuiteTab}
            locale={locale}
            defaultRole={activeDoc.personal.role || profileDefaults.role || ''}
            cvContextSummary={[
              activeDoc.personal.role ? `Role: ${activeDoc.personal.role}` : '',
              activeDoc.summary ? `Summary: ${activeDoc.summary}` : '',
              activeDoc.skills.length > 0
                ? `Skills: ${activeDoc.skills
                    .slice(0, 12)
                    .map((sk) => sk.name)
                    .filter(Boolean)
                    .join(', ')}`
                : '',
            ]
              .filter(Boolean)
              .join('\n')}
            trackedJobs={trackedJobs}
            onSaveTrackedJob={(job) => {
              setTrackedJobs((prev) => [job, ...prev]);
            }}
            onUpdateTrackedJob={(id, patch) => {
              setTrackedJobs((prev) =>
                prev.map((item) =>
                  item.id === id
                    ? { ...item, ...patch, updatedAt: new Date().toISOString() }
                    : item
                )
              );
            }}
            onDeleteTrackedJob={(id) => {
              setTrackedJobs((prev) => prev.filter((item) => item.id !== id));
            }}
            onStartCvForRole={(roleTitle) => {
              setCareerSuiteTab(null);
              const fresh = createBlankDocument(locale, roleTitle || s.untitledCv);
              const hasDefaults = Boolean(
                profileDefaults.firstName || profileDefaults.lastName || profileDefaults.email
              );
              const populated: CVDocument = {
                ...fresh,
                title: roleTitle ? `${roleTitle} CV` : fresh.title,
                personal: {
                  ...fresh.personal,
                  ...(hasDefaults
                    ? {
                        firstName: profileDefaults.firstName,
                        lastName: profileDefaults.lastName,
                        email: profileDefaults.email,
                        phone: profileDefaults.phone,
                        address: profileDefaults.address,
                        postalCode: profileDefaults.postalCode,
                        city: profileDefaults.city,
                        photoUrl: profileDefaults.photoUrl,
                      }
                    : {}),
                  role: roleTitle || profileDefaults.role || '',
                },
              };
              setDocuments((prev) => [populated, ...prev]);
              setActiveDocId(populated.id);
              setPast([]);
              setFuture([]);
              setExpandedSection('personal');
              navigateTo('editor');
              showToast(
                locale === 'fr'
                  ? `Nouveau CV préparé pour « ${roleTitle} »`
                  : `Created new CV draft for "${roleTitle}"`
              );
            }}
            onClose={() => setCareerSuiteTab(null)}
            onNotify={(msg, tone) => showToast(msg, tone === 'error' ? 'error' : 'neutral')}
          />
        )}
        </Suspense>

        {/* Floating Beginner Document Helper Drawer (Landing page only — AppShell & public subpages have built-in Help) */}
        {!activePublicPage && (
          <AIAssistantDrawer
            locale={locale}
            view={view}
            cvDoc={activeDoc}
            letterDoc={activeLetter}
            onOpenDraftModal={(kind) => setAiDraftModal(kind)}
            onOpenReviewModal={(tab) =>
              setAiReviewModal({
                kind: view === 'letter-editor' || view === 'letter-preview' ? 'letter' : 'cv',
                tab,
              })
            }
          />
        )}

        {/* About Us, Terms & Conditions, Privacy Policy & Cookie Policy Modal */}
        {legalTab && (
          <LegalInfoModal
            initialTab={legalTab}
            locale={locale}
            onClose={() => setLegalTab(null)}
            onOpenCookieSettings={() => setCookieSettingsOpen(true)}
          />
        )}

        {/* Privacy & Cookie Consent Card + Preferences Customiser */}
        <CookieConsentBanner
          locale={locale}
          forceOpen={cookieSettingsOpen}
          onCloseForceOpen={() => setCookieSettingsOpen(false)}
          onOpenLegalTab={(tab) => setLegalTab(tab)}
        />

        {/* Active Upload Progress Banner (always visible even when notifications are muted) */}
        {(importingDocument || importingLetter) && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 inline-flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#0F244D] text-white text-xs font-medium shadow-xl border border-blue-800 whitespace-nowrap"
          >
            <Loader2 className="w-3.5 h-3.5 text-blue-300 animate-spin shrink-0" />
            <span>
              {importingLetter
                ? locale === 'fr'
                  ? 'Lecture de votre lettre de motivation...'
                  : 'Reading your cover letter...'
                : locale === 'fr'
                ? 'Lecture de votre CV en cours...'
                : 'Reading your CV document...'}
            </span>
          </div>
        )}

        {/* Toast Notification */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed bottom-16 left-4 z-50 px-4 py-2.5 rounded-md text-xs font-medium shadow-lg border max-w-md ${
              toast.tone === 'error'
                ? 'bg-rose-950 text-white border-rose-900'
                : 'bg-[#0B2351] text-white border-blue-900'
            }`}
          >
            {toast.message}
          </div>
        )}
      </div>

      {/* Dedicated Vector Print Sheet */}
      {(Boolean(printTarget) ||
        view === 'editor' ||
        view === 'preview' ||
        view === 'letter-editor' ||
        view === 'letter-preview') && (
        <div className="hidden print-only-sheet" aria-hidden="true">
          {printTarget ? (
            printTarget.type === 'letter' ? (
              <CoverLetterPreview
                letter={printTarget.letter}
                locale={locale}
                extractedTemplates={extractedTemplates}
              />
            ) : (
              <CVDocumentPreview
                doc={printTarget.doc}
                locale={locale}
                extractedTemplates={extractedTemplates}
              />
            )
          ) : isLetterView ? (
            <CoverLetterPreview
              letter={activeLetter}
              locale={locale}
              extractedTemplates={extractedTemplates}
            />
          ) : (
            <CVDocumentPreview
              doc={activeDoc}
              locale={locale}
              extractedTemplates={extractedTemplates}
            />
          )}
        </div>
      )}
    </>
  );
}
