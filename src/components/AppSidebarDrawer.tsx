import React from 'react';
import {
  ArrowUpRight,
  Briefcase,
  CreditCard,
  FileEdit,
  FileText,
  FileX2,
  Fingerprint,
  FolderOpen,
  Globe,
  HelpCircle,
  Home,
  Layers,
  LayoutGrid,
  LayoutList,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  Plus,
  Receipt,
  ScanSearch,
  Shrink,
  Sparkles,
  UserCircle2,
  UserSquare2,
  Video,
  X,
} from 'lucide-react';
import { STRINGS } from '../data/i18n';
import { ALL_PROFESSION_TEMPLATES } from '../data/professionTemplates';
import { ProfileDefaults, StudioView, UILocale } from '../types/cv';
import { CareerSuiteTabId } from './CareerSuiteModal';
import { LegalTabId } from './LegalInfoModal';

interface AppSidebarDrawerProps {
  open: boolean;
  currentView: StudioView;
  locale: UILocale;
  documentCount: number;
  letterCount: number;
  profileDefaults: ProfileDefaults;
  onClose: () => void;
  onNavigate: (view: StudioView) => void;
  onCreateCv: () => void;
  onCreateLetter: () => void;
  onOpenTemplateExtractor: () => void;
  onOpenResignationBuilder?: () => void;
  onOpenResumeChecker?: () => void;
  onOpenHeadshotPro?: () => void;
  onOpenSkillsGenerator?: () => void;
  onOpenSummaryGenerator?: () => void;
  onOpenConverter?: (
    tool?:
      | 'pdf-to-word'
      | 'pdf-to-image'
      | 'image-to-word'
      | 'image-to-pdf'
      | 'word-to-pdf'
      | 'merge-split'
      | 'compress'
  ) => void;
  onOpenDocEditor?: () => void;
  onOpenSmartLetters?: () => void;
  onOpenInvoiceStudio?: () => void;
  onOpenCareerSuite?: (tab: CareerSuiteTabId) => void;
  trackedJobCount?: number;
  onOpenProfile: () => void;
  onOpenPlans?: () => void;
  onOpenHelp: () => void;
  onToggleLocale: () => void;
  residenceCountryLabel?: string;
  onOpenCountryModal?: () => void;
  authUser?: { id: string; displayName: string; email: string } | null;
  onOpenAuth?: (mode: 'login' | 'signup') => void;
  onLogout?: () => void;
  onOpenLegal?: (tab: LegalTabId) => void;
  onOpenCookieSettings?: () => void;
}

