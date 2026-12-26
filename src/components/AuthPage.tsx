import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { localizeAuthError } from '../data/i18n';
import { ALL_PROFESSION_TEMPLATES } from '../data/professionTemplates';
import { ProfileDefaults, UILocale } from '../types/cv';
import { AppNotificationItem, NotificationToggle } from './NotificationToggle';

export interface AuthenticatedUser {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
}

interface AuthPageProps {
  locale: UILocale;
  initialMode?: 'login' | 'signup';
  sessionNotice?: string | null;
  onAuthSuccess: (
    user: AuthenticatedUser,
    token: string | null,
    isNewSignup: boolean,
    signupProfile?: ProfileDefaults,
    replacedOtherDevice?: boolean
  ) => void;
  onBack: () => void;
  onContinueGuest: () => void;
  onToggleLocale: () => void;
  notificationsEnabled?: boolean;
  notifications?: AppNotificationItem[];
  onToggleNotifications?: () => void;
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  onClearNotifications?: () => void;
}

const INPUT_BASE =
  'w-full min-h-[42px] bg-[#F5F8FF] border border-blue-100 rounded-lg px-3.5 py-2 text-sm text-[#0F244D] placeholder:text-slate-400 hover:border-blue-300 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors';

const ICON_INPUT_BASE =
  'w-full min-h-[42px] bg-[#F5F8FF] border border-blue-100 rounded-lg pl-10 pr-3.5 py-2 text-sm text-[#0F244D] placeholder:text-slate-400 hover:border-blue-300 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors';

const PASSWORD_INPUT_BASE =
  'w-full min-h-[42px] bg-[#F5F8FF] border border-blue-100 rounded-lg pl-10 pr-11 py-2 text-sm text-[#0F244D] placeholder:text-slate-400 hover:border-blue-300 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors';

