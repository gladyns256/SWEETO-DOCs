import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Camera,
  Check,
  Copy,
  FileText,
  FolderOpen,
  Globe,
  HelpCircle,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCircle2,
} from 'lucide-react';
import { ProfileDefaults, StudioView, UILocale } from '../types/cv';
import { UserWorkspaceAccount } from '../utils/userWorkspace';

interface ProfilePageProps {
  locale: UILocale;
  currentUser: UserWorkspaceAccount;
  accounts: UserWorkspaceAccount[];
  defaults: ProfileDefaults;
  documentCount: number;
  letterCount: number;
  onSave: (next: ProfileDefaults) => void;
  onApplyToActiveCv: (next: ProfileDefaults) => void;
  onSwitchAccount: (userId: string) => void;
  onCreateAccount: (displayName: string) => void;
  onDeleteAccount: (userId: string) => void;
  onToggleLocale: () => void;
  onOpenHelp: () => void;
  onNavigate: (view: StudioView) => void;
  authUser?: { id: string; displayName: string; email: string } | null;
  onOpenAuth?: (mode: 'login' | 'signup') => void;
  onLogout?: () => void;
}

const INPUT_CLASS =
  'w-full min-h-[42px] bg-white border border-slate-200 rounded-lg px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 hover:border-blue-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors';