export const AppSidebarDrawer: React.FC<AppSidebarDrawerProps> = ({
  open,
  currentView,
  locale,
  documentCount,
  letterCount,
  profileDefaults,
  onClose,
  onNavigate,
  onCreateCv,
  onCreateLetter,
  onOpenTemplateExtractor,
  onOpenResignationBuilder,
  onOpenResumeChecker,
  onOpenHeadshotPro,
  onOpenSkillsGenerator,
  onOpenSummaryGenerator,
  onOpenConverter,
  onOpenDocEditor,
  onOpenSmartLetters,
  onOpenInvoiceStudio,
  onOpenCareerSuite,
  trackedJobCount = 0,
  onOpenProfile,
  onOpenPlans,
  onOpenHelp,
  onToggleLocale,
  residenceCountryLabel,
  onOpenCountryModal,
  authUser,
  onOpenAuth,
  onLogout,
  onOpenLegal,
  onOpenCookieSettings,
}) => {
  if (!open) return null;

  const isFr = locale === 'fr';
  const s = STRINGS[locale];
  const fullName = [profileDefaults.firstName, profileDefaults.lastName]
    .filter(Boolean)
    .join(' ');

  const go = (fn: () => void) => {
    onClose();
    fn();
  };

  const navItems: {
    id: StudioView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    {
      id: 'documents',
      label: isFr ? 'Mes CV' : 'My CVs',
      icon: FileText,
      count: documentCount,
    },
    {
      id: 'letters',
      label: s.coverLetters,
      icon: Mail,
      count: letterCount,
    },
    {
      id: 'landing',
      label: isFr ? 'Accueil' : 'Home',
      icon: Home,
    },
    {
      id: 'library',
      label: s.myLibrary,
      icon: FolderOpen,
      count: documentCount + letterCount,
    },
    {
      id: 'templates',
      label: isFr ? 'Modèles' : 'Templates',
      icon: LayoutGrid,
      count: ALL_PROFESSION_TEMPLATES.length,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFr ? 'Menu latéral' : 'Sidebar navigation'}
      className="fixed inset-0 z-50 flex"
    >
      {/* Left Sidebar Panel (Crisp Blue & White) */}
      <aside className="relative z-10 w-72 max-w-[84vw] h-full bg-white text-slate-900 border-r border-blue-100 shadow-2xl flex flex-col">
        {/* Sidebar Header */}
        <div className="h-14 px-4 border-b border-blue-100 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => go(() => onNavigate('landing'))}
            className="inline-flex items-center gap-2 font-serif text-lg font-semibold tracking-tight text-[#0F244D] whitespace-nowrap"
          >
            <span className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-white" />
            </span>
            <span>SWEETO DOCs</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Fermer le menu' : 'Close sidebar'}
            className="w-9 h-9 rounded-md border border-blue-100 text-slate-600 hover:text-blue-700 hover:border-blue-300 hover:bg-blue-50 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Navigation & Quick Actions */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {/* Primary Create Button */}
          <button
            type="button"
            onClick={() => go(onCreateCv)}
            className="w-full py-2.5 px-3.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm shadow-blue-600/20 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{isFr ? 'Créer mon CV' : 'Create new CV'}</span>
          </button>

          {/* Main Navigation */}
          <nav aria-label={isFr ? 'Pages principales' : 'Main pages'} className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = currentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(() => onNavigate(item.id))}
                  className={`w-full px-3 py-2.5 rounded-md text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                    active
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-700 hover:bg-blue-50/60 hover:text-blue-700'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-blue-600' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span
                      className={`text-[11px] font-mono tabular-nums shrink-0 ${
                        active ? 'text-blue-600' : 'text-slate-400'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* 6 Studios Command List */}
          <div className="pt-3 border-t border-blue-100 space-y-0.5">
            <div className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-blue-600">
              {isFr ? 'Les 6 Studios SWEETO' : '6 SWEETO Studios'}
            </div>

            <button
              type="button"
              onClick={() => go(() => onNavigate('documents'))}
              className="w-full px-3 py-2 rounded-md text-left text-xs font-semibold text-slate-800 hover:bg-blue-50/70 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
            >
              <FileText className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate">{isFr ? '01 · CV & Lettres de motivation' : '01 · CVs & Cover Letters'}</span>
            </button>

            {onOpenDocEditor && (
              <button
                type="button"
                onClick={() => go(onOpenDocEditor)}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-semibold text-slate-800 hover:bg-blue-50/70 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
              >
                <FileEdit className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">{isFr ? '02 · Éditeur IA (Word, PDF, OCR)' : '02 · AI Word, PDF & OCR Editor'}</span>
              </button>
            )}

            {onOpenSmartLetters && (
              <button
                type="button"
                onClick={() => go(onOpenSmartLetters)}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-semibold text-slate-800 hover:bg-blue-50/70 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">{isFr ? '03 · Courriers & Visa (IA)' : '03 · Smart & Visa Letters'}</span>
              </button>
            )}

            {onOpenInvoiceStudio && (
              <button
                type="button"
                onClick={() => go(onOpenInvoiceStudio)}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-semibold text-slate-800 hover:bg-blue-50/70 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
              >
                <Receipt className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="truncate">{isFr ? '04 · Facture, Devis & Reçu' : '04 · Invoices & Receipts'}</span>
              </button>
            )}

            {onOpenHeadshotPro && (
              <button
                type="button"
                onClick={() => go(onOpenHeadshotPro)}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-semibold text-slate-800 hover:bg-blue-50/70 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
              >
                <UserSquare2 className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">{isFr ? '05 · Photo Minute (ID/Passeport)' : '05 · Photo Minute (ID/Passport)'}</span>
              </button>
            )}

            {onOpenConverter && (
              <button
                type="button"
                onClick={() => go(() => onOpenConverter('compress'))}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-semibold text-slate-800 hover:bg-blue-50/70 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
              >
                <Shrink className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">{isFr ? '06 · Outils PDF & Compresseur' : '06 · PDF & Compress Tools'}</span>
              </button>
            )}
          </div>

          {/* Prepare Your Application Tools */}
          <div className="pt-3 border-t border-blue-100 space-y-0.5">
            <div className="px-3 pb-1 text-[11px] font-medium text-slate-400">
              {isFr ? 'Préparer votre candidature' : 'Prepare your application'}
            </div>

            <button
              type="button"
              onClick={() => go(onCreateLetter)}
              className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
            >
              <Mail className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate">{s.createNewLetter}</span>
            </button>

            {onOpenResignationBuilder && (
              <button
                type="button"
                onClick={() => go(onOpenResignationBuilder)}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
              >
                <FileX2 className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">
                  {isFr ? 'Lettre de démission' : 'Resignation letter builder'}
                </span>
              </button>
            )}

            {onOpenResumeChecker && (
              <button
                type="button"
                onClick={() => go(onOpenResumeChecker)}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
              >
                <ScanSearch className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">
                  {isFr ? 'Vérificateur de CV' : 'Resume checker'}
                </span>
              </button>
            )}

            {onOpenHeadshotPro && (
              <button
                type="button"
                onClick={() => go(onOpenHeadshotPro)}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
              >
                <UserSquare2 className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">Headshot pro</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => go(onOpenTemplateExtractor)}
              className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
            >
              <Layers className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate">{s.extractTemplate}</span>
            </button>
          </div>

          {/* Career & Jobs Suite */}
          {onOpenCareerSuite && (
            <div className="pt-3 border-t border-blue-100 space-y-0.5">
              <div className="px-3 pb-1 text-[11px] font-medium text-slate-400">
                {isFr ? 'Carrière & emplois' : 'Career & jobs'}
              </div>

              <button
                type="button"
                onClick={() => go(() => onOpenCareerSuite('career-test'))}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
              >
                <Fingerprint className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">{isFr ? 'Test de carrière' : 'Career test'}</span>
              </button>

              <button
                type="button"
                onClick={() => go(() => onOpenCareerSuite('job-search'))}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
              >
                <Briefcase className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">{isFr ? 'Recherche d’emploi' : 'Job search'}</span>
              </button>

              <button
                type="button"
                onClick={() => go(() => onOpenCareerSuite('remote-job'))}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
              >
                <Globe className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">{isFr ? 'Emploi à distance' : 'Remote job'}</span>
              </button>

              <button
                type="button"
                onClick={() => go(() => onOpenCareerSuite('job-tracker'))}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center justify-between gap-2 transition-colors"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <LayoutList className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="truncate">{isFr ? 'Suivi candidatures' : 'Job tracker'}</span>
                </span>
                <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                  {trackedJobCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => go(() => onOpenCareerSuite('interview-prep'))}
                className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
              >
                <Video className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">{isFr ? 'Prépa entretien' : 'Interview prep'}</span>
              </button>
            </div>
          )}

          {/* Free Tools */}
          {(onOpenSkillsGenerator || onOpenSummaryGenerator || onOpenPlans) && (
            <div className="pt-3 border-t border-blue-100 space-y-0.5">
              <div className="px-3 pb-1 text-[11px] font-medium text-slate-400">
                {isFr ? 'Outils gratuits' : 'Free tools'}
              </div>

              {onOpenSkillsGenerator && (
                <button
                  type="button"
                  onClick={() => go(onOpenSkillsGenerator)}
                  className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
                >
                  <ArrowUpRight className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="truncate">
                    {isFr ? 'Générateur de compétences CV' : 'CV skills generator'}
                  </span>
                </button>
              )}

              {onOpenSummaryGenerator && (
                <button
                  type="button"
                  onClick={() => go(onOpenSummaryGenerator)}
                  className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
                >
                  <ArrowUpRight className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="truncate">
                    {isFr ? 'Générateur de résumé CV' : 'CV summary generator'}
                  </span>
                </button>
              )}

              {onOpenDocEditor && (
                <button
                  type="button"
                  onClick={() => go(onOpenDocEditor)}
                  className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
                >
                  <FileEdit className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="truncate">
                    {isFr ? 'Éditeur Word & PDF' : 'Word & PDF editor'}
                  </span>
                </button>
              )}

              {onOpenConverter && (
                <>
                  <button
                    type="button"
                    onClick={() => go(() => onOpenConverter('pdf-to-word'))}
                    className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
                  >
                    <ArrowUpRight className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="truncate">
                      {isFr ? 'PDF / Word / Image' : 'PDF, Word & Image'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => go(() => onOpenConverter('merge-split'))}
                    className="w-full px-3 py-2 rounded-md text-left text-xs font-medium text-slate-700 hover:bg-blue-50/60 hover:text-blue-700 flex items-center gap-2.5 transition-colors"
                  >
                    <ArrowUpRight className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="truncate">
                      {isFr ? 'Fusionner / Diviser PDF' : 'Merge & split PDF'}
                    </span>
                  </button>
                </>
              )}

              {onOpenPlans && (
                <button
                  type="button"
                  onClick={() => go(onOpenPlans)}
                  className="w-full px-3 py-2 rounded-md text-left text-xs font-semibold text-blue-700 hover:bg-blue-50 flex items-center gap-2.5 transition-colors"
                >
                  <CreditCard className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="truncate">{isFr ? 'Tarifs & formules' : 'Plans & Pricing'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Sidebar Footer: Account / Help / Language */}
        <div className="shrink-0 border-t border-blue-100 bg-[#F5F8FF] p-3 space-y-1">
          <button
            type="button"
            onClick={() => go(onOpenProfile)}
            className="w-full px-3 py-2 rounded-md text-left hover:bg-white flex items-center gap-2.5 transition-colors"
          >
            {profileDefaults.photoUrl ? (
              <img
                src={profileDefaults.photoUrl}
                alt={fullName || 'Profile'}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover border border-blue-200 shrink-0"
              />
            ) : (
              <UserCircle2 className="w-6 h-6 text-blue-600 shrink-0" />
            )}
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-[#0F244D] truncate">
                  {authUser?.displayName || fullName || (isFr ? 'Mon compte' : 'My Account')}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {authUser?.email || profileDefaults.email || s.profileDefaults}
                </div>
              </div>
            </button>

            {authUser && onLogout ? (
              <button
                type="button"
                onClick={() => go(onLogout)}
                className="w-full px-3 py-2 rounded-md border border-blue-100 bg-white hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 text-xs font-medium text-slate-600 flex items-center justify-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{isFr ? 'Se déconnecter' : 'Sign out'}</span>
              </button>
            ) : onOpenAuth ? (
              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => go(() => onOpenAuth('login'))}
                  className="px-2.5 py-2 rounded-md border border-blue-200 bg-white hover:bg-blue-50 text-xs font-semibold text-blue-700 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Connexion' : 'Sign in'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => go(() => onOpenAuth('signup'))}
                  className="px-2.5 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white flex items-center justify-center transition-colors whitespace-nowrap"
                >
                  {isFr ? 'Inscription' : 'Sign up'}
                </button>
              </div>
            ) : null}

          {onOpenCountryModal && (
            <button
              type="button"
              onClick={() => go(onOpenCountryModal)}
              className="w-full px-2.5 py-2 rounded-md text-xs text-slate-600 hover:bg-white hover:text-blue-700 flex items-center justify-between gap-2 transition-colors"
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="truncate">
                  {residenceCountryLabel ||
                    (isFr ? 'Pays de résidence' : 'Country of residence')}
                </span>
              </span>
              <span className="text-[10.5px] font-medium text-blue-600 shrink-0">
                {isFr ? 'Changer' : 'Change'}
              </span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-1 pt-1">
            <button
              type="button"
              onClick={() => go(onOpenHelp)}
              className="px-2.5 py-2 rounded-md text-xs text-slate-600 hover:bg-white hover:text-blue-700 flex items-center justify-center gap-1.5 transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 text-blue-600" />
              <span>{s.helpGuide}</span>
            </button>
            <button
              type="button"
              onClick={onToggleLocale}
              className="px-2.5 py-2 rounded-md text-xs font-mono text-slate-600 hover:bg-white hover:text-blue-700 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-blue-600" />
              <span>{locale === 'fr' ? 'EN' : 'FR'}</span>
            </button>
          </div>

          {(onOpenLegal || onOpenCookieSettings) && (
            <div className="pt-2 border-t border-blue-100/80 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500">
              {onOpenLegal && (
                <>
                  <button
                    type="button"
                    onClick={() => go(() => onOpenLegal('about'))}
                    className="hover:text-blue-700 transition-colors"
                  >
                    {isFr ? 'À propos' : 'About'}
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => go(() => onOpenLegal('terms'))}
                    className="hover:text-blue-700 transition-colors"
                  >
                    {isFr ? 'Conditions' : 'Terms'}
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => go(() => onOpenLegal('privacy'))}
                    className="hover:text-blue-700 transition-colors"
                  >
                    {isFr ? 'Confidentialité' : 'Privacy'}
                  </button>
                </>
              )}
              {onOpenCookieSettings && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => go(onOpenCookieSettings)}
                    className="hover:text-blue-700 transition-colors"
                  >
                    Cookies
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Backdrop Scrim */}
      <button
        type="button"
        aria-label={isFr ? 'Fermer le menu' : 'Close sidebar'}
        onClick={onClose}
        className="flex-1 bg-[#0B2351]/35 backdrop-blur-[1px]"
      />
    </div>
  );
};