export const AuthPage: React.FC<AuthPageProps> = ({
  locale,
  initialMode = 'login',
  sessionNotice,
  onAuthSuccess,
  onBack,
  onContinueGuest,
  onToggleLocale,
  notificationsEnabled = true,
  notifications = [],
  onToggleNotifications,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onClearNotifications,
}) => {
  const isFr = locale === 'fr';
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);

  // Full profile fields collected on sign up (matches Profile page 1:1)
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [city, setCity] = useState('');

  // Credentials
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const roleBoxRef = useRef<HTMLDivElement | null>(null);

  const professionOptions = useMemo(() => {
    const seen = new Set<string>();
    const extras = isFr
      ? [
          'Étudiant / Stagiaire',
          'Développeur Web / Mobile',
          'Chef de projet',
          'Comptable / Financier',
          'Commercial / Vendeur',
          'Assistant administratif',
          'Designer graphique',
          'Consultant indépendant',
        ]
      : [
          'Student / Intern',
          'Web / Mobile Developer',
          'Project Manager',
          'Accountant / Finance',
          'Sales Representative',
          'Administrative Assistant',
          'Graphic Designer',
          'Independent Consultant',
        ];
    const all: string[] = [];
    for (const label of [
      ...ALL_PROFESSION_TEMPLATES.map((t) => (isFr ? t.nameFr : t.name)),
      ...extras,
    ]) {
      const clean = label.trim();
      const key = clean.toLowerCase();
      if (!clean || seen.has(key)) continue;
      seen.add(key);
      all.push(clean);
    }
    return all.sort((a, b) => a.localeCompare(b, isFr ? 'fr' : 'en'));
  }, [isFr]);

  const filteredRoleOptions = useMemo(() => {
    const q = role.trim().toLowerCase();
    if (!q) return professionOptions;
    return professionOptions.filter((opt) => opt.toLowerCase().includes(q));
  }, [professionOptions, role]);

  const hasExactRoleMatch = useMemo(() => {
    const q = role.trim().toLowerCase();
    if (!q) return true;
    return professionOptions.some((opt) => opt.toLowerCase() === q);
  }, [professionOptions, role]);

  useEffect(() => {
    if (!roleMenuOpen) return;
    const onPointerDown = (ev: PointerEvent) => {
      if (roleBoxRef.current && !roleBoxRef.current.contains(ev.target as Node)) {
        setRoleMenuOpen(false);
      }
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setRoleMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [roleMenuOpen]);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
  }, [initialMode]);

  const switchMode = (next: 'login' | 'signup') => {
    if (next === mode) return;
    setMode(next);
    setError(null);
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();

    if (mode === 'signup') {
      const f = firstName.trim();
      const l = lastName.trim();
      const r = role.trim();
      const p = phone.trim();
      const a = address.trim();
      const pc = postalCode.trim();
      const c = city.trim();

      if (!f) {
        setError(
          isFr ? 'Veuillez saisir votre prénom.' : 'Please enter your first name.'
        );
        return;
      }
      if (!l) {
        setError(
          isFr ? 'Veuillez saisir votre nom.' : 'Please enter your last name.'
        );
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
        setError(
          isFr
            ? 'Veuillez saisir une adresse e-mail valide.'
            : 'Please enter a valid email address.'
        );
        return;
      }
      if (!p) {
        setError(
          isFr
            ? 'Veuillez saisir votre numéro de téléphone.'
            : 'Please enter your phone number.'
        );
        return;
      }
      if (!a) {
        setError(
          isFr
            ? 'Veuillez saisir votre adresse.'
            : 'Please enter your street address.'
        );
        return;
      }
      if (!pc) {
        setError(
          isFr
            ? 'Veuillez saisir votre code postal.'
            : 'Please enter your postal code.'
        );
        return;
      }
      if (!c) {
        setError(
          isFr ? 'Veuillez saisir votre ville.' : 'Please enter your city.'
        );
        return;
      }
      if (password.length < 8) {
        setError(
          isFr
            ? 'Le mot de passe doit contenir au moins 8 caractères.'
            : 'Password must be at least 8 characters long.'
        );
        return;
      }
      if (password !== confirmPassword) {
        setError(
          isFr
            ? 'Les mots de passe ne correspondent pas.'
            : 'Passwords do not match.'
        );
        return;
      }

      const fullName = `${f} ${l}`.trim();
      const signupProfile: ProfileDefaults = {
        firstName: f,
        lastName: l,
        role: r,
        email: trimmedEmail,
        phone: p,
        address: a,
        postalCode: pc,
        city: c,
        photoUrl: '',
      };

      setSubmitting(true);
      try {
        const response = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'Vellum',
          },
          credentials: 'same-origin',
          body: JSON.stringify({
            displayName: fullName,
            email: trimmedEmail,
            password,
            profile: signupProfile,
          }),
        });

        const payload = await response.json().catch(() => null);
        if (!response.ok || !payload?.user) {
          const msg =
            typeof payload?.error === 'string' && payload.error
              ? localizeAuthError(payload.error, locale)
              : isFr
              ? 'Impossible de créer votre compte. Veuillez réessayer.'
              : 'Could not create your account. Please try again.';
          setError(msg);
          return;
        }

        onAuthSuccess(
          payload.user as AuthenticatedUser,
          typeof payload.token === 'string' ? payload.token : null,
          true,
          (payload.profile as ProfileDefaults) || signupProfile
        );
      } catch {
        setError(
          isFr
            ? 'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.'
            : 'Could not reach the server. Please check your connection and try again.'
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Login flow
    if (!trimmedEmail || !password) {
      setError(
        isFr
          ? 'Veuillez saisir votre e-mail et votre mot de passe.'
          : 'Please enter your email and password.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'Vellum',
        },
        credentials: 'same-origin',
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.user) {
        const msg =
          typeof payload?.error === 'string' && payload.error
            ? localizeAuthError(payload.error, locale)
            : isFr
            ? 'Une erreur est survenue. Veuillez réessayer.'
            : 'Something went wrong. Please try again.';
        setError(msg);
        return;
      }

      onAuthSuccess(
        payload.user as AuthenticatedUser,
        typeof payload.token === 'string' ? payload.token : null,
        false,
        undefined,
        Boolean(payload.replacedOtherDevice)
      );
    } catch {
      setError(
        isFr
          ? 'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.'
          : 'Could not reach the server. Please check your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const highlights = isFr
    ? [
        'Un seul identifiant privé unique (VL-XXXX-XXXX) attaché à votre compte.',
        'Toutes vos coordonnées pré-remplissent automatiquement vos nouveaux CV et lettres.',
        'Gratuit : 1 appareil · Pro (5 000 F/mois) : 5 appareils · Annuel (3 500 F×12) : illimité.',
      ]
    : [
        'One permanent private Account ID (VL-XXXX-XXXX) tied to your account.',
        'All your personal details auto-fill every new CV and cover letter.',
        'Free: 1 device · Pro (5,000 F/mo): 5 devices · Yearly (3,500 F×12): unlimited.',
      ];

  return (
    <div className="min-h-screen bg-[#F5F8FF] text-slate-900 flex flex-col">
      {/* Minimal Crisp Top Bar */}
      <header className="fixed top-0 inset-x-0 z-40 h-14 bg-white/95 backdrop-blur-sm border-b border-blue-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="justify-self-start">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 hover:text-blue-700 hover:bg-blue-50 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">
                {isFr ? 'Retour' : 'Back'}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="justify-self-center inline-flex items-center gap-2 font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#0F244D] whitespace-nowrap"
          >
            <span className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4 text-white" />
            </span>
            <span>SWEETO DOCs</span>
          </button>

          <div className="justify-self-end flex items-center gap-1.5 sm:gap-2">
            {onToggleNotifications && (
              <NotificationToggle
                locale={locale}
                enabled={notificationsEnabled}
                notifications={notifications}
                onToggleEnabled={onToggleNotifications}
                onMarkRead={onMarkNotificationRead}
                onMarkAllRead={onMarkAllNotificationsRead}
                onClearAll={onClearNotifications}
                compact
              />
            )}
            <button
              type="button"
              onClick={onToggleLocale}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-blue-100 bg-white hover:border-blue-300 hover:bg-blue-50 text-xs font-mono font-medium text-blue-700 transition-colors whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{locale === 'fr' ? 'EN' : 'FR'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Centered Split Auth Layout */}
      <main className="flex-1 pt-20 sm:pt-24 flex items-start lg:items-center justify-center px-3.5 sm:px-6 pb-6 sm:pb-10">
        <div
          className={`w-full ${
            mode === 'signup' ? 'max-w-5xl' : 'max-w-4xl'
          } bg-white border border-blue-100 rounded-2xl shadow-[0_24px_60px_-24px_rgba(15,36,77,0.18)] overflow-hidden grid grid-cols-1 ${
            mode === 'signup' ? 'lg:grid-cols-[0.78fr_1.22fr]' : 'lg:grid-cols-[0.95fr_1.05fr]'
          }`}
        >
          {/* Left Deep Blue Editorial Brand Panel */}
          <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-[#0B2351] via-[#123B8A] to-[#2563EB] text-white p-9">
            <div>
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-medium tracking-wide">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>
                  {isFr ? 'Un seul identifiant privé' : 'One Private Account ID'}
                </span>
              </span>

              <h1 className="mt-6 font-serif text-3xl font-semibold leading-tight tracking-tight">
                {mode === 'signup'
                  ? isFr
                    ? 'Créez votre profil SWEETO DOCs complet.'
                    : 'Set up your complete SWEETO DOCs profile.'
                  : isFr
                  ? 'Retrouvez vos CV et lettres.'
                  : 'Welcome back to your studio.'}
              </h1>

              <p className="mt-3 text-sm text-blue-100 leading-relaxed">
                {mode === 'signup'
                  ? isFr
                    ? 'Renseignez vos informations une seule fois : elles seront sauvegardées sous votre identifiant unique et accessibles sur tous vos appareils.'
                    : 'Fill in your details once to save them under your single private ID and sync everything across every device you sign into.'
                  : isFr
                  ? 'Connectez-vous pour retrouver tous vos documents et réglages sur n’importe quel appareil.'
                  : 'Sign in to access your synced CVs, cover letters, and profile from any device.'}
              </p>

              <ul className="mt-8 space-y-4">
                {highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-blue-50/95">
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3 text-white" />
                    </span>
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-8 border-t border-white/15 flex items-center justify-between text-xs text-blue-100/90">
              <span>{isFr ? 'Identifiant permanent unique' : 'Single permanent ID'}</span>
              <span className="font-mono">VL-XXXX-XXXX</span>
            </div>
          </div>

          {/* Right White Auth Form Panel */}
          <div className="p-5 sm:p-8 flex flex-col justify-center">
            {/* Compact Mobile Header */}
            <div className="lg:hidden mb-4">
              <p className="text-xs font-semibold text-blue-600">
                {isFr ? 'Un seul ID privé · Synchronisé' : 'One Private ID · Synced'}
              </p>
              <h1 className="mt-1 font-serif text-2xl font-semibold text-[#0F244D]">
                {mode === 'signup'
                  ? isFr
                    ? 'Créer mon compte'
                    : 'Create your account'
                  : isFr
                  ? 'Connexion'
                  : 'Sign in to SWEETO DOCs'}
              </h1>
            </div>

            {/* Mode Switcher Tabs */}
            <div
              role="tablist"
              aria-label={isFr ? 'Authentification' : 'Authentication mode'}
              className="grid grid-cols-2 p-1 rounded-lg bg-[#EEF4FF] border border-blue-100 mb-5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`py-2 px-3 rounded-md text-xs sm:text-sm font-semibold transition-all ${
                  mode === 'login'
                    ? 'bg-white text-[#0F244D] shadow-sm'
                    : 'text-slate-600 hover:text-blue-700'
                }`}
              >
                {isFr ? 'Se connecter' : 'Sign in'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                onClick={() => switchMode('signup')}
                className={`py-2 px-3 rounded-md text-xs sm:text-sm font-semibold transition-all ${
                  mode === 'signup'
                    ? 'bg-white text-[#0F244D] shadow-sm'
                    : 'text-slate-600 hover:text-blue-700'
                }`}
              >
                {isFr ? 'Créer un compte' : 'Create account'}
              </button>
            </div>

            {/* Desktop Form Title */}
            <div className="hidden lg:block mb-4">
              <h2 className="font-serif text-2xl font-semibold text-[#0F244D]">
                {mode === 'signup'
                  ? isFr
                    ? 'Inscription complète'
                    : 'Create your account'
                  : isFr
                  ? 'Ravi de vous revoir'
                  : 'Sign in to your account'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {mode === 'signup'
                  ? isFr
                    ? 'Tous les champs de votre profil sont enregistrés sous un seul identifiant unique.'
                    : 'Fill in your profile details below. Your account gets one unique ID saved across all devices.'
                  : isFr
                  ? 'Connectez-vous pour accéder à votre espace personnel synchronisé.'
                  : 'Enter your email and password to open your synced workspace.'}
              </p>
            </div>

            {/* Session Replaced Notice */}
            {sessionNotice && !error && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <span>{sessionNotice}</span>
              </div>
            )}

            {/* Error Banner */}
            {error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {mode === 'signup' ? (
                <>
                  {/* Section 1: Personal Info */}
                  <div className="space-y-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                      {isFr ? 'Informations personnelles' : 'Personal Information'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="auth-first-name"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          {isFr ? 'Prénom' : 'First name'} *
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-first-name"
                            type="text"
                            autoComplete="given-name"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            placeholder={isFr ? 'Ex. Camille' : 'e.g. Alex'}
                            className={ICON_INPUT_BASE}
                            disabled={submitting}
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="auth-last-name"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          {isFr ? 'Nom' : 'Last name'} *
                        </label>
                        <input
                          id="auth-last-name"
                          type="text"
                          autoComplete="family-name"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder={isFr ? 'Ex. Laurent' : 'e.g. Morgan'}
                          className={INPUT_BASE}
                          disabled={submitting}
                          required
                        />
                      </div>
                    </div>

                    <div ref={roleBoxRef} className="relative">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label
                          htmlFor="auth-role"
                          className="text-xs font-medium text-slate-700"
                        >
                          {isFr ? 'Métier ou poste visé' : 'Target role or profession'}
                        </label>
                        <span className="text-[11px] text-slate-400 font-medium">
                          {isFr ? 'Optionnel' : 'Optional'}
                        </span>
                      </div>
                      <div className="relative">
                        <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-role"
                          type="text"
                          role="combobox"
                          aria-expanded={roleMenuOpen}
                          aria-controls="auth-role-listbox"
                          aria-autocomplete="list"
                          autoComplete="off"
                          value={role}
                          onFocus={() => setRoleMenuOpen(true)}
                          onChange={(e) => {
                            setRole(e.target.value);
                            setRoleMenuOpen(true);
                          }}
                          placeholder={
                            isFr
                              ? 'Choisir dans la liste ou taper librement...'
                              : 'Choose from list or type your role...'
                          }
                          className="w-full min-h-[44px] bg-[#F5F8FF] border border-blue-100 rounded-lg pl-10 pr-16 py-2.5 text-sm text-[#0F244D] placeholder:text-slate-400 hover:border-blue-300 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors"
                          disabled={submitting}
                        />
                        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-0.5">
                          {role && (
                            <button
                              type="button"
                              onClick={() => {
                                setRole('');
                                setRoleMenuOpen(true);
                              }}
                              aria-label={isFr ? 'Effacer le métier' : 'Clear role'}
                              className="w-7 h-7 rounded-md text-slate-400 hover:text-slate-700 hover:bg-blue-50 flex items-center justify-center transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setRoleMenuOpen((prev) => !prev)}
                            aria-label={
                              isFr ? 'Afficher les métiers suggérés' : 'Toggle role suggestions'
                            }
                            aria-expanded={roleMenuOpen}
                            className="w-7 h-7 rounded-md text-blue-600 hover:bg-blue-50 flex items-center justify-center transition-colors"
                          >
                            <ChevronDown
                              className={`w-4 h-4 transition-transform duration-150 ${
                                roleMenuOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {roleMenuOpen && (
                        <div
                          id="auth-role-listbox"
                          role="listbox"
                          aria-label={
                            isFr ? 'Métiers et postes suggérés' : 'Suggested roles and professions'
                          }
                          className="absolute z-40 left-0 right-0 mt-1.5 max-h-56 overflow-y-auto overscroll-contain bg-white border border-blue-200 rounded-xl shadow-[0_16px_36px_-12px_rgba(15,36,77,0.28)] py-1.5"
                        >
                          {filteredRoleOptions.length > 0 ? (
                            filteredRoleOptions.map((opt) => {
                              const isSelected =
                                role.trim().toLowerCase() === opt.toLowerCase();
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  role="option"
                                  aria-selected={isSelected}
                                  onClick={() => {
                                    setRole(opt);
                                    setRoleMenuOpen(false);
                                  }}
                                  className={`w-full min-h-[40px] px-3.5 py-2 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors ${
                                    isSelected
                                      ? 'bg-blue-50 text-blue-700 font-semibold'
                                      : 'text-slate-700 hover:bg-blue-50/70 hover:text-blue-700'
                                  }`}
                                >
                                  <span className="truncate">{opt}</span>
                                  {isSelected && (
                                    <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                  )}
                                </button>
                              );
                            })
                          ) : (
                            <div className="px-3.5 py-2.5 text-xs text-slate-500">
                              {isFr
                                ? 'Aucune suggestion exacte — vous pouvez garder votre saisie.'
                                : 'No exact match — you can keep your custom role.'}
                            </div>
                          )}

                          {role.trim() && !hasExactRoleMatch && (
                            <button
                              type="button"
                              onClick={() => setRoleMenuOpen(false)}
                              className="w-full min-h-[40px] mt-1 pt-2 px-3.5 py-2 border-t border-blue-100 text-left text-xs sm:text-sm font-medium text-blue-700 hover:bg-blue-50 flex items-center gap-2 transition-colors"
                            >
                              <Check className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">
                                {isFr
                                  ? `Utiliser « ${role.trim()} »`
                                  : `Use "${role.trim()}"`}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Section 2: Contact & Address (matches Profile screenshot) */}
                  <div className="space-y-3 pt-3 border-t border-blue-100">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                      {isFr ? 'Contact & adresse' : 'Contact & Address'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="auth-email"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          {isFr ? 'E-mail' : 'Email'} *
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder={isFr ? 'nom@exemple.com' : 'name@example.com'}
                            className={ICON_INPUT_BASE}
                            disabled={submitting}
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="auth-phone"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          {isFr ? 'Téléphone' : 'Phone'} *
                        </label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-phone"
                            type="tel"
                            autoComplete="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="+1 (555) 000-0000"
                            className={ICON_INPUT_BASE}
                            disabled={submitting}
                            required
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="auth-address"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        {isFr ? 'Adresse' : 'Street address'} *
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="auth-address"
                          type="text"
                          autoComplete="street-address"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder={isFr ? 'Numéro et rue' : 'Street address'}
                          className={ICON_INPUT_BASE}
                          disabled={submitting}
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="auth-postal"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          {isFr ? 'Code postal' : 'Postal code'} *
                        </label>
                        <input
                          id="auth-postal"
                          type="text"
                          autoComplete="postal-code"
                          value={postalCode}
                          onChange={(e) => setPostalCode(e.target.value)}
                          placeholder="10001"
                          className={INPUT_BASE}
                          disabled={submitting}
                          required
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="auth-city"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          {isFr ? 'Ville' : 'City'} *
                        </label>
                        <input
                          id="auth-city"
                          type="text"
                          autoComplete="address-level2"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder={isFr ? 'Paris' : 'New York'}
                          className={INPUT_BASE}
                          disabled={submitting}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Password */}
                  <div className="space-y-3 pt-3 border-t border-blue-100">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                        {isFr ? 'Mot de passe' : 'Password'}
                      </p>
                      <span className="text-[11px] text-slate-400">
                        {isFr ? '8 caractères min.' : 'Min. 8 characters'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="auth-password"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          {isFr ? 'Mot de passe' : 'Password'} *
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={isFr ? '8 caractères min.' : 'Create password'}
                            className={PASSWORD_INPUT_BASE}
                            disabled={submitting}
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={
                              showPassword
                                ? isFr
                                  ? 'Masquer le mot de passe'
                                  : 'Hide password'
                                : isFr
                                ? 'Afficher le mot de passe'
                                : 'Show password'
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-blue-700 transition-colors"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="auth-confirm-password"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          {isFr ? 'Confirmer' : 'Confirm password'} *
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-confirm-password"
                            type={showConfirmPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder={isFr ? 'Répétez' : 'Repeat password'}
                            className={PASSWORD_INPUT_BASE}
                            disabled={submitting}
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            aria-label={
                              showConfirmPassword
                                ? isFr
                                  ? 'Masquer la confirmation'
                                  : 'Hide confirm password'
                                : isFr
                                ? 'Afficher la confirmation'
                                : 'Show confirm password'
                            }
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-blue-700 transition-colors"
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      {isFr ? 'Adresse e-mail' : 'Email address'}
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={isFr ? 'vous@exemple.com' : 'you@example.com'}
                        className={ICON_INPUT_BASE}
                        disabled={submitting}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-medium text-slate-700 mb-1.5"
                    >
                      {isFr ? 'Mot de passe' : 'Password'}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className={PASSWORD_INPUT_BASE}
                        disabled={submitting}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? isFr
                              ? 'Masquer le mot de passe'
                              : 'Hide password'
                            : isFr
                            ? 'Afficher le mot de passe'
                            : 'Show password'
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-blue-700 transition-colors"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] mt-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-sm shadow-blue-600/25 inline-flex items-center justify-center gap-2 transition-colors"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {mode === 'signup'
                    ? isFr
                      ? 'Créer mon compte & obtenir mon ID'
                      : 'Create account & get my ID'
                    : isFr
                    ? 'Se connecter'
                    : 'Sign in'}
                </span>
              </button>
            </form>

            {/* Footer Switch & Guest Link */}
            <div className="mt-5 pt-4 border-t border-blue-100 space-y-2.5 text-center">
              <p className="text-xs text-slate-500">
                {mode === 'signup' ? (
                  <>
                    {isFr ? 'Déjà inscrit ?' : 'Already have an account?'}{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('login')}
                      className="font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                    >
                      {isFr ? 'Se connecter' : 'Sign in'}
                    </button>
                  </>
                ) : (
                  <>
                    {isFr ? 'Nouveau sur SWEETO DOCs ?' : 'New to SWEETO DOCs?'}{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                    >
                      {isFr ? 'Créer un compte' : 'Create an account'}
                    </button>
                  </>
                )}
              </p>

              <button
                type="button"
                onClick={onContinueGuest}
                className="inline-flex items-center justify-center text-xs font-medium text-slate-500 hover:text-blue-700 underline underline-offset-4 transition-colors"
              >
                {isFr
                  ? 'Continuer en mode invité sur cet appareil'
                  : 'Continue as guest on this device'}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
