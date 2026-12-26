import React, { useEffect, useState } from 'react';
import { Check, Lock, ShieldCheck, X } from 'lucide-react';
import { UILocale } from '../types/cv';
import { LegalTabId } from './LegalInfoModal';

export interface CookieConsentPreferences {
  necessary: true;
  preferences: boolean;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
}

const COOKIE_CONSENT_KEY = 'sweeto_cookie_consent_v1';

function loadSavedConsent(): CookieConsentPreferences | null {
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentPreferences>;
    if (typeof parsed.updatedAt === 'string') {
      return {
        necessary: true,
        preferences: Boolean(parsed.preferences),
        analytics: Boolean(parsed.analytics),
        marketing: Boolean(parsed.marketing),
        updatedAt: parsed.updatedAt,
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveConsent(prefs: CookieConsentPreferences): void {
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

interface CookieConsentBannerProps {
  locale: UILocale;
  forceOpen?: boolean;
  onCloseForceOpen?: () => void;
  onOpenLegalTab: (tab: LegalTabId) => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  locale,
  forceOpen = false,
  onCloseForceOpen,
  onOpenLegalTab,
}) => {
  const isFr = locale === 'fr';
  const [savedConsent, setSavedConsent] = useState<CookieConsentPreferences | null>(() =>
    loadSavedConsent()
  );
  const [customising, setCustomising] = useState(false);
  const [preferencesOn, setPreferencesOn] = useState(savedConsent?.preferences ?? true);
  const [analyticsOn, setAnalyticsOn] = useState(savedConsent?.analytics ?? false);
  const [marketingOn, setMarketingOn] = useState(savedConsent?.marketing ?? false);

  useEffect(() => {
    if (forceOpen) {
      const current = loadSavedConsent();
      setPreferencesOn(current?.preferences ?? true);
      setAnalyticsOn(current?.analytics ?? false);
      setMarketingOn(current?.marketing ?? false);
      setCustomising(true);
    }
  }, [forceOpen]);

  const visible = forceOpen || !savedConsent;
  if (!visible) return null;

  const commitChoice = (next: Omit<CookieConsentPreferences, 'necessary' | 'updatedAt'>) => {
    const payload: CookieConsentPreferences = {
      necessary: true,
      preferences: next.preferences,
      analytics: next.analytics,
      marketing: next.marketing,
      updatedAt: new Date().toISOString(),
    };
    saveConsent(payload);
    setSavedConsent(payload);
    setCustomising(false);
    onCloseForceOpen?.();
  };

  const handleAcceptAll = () => {
    commitChoice({ preferences: true, analytics: true, marketing: true });
  };

  const handleRejectAll = () => {
    commitChoice({ preferences: false, analytics: false, marketing: false });
  };

  const handleSaveCustom = () => {
    commitChoice({
      preferences: preferencesOn,
      analytics: analyticsOn,
      marketing: marketingOn,
    });
  };

  // Expanded Customise Preferences Modal
  if (customising) {
    return (
      <div
        className="no-print fixed inset-0 z-50 bg-[#0B2351]/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4"
        onClick={() => {
          if (savedConsent) {
            setCustomising(false);
            onCloseForceOpen?.();
          } else {
            setCustomising(false);
          }
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isFr ? 'Personnaliser les préférences de cookies' : 'Customise Cookie Preferences'}
          onClick={(e) => e.stopPropagation()}
          className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border border-blue-100 shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]"
        >
          <div className="px-5 py-4 border-b border-blue-100 flex items-center justify-between gap-3 bg-[#F8FAFF]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[#0F244D] truncate">
                  {isFr ? 'Préférences de confidentialité' : 'Customise Consent Preferences'}
                </h2>
                <p className="text-[11px] text-slate-500 truncate">SWEETO DOCs</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setCustomising(false);
                if (forceOpen) onCloseForceOpen?.();
              }}
              aria-label={isFr ? 'Fermer' : 'Close'}
              className="w-9 h-9 rounded-lg border border-blue-100 bg-white text-slate-500 hover:text-[#0F244D] hover:bg-blue-50 flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 overflow-y-auto space-y-3.5 text-xs text-slate-600">
            <p className="leading-relaxed">
              {isFr
                ? 'Choisissez les catégories de cookies que vous autorisez sur SWEETO DOCs. Les cookies essentiels restent actifs pour garantir le bon fonctionnement du studio.'
                : 'Choose which cookie categories you allow on SWEETO DOCs. Strictly necessary cookies stay active so your workspace functions reliably.'}
            </p>

            {/* Necessary */}
            <div className="rounded-xl border border-blue-100 bg-[#F8FAFF] p-3.5 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#0F244D] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-blue-600" />
                  <span>{isFr ? 'Strictement nécessaires' : 'Strictly Necessary'}</span>
                </p>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {isFr
                    ? 'Sauvegarde de vos brouillons, sécurité de session et exportation des documents.'
                    : 'Saves your active drafts, secures your session, and powers document exports.'}
                </p>
              </div>
              <span className="text-[11px] font-bold text-emerald-700 whitespace-nowrap shrink-0 pt-0.5">
                {isFr ? 'Toujours actif' : 'Always active'}
              </span>
            </div>

            {/* Preferences */}
            <div className="rounded-xl border border-blue-100 bg-white p-3.5 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#0F244D]">
                  {isFr ? 'Préférences & confort' : 'Functional & Preferences'}
                </p>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {isFr
                    ? 'Mémorise votre langue, votre pays de résidence CV et vos réglages d’éditeur.'
                    : 'Remembers your language, regional CV standard, and preferred layout settings.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferencesOn}
                aria-label={isFr ? 'Activer les cookies de préférences' : 'Toggle preference cookies'}
                onClick={() => setPreferencesOn((v) => !v)}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 flex items-center ${
                  preferencesOn ? 'bg-blue-600 justify-end' : 'bg-slate-200 justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
              </button>
            </div>

            {/* Analytics */}
            <div className="rounded-xl border border-blue-100 bg-white p-3.5 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#0F244D]">
                  {isFr ? 'Analyse du trafic' : 'Analytics'}
                </p>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {isFr
                    ? 'Nous aide à mesurer la performance et à améliorer nos modèles et outils.'
                    : 'Helps us analyse traffic and improve studio performance and template quality.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={analyticsOn}
                aria-label={isFr ? 'Activer les cookies d’analyse' : 'Toggle analytics cookies'}
                onClick={() => setAnalyticsOn((v) => !v)}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 flex items-center ${
                  analyticsOn ? 'bg-blue-600 justify-end' : 'bg-slate-200 justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
              </button>
            </div>

            {/* Personalised Content / Marketing */}
            <div className="rounded-xl border border-blue-100 bg-white p-3.5 flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#0F244D]">
                  {isFr ? 'Contenu et annonces personnalisés' : 'Personalised Ads & Content'}
                </p>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {isFr
                    ? 'Propose des recommandations de modèles et d’outils adaptées à votre profil.'
                    : 'Enables personalised content, career suggestions, and relevant offers.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={marketingOn}
                aria-label={
                  isFr
                    ? 'Activer le contenu personnalisé'
                    : 'Toggle personalised ads and content cookies'
                }
                onClick={() => setMarketingOn((v) => !v)}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 flex items-center ${
                  marketingOn ? 'bg-blue-600 justify-end' : 'bg-slate-200 justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setCustomising(false);
                  onCloseForceOpen?.();
                  onOpenLegalTab('privacy');
                }}
                className="text-blue-700 font-semibold hover:underline"
              >
                {isFr ? 'Politique de confidentialité' : 'Privacy Policy'}
              </button>
              <span className="text-slate-300">·</span>
              <button
                type="button"
                onClick={() => {
                  setCustomising(false);
                  onCloseForceOpen?.();
                  onOpenLegalTab('cookies');
                }}
                className="text-blue-700 font-semibold hover:underline"
              >
                {isFr ? 'Politique de cookies' : 'Cookie Policy'}
              </button>
            </div>
          </div>

          <div className="px-5 py-4 border-t border-blue-100 bg-white grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={handleRejectAll}
              className="min-h-[42px] px-3 py-2 rounded-md border border-blue-600 text-blue-700 hover:bg-blue-50 text-xs font-semibold transition-colors"
            >
              {isFr ? 'Tout refuser' : 'Reject All'}
            </button>
            <button
              type="button"
              onClick={handleSaveCustom}
              className="min-h-[42px] px-3 py-2 rounded-md border border-blue-200 bg-[#F5F8FF] text-[#0F244D] hover:bg-blue-100/70 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Check className="w-3.5 h-3.5 text-blue-600" />
              <span>{isFr ? 'Enregistrer' : 'Save Preferences'}</span>
            </button>
            <button
              type="button"
              onClick={handleAcceptAll}
              className="min-h-[42px] px-3 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
            >
              {isFr ? 'Tout accepter' : 'Accept All'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Crisp Floating "We value your privacy" Card (modeled on user's reference)
  return (
    <div
      role="dialog"
      aria-label={isFr ? 'Nous respectons votre vie privée' : 'We value your privacy'}
      className="no-print fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-[468px] z-40 bg-white rounded-xl border border-blue-100 shadow-[0_24px_60px_-16px_rgba(11,35,81,0.28)] p-5 sm:p-6 space-y-4"
    >
      <div className="space-y-2">
        <h2 className="text-lg font-bold tracking-tight text-[#0F244D]">
          {isFr ? 'Nous respectons votre vie privée' : 'We value your privacy'}
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          {isFr
            ? 'Nous utilisons des cookies pour améliorer votre expérience de navigation, proposer des contenus adaptés et analyser notre trafic. En cliquant sur « Tout accepter », vous consentez à notre utilisation des cookies.'
            : 'We use cookies to enhance your browsing experience, serve personalised ads or content, and analyse our traffic. By clicking "Accept All", you consent to our use of cookies.'}
        </p>
      </div>

      <div className="grid grid-cols-1 xs:grid-cols-3 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => setCustomising(true)}
          className="min-h-[42px] px-4 py-2.5 rounded-md border-[1.5px] border-blue-600 bg-white hover:bg-blue-50 text-blue-700 text-sm font-semibold transition-colors whitespace-nowrap"
        >
          {isFr ? 'Personnaliser' : 'Customise'}
        </button>
        <button
          type="button"
          onClick={handleRejectAll}
          className="min-h-[42px] px-4 py-2.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
        >
          {isFr ? 'Tout refuser' : 'Reject All'}
        </button>
        <button
          type="button"
          onClick={handleAcceptAll}
          className="min-h-[42px] px-4 py-2.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
        >
          {isFr ? 'Tout accepter' : 'Accept All'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 pt-0.5">
        <button
          type="button"
          onClick={() => onOpenLegalTab('privacy')}
          className="hover:text-blue-700 hover:underline transition-colors"
        >
          {isFr ? 'Politique de confidentialité' : 'Privacy Policy'}
        </button>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => onOpenLegalTab('terms')}
          className="hover:text-blue-700 hover:underline transition-colors"
        >
          {isFr ? 'Conditions générales' : 'Terms & Conditions'}
        </button>
        <span aria-hidden="true">·</span>
        <button
          type="button"
          onClick={() => onOpenLegalTab('about')}
          className="hover:text-blue-700 hover:underline transition-colors"
        >
          {isFr ? 'À propos' : 'About Us'}
        </button>
      </div>
    </div>
  );
};