export const ProfilePage: React.FC<ProfilePageProps> = ({
  locale,
  currentUser,
  defaults,
  documentCount,
  letterCount,
  onSave,
  onApplyToActiveCv,
  onToggleLocale,
  onOpenHelp,
  onNavigate,
  authUser,
  onOpenAuth,
  onLogout,
}) => {
  const isFr = locale === 'fr';
  const [form, setForm] = useState<ProfileDefaults>(defaults);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(currentUser.id);
    } catch {
      // Fallback ignored
    }
    setCopiedId(true);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  useEffect(() => {
    setForm(defaults);
  }, [defaults]);

  const fullName = [form.firstName, form.lastName].filter(Boolean).join(' ');
  const isDirty = JSON.stringify(form) !== JSON.stringify(defaults);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, photoUrl: reader.result as string }));
        setSavedNotice(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#F5F8FF] py-6 sm:py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Profile Identity Banner */}
        <section className="bg-white border border-blue-100 rounded-xl overflow-hidden">
          <div className="h-24 sm:h-28 bg-gradient-to-r from-[#0B2351] via-[#123B8A] to-[#2563EB]" />

          <div className="px-5 sm:px-8 pb-6 -mt-10 sm:-mt-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 min-w-0">
              <div className="relative shrink-0 w-20 h-20 sm:w-24 sm:h-24">
                <input
                  id="profile-page-photo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="sr-only"
                />
                <label
                  htmlFor="profile-page-photo-upload"
                  title={isFr ? 'Changer la photo' : 'Change profile photo'}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border-4 border-white bg-blue-50 shadow-md overflow-hidden flex items-center justify-center cursor-pointer group relative"
                >
                  {form.photoUrl ? (
                    <img
                      src={form.photoUrl}
                      alt={fullName || 'Profile portrait'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <UserCircle2 className="w-10 h-10 text-blue-600" />
                  )}
                  <span className="absolute inset-0 bg-[#0B2351]/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                    <Camera className="w-5 h-5" />
                  </span>
                </label>

                <label
                  htmlFor="profile-page-photo-upload"
                  aria-label={isFr ? 'Téléverser une photo' : 'Upload photo'}
                  className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-blue-600 hover:bg-blue-700 text-white border-2 border-white shadow flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Camera className="w-3.5 h-3.5" />
                </label>
              </div>

              <div className="min-w-0 pt-1 sm:pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#0F244D] truncate">
                    {fullName || currentUser.displayName || (isFr ? 'Votre profil' : 'Your Profile')}
                  </h1>
                  <button
                    type="button"
                    onClick={handleCopyId}
                    title={isFr ? 'Copier votre ID' : 'Copy your Account ID'}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EEF4FF] border border-blue-200 text-[11px] font-mono font-semibold text-blue-700 hover:bg-blue-100 transition-colors"
                  >
                    <span>{currentUser.id}</span>
                    {copiedId ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 truncate mt-0.5">
                  {[form.role, form.email].filter(Boolean).join(' · ') ||
                    (isFr
                      ? 'Ajoutez vos coordonnées pour pré-remplir vos nouveaux CV et lettres.'
                      : 'Save your details to auto-fill new CVs and cover letters.')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-end shrink-0">
              {authUser && onLogout ? (
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-blue-200 bg-white hover:border-rose-200 hover:bg-rose-50 text-xs font-semibold text-slate-700 hover:text-rose-700 transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Se déconnecter' : 'Sign out'}</span>
                </button>
              ) : onOpenAuth ? (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-blue-200 bg-white hover:bg-blue-50 text-xs font-semibold text-blue-700 transition-colors whitespace-nowrap"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>{isFr ? 'Connexion' : 'Sign in'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                  >
                    <span>{isFr ? 'Créer un compte' : 'Sign up'}</span>
                  </button>
                </>
              ) : null}

              {form.photoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({ ...prev, photoUrl: '' }));
                    setSavedNotice(false);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Retirer la photo' : 'Remove photo'}</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Main 2-Column Content */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.65fr_1fr] gap-6 items-start">
          {/* Left: Personal & Contact Details Form */}
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-blue-100 rounded-xl overflow-hidden"
          >
            <div className="px-5 sm:px-6 py-4 border-b border-blue-100 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-base sm:text-lg font-semibold text-[#0F244D]">
                  {isFr ? 'Informations personnelles' : 'Personal Information'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isFr
                    ? 'Utilisées automatiquement lors de la création d’un CV ou d’une lettre.'
                    : 'Automatically fills new CVs and cover letters when created.'}
                </p>
              </div>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 whitespace-nowrap shrink-0">
                  <Check className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Enregistré' : 'Saved'}</span>
                </span>
              )}
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    {isFr ? 'Prénom' : 'First name'}
                  </label>
                  <input
                    type="text"
                    value={form.firstName}
                    placeholder={isFr ? 'Ex. Camille' : 'e.g. Alex'}
                    onChange={(e) => {
                      setForm({ ...form, firstName: e.target.value });
                      setSavedNotice(false);
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    {isFr ? 'Nom' : 'Last name'}
                  </label>
                  <input
                    type="text"
                    value={form.lastName}
                    placeholder={isFr ? 'Ex. Laurent' : 'e.g. Morgan'}
                    onChange={(e) => {
                      setForm({ ...form, lastName: e.target.value });
                      setSavedNotice(false);
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {isFr ? 'Métier ou poste visé' : 'Target role or profession'}
                </label>
                <input
                  type="text"
                  value={form.role}
                  placeholder={
                    isFr ? 'Ex. Médecin, Officier de police, Ingénieur...' : 'e.g. Medical Doctor, Police Officer, Engineer...'
                  }
                  onChange={(e) => {
                    setForm({ ...form, role: e.target.value });
                    setSavedNotice(false);
                  }}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    placeholder={isFr ? 'nom@exemple.com' : 'name@example.com'}
                    onChange={(e) => {
                      setForm({ ...form, email: e.target.value });
                      setSavedNotice(false);
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    {isFr ? 'Téléphone' : 'Phone'}
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    placeholder="+1 (555) 000-0000"
                    onChange={(e) => {
                      setForm({ ...form, phone: e.target.value });
                      setSavedNotice(false);
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {isFr ? 'Adresse' : 'Street address'}
                </label>
                <input
                  type="text"
                  value={form.address}
                  placeholder={isFr ? 'Numéro et rue' : 'Street address'}
                  onChange={(e) => {
                    setForm({ ...form, address: e.target.value });
                    setSavedNotice(false);
                  }}
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    {isFr ? 'Code postal' : 'Postal code'}
                  </label>
                  <input
                    type="text"
                    value={form.postalCode}
                    placeholder={isFr ? '75001' : '10001'}
                    onChange={(e) => {
                      setForm({ ...form, postalCode: e.target.value });
                      setSavedNotice(false);
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    {isFr ? 'Ville' : 'City'}
                  </label>
                  <input
                    type="text"
                    value={form.city}
                    placeholder={isFr ? 'Paris' : 'New York'}
                    onChange={(e) => {
                      setForm({ ...form, city: e.target.value });
                      setSavedNotice(false);
                    }}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-6 py-4 bg-[#F8FAFF] border-t border-blue-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  onSave(form);
                  onApplyToActiveCv(form);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>
                  {isFr ? 'Appliquer au CV actif' : 'Sync to active CV'}
                </span>
              </button>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-5 py-2.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-blue-600/20 transition-colors whitespace-nowrap"
              >
                <Check className="w-4 h-4" />
                <span>
                  {isDirty
                    ? isFr
                      ? 'Enregistrer le profil'
                      : 'Save profile'
                    : isFr
                    ? 'Profil enregistré'
                    : 'Save changes'}
                </span>
              </button>
            </div>
          </form>

          {/* Right Column: Account ID & Workspaces + Summary + Preferences */}
          <div className="space-y-5">
            {/* Single Permanent Private Account ID */}
            <section className="bg-white border border-blue-100 rounded-xl p-5 space-y-3.5">
              <div>
                <h2 className="font-serif text-base font-semibold text-[#0F244D] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <span>{isFr ? 'Votre identifiant unique' : 'Your Account ID'}</span>
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isFr
                    ? 'Chaque compte dispose d’un seul identifiant privé permanent lié à vos CV, lettres et réglages.'
                    : 'Every account has one permanent private ID linked to your CVs, cover letters, and settings.'}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 px-3.5 py-3 rounded-lg bg-[#EEF4FF] border border-blue-200">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#0F244D] truncate">
                    {authUser?.displayName || currentUser.displayName}
                  </div>
                  <div className="text-xs font-mono font-semibold text-blue-700 tracking-wide mt-0.5">
                    {currentUser.id}
                  </div>
                  {authUser?.email && (
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {authUser.email}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleCopyId}
                  title={isFr ? 'Copier votre ID' : 'Copy your Account ID'}
                  aria-label={isFr ? 'Copier votre ID' : 'Copy your Account ID'}
                  className="w-9 h-9 rounded-md bg-white border border-blue-200 hover:bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 transition-colors"
                >
                  {copiedId ? (
                    <Check className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              <p className="text-[11px] text-slate-500">
                {authUser
                  ? isFr
                    ? 'Synchronisé automatiquement sur tous les appareils où vous vous connectez.'
                    : 'Automatically synced across any device you sign into.'
                  : isFr
                  ? 'Mode invité local : créez un compte pour enregistrer votre ID et synchroniser vos informations.'
                  : 'Guest mode on this device: create an account to save your single ID and sync across devices.'}
              </p>
            </section>

            {/* Documents Overview */}
            <section className="bg-white border border-blue-100 rounded-xl p-5">
              <h2 className="font-serif text-base font-semibold text-[#0F244D]">
                {isFr ? 'Votre espace' : 'Your Workspace'}
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-3 pb-4 border-b border-blue-100">
                <div className="rounded-lg bg-[#F5F8FF] border border-blue-100/80 p-3.5">
                  <div className="text-xs text-slate-500">
                    {isFr ? 'Mes CV' : 'Saved CVs'}
                  </div>
                  <div className="mt-1 font-mono text-2xl font-semibold text-[#0F244D] tabular-nums">
                    {documentCount}
                  </div>
                </div>
                <div className="rounded-lg bg-[#F5F8FF] border border-blue-100/80 p-3.5">
                  <div className="text-xs text-slate-500">
                    {isFr ? 'Lettres' : 'Cover Letters'}
                  </div>
                  <div className="mt-1 font-mono text-2xl font-semibold text-[#0F244D] tabular-nums">
                    {letterCount}
                  </div>
                </div>
              </div>

              <div className="mt-3 space-y-1">
                <button
                  type="button"
                  onClick={() => onNavigate('documents')}
                  className="w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center justify-between transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>{isFr ? 'Ouvrir Mes CV' : 'Open My CVs'}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('letters')}
                  className="w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center justify-between transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-blue-600" />
                    <span>{isFr ? 'Ouvrir Lettres de motivation' : 'Open Cover Letters'}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('library')}
                  className="w-full px-3 py-2.5 rounded-lg text-left text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center justify-between transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <FolderOpen className="w-4 h-4 text-blue-600" />
                    <span>{isFr ? 'Ouvrir Ma bibliothèque' : 'Open My Library'}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              </div>
            </section>

            {/* Preferences */}
            <section className="bg-white border border-blue-100 rounded-xl p-5 space-y-4">
              <h2 className="font-serif text-base font-semibold text-[#0F244D]">
                {isFr ? 'Préférences' : 'Preferences'}
              </h2>

              <div className="flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <Globe className="w-4 h-4 text-blue-600" />
                  <span>{isFr ? 'Langue' : 'Language'}</span>
                </div>
                <button
                  type="button"
                  onClick={onToggleLocale}
                  className="px-3 py-1.5 rounded-md border border-blue-200 bg-blue-50/70 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  {locale === 'fr' ? 'Français → EN' : 'English → FR'}
                </button>
              </div>

              <div className="pt-3 border-t border-blue-100">
                <button
                  type="button"
                  onClick={onOpenHelp}
                  className="w-full px-3 py-2.5 rounded-lg border border-blue-100 bg-[#F8FAFF] hover:border-blue-300 text-xs font-medium text-slate-700 hover:text-blue-700 flex items-center justify-between transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-blue-600" />
                    <span>{isFr ? 'Guide rapide SWEETO DOCs' : 'Open Quick Guide'}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
