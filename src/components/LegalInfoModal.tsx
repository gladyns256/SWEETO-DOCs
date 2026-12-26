import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Cookie,
  FileText,
  Globe,
  Mail,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { UILocale } from '../types/cv';

export type LegalTabId = 'about' | 'terms' | 'privacy' | 'cookies';

interface LegalInfoModalProps {
  initialTab?: LegalTabId;
  locale: UILocale;
  onClose: () => void;
  onOpenCookieSettings: () => void;
}

export const LegalInfoModal: React.FC<LegalInfoModalProps> = ({
  initialTab = 'about',
  locale,
  onClose,
  onOpenCookieSettings,
}) => {
  const isFr = locale === 'fr';
  const [activeTab, setActiveTab] = useState<LegalTabId>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const navItems: Array<{
    id: LegalTabId;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'about',
      label: isFr ? 'À propos de nous' : 'About Us',
      shortLabel: isFr ? 'À propos' : 'About',
      icon: Building2,
    },
    {
      id: 'terms',
      label: isFr ? 'Conditions générales' : 'Terms & Conditions',
      shortLabel: isFr ? 'Conditions' : 'Terms',
      icon: Scale,
    },
    {
      id: 'privacy',
      label: isFr ? 'Politique de confidentialité' : 'Privacy Policy',
      shortLabel: isFr ? 'Confidentialité' : 'Privacy',
      icon: ShieldCheck,
    },
    {
      id: 'cookies',
      label: isFr ? 'Politique de cookies' : 'Cookie Policy',
      shortLabel: 'Cookies',
      icon: Cookie,
    },
  ];

  const activeMeta = navItems.find((item) => item.id === activeTab) ?? navItems[0];
  const lastUpdated = isFr ? 'Dernière mise à jour : décembre 2026' : 'Last updated: December 2026';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B2351]/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center sm:p-4 md:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={activeMeta.label}
        onClick={(e) => e.stopPropagation()}
        className="w-full h-[100dvh] sm:h-[min(88dvh,780px)] sm:max-w-4xl bg-white rounded-none sm:rounded-2xl border-0 sm:border border-blue-100 shadow-2xl overflow-hidden flex flex-col md:flex-row"
      >
        {/* Desktop Left Sidebar Rail */}
        <aside className="hidden md:flex md:w-[240px] shrink-0 flex-col justify-between bg-[#F8FAFF] border-r border-blue-100 p-5">
          <div className="space-y-6">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="font-serif text-base font-bold text-[#0F244D] leading-tight">
                  SWEETO DOCs
                </p>
                <p className="text-[11px] text-slate-500">
                  {isFr ? 'Informations & légal' : 'Company & Legal'}
                </p>
              </div>
            </div>

            <nav className="space-y-1" aria-label={isFr ? 'Pages légales' : 'Legal sections'}>
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors text-left ${
                      active
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-blue-100/60 hover:text-[#0F244D]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 border-t border-blue-100 space-y-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCookieSettings();
              }}
              className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-xs font-semibold text-blue-700 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{isFr ? 'Gérer les cookies' : 'Cookie Preferences'}</span>
            </button>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {isFr ? 'Contact : ' : 'Contact: '}
              <a
                href="mailto:sweetohubs@gmail.com"
                className="text-blue-700 font-medium hover:underline"
              >
                sweetohubs@gmail.com
              </a>
            </p>
          </div>
        </aside>

        {/* Main Reader Column */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden bg-white">
          {/* Top Header */}
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-blue-100 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#0F244D] truncate">
                {activeMeta.label}
              </h2>
              <p className="text-xs text-slate-500">
                {activeTab === 'about'
                  ? isFr
                    ? 'SWEETO DOCs — Atelier CV, documents & carrière'
                    : 'SWEETO DOCs — Modern CV, Document & Career Studio'
                  : lastUpdated}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={isFr ? 'Fermer' : 'Close'}
              className="w-10 h-10 rounded-lg border border-blue-100 flex items-center justify-center text-slate-500 hover:bg-blue-50 hover:text-[#0F244D] transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile Tab Bar */}
          <div className="md:hidden px-4 py-2 border-b border-blue-100 bg-[#F8FAFF] flex items-center gap-1.5 overflow-x-auto shrink-0">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border border-blue-100 text-slate-700'
                  }`}
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Scrollable Editorial Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 text-sm text-slate-700 leading-relaxed">
            {/* ABOUT US */}
            {activeTab === 'about' && (
              <>
                <div className="rounded-2xl border border-blue-100 bg-[#F5F8FF] p-5 sm:p-6 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    {isFr ? 'Notre mission' : 'Our Mission'}
                  </p>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0F244D] leading-snug">
                    {isFr
                      ? 'Rendre la création de CV, l’édition de documents et la recherche d’emploi simples, rapides et accessibles partout.'
                      : 'Making professional CV creation, document editing, and career preparation effortless for everyone.'}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {isFr
                      ? 'SWEETO DOCs réunit dans un seul espace clair tous les outils dont les étudiants, jeunes diplômés et professionnels ont besoin : modèles de CV et lettres soignés aux formats A4 et US Letter, éditeur et convertisseur Word/PDF, analyse IA ATS, suivi de candidatures et préparation aux entretiens.'
                      : 'SWEETO DOCs brings every tool students, career switchers, and experienced professionals need into one calm workspace: print-ready A4 and US Letter CV & cover letter templates, Word & PDF editing and conversion, AI ATS review, job tracking, and interview coaching.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {[
                    {
                      icon: Sparkles,
                      title: isFr ? 'Conception éditoriale & ATS' : 'Editorial & ATS-Ready Craft',
                      desc: isFr
                        ? 'Chaque modèle est pensé pour être lisible instantanément par les recruteurs comme par les systèmes de tri automatique.'
                        : 'Every template is carefully structured so hiring managers and automated ATS screeners read your strengths clearly.',
                    },
                    {
                      icon: Globe,
                      title: isFr ? 'Standards internationaux' : 'Built for Global Careers',
                      desc: isFr
                        ? 'Bilingue français/anglais, compatible A4 et US Letter, avec adaptation aux attentes locales par pays.'
                        : 'Bilingual English and French, supporting both A4 and US Letter with regional CV norms for international applications.',
                    },
                    {
                      icon: FileText,
                      title: isFr ? 'Suite documentaire complète' : 'Complete Document Toolkit',
                      desc: isFr
                        ? 'Importez, modifiez, fusionnez ou convertissez vos fichiers Word, PDF et images sans quitter votre navigateur.'
                        : 'Import, edit, merge, split, or convert Word, PDF, and image documents right inside one unified studio.',
                    },
                    {
                      icon: ShieldCheck,
                      title: isFr ? 'Respect de votre vie privée' : 'Privacy-First by Design',
                      desc: isFr
                        ? 'Vos CV et lettres vous appartiennent intégralement. Nous ne vendons jamais vos données personnelles.'
                        : 'Your CVs, cover letters, and personal details belong strictly to you. We never sell personal data to third parties.',
                    },
                  ].map((card) => {
                    const Icon = card.icon;
                    return (
                      <div
                        key={card.title}
                        className="rounded-xl border border-blue-100 bg-white p-4 space-y-2"
                      >
                        <div className="w-8 h-8 rounded-lg bg-[#EEF4FF] text-blue-700 flex items-center justify-center">
                          <Icon className="w-4 h-4" />
                        </div>
                        <h4 className="text-sm font-bold text-[#0F244D]">{card.title}</h4>
                        <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-blue-100 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-[#0F244D]">
                      {isFr ? 'Une question ou un partenariat ?' : 'Questions, feedback, or support?'}
                    </h4>
                    <p className="text-xs text-slate-600">
                      {isFr
                        ? 'Notre équipe SWEETO DOCs vous répond directement par e-mail.'
                        : 'Reach the SWEETO DOCs team directly and we will be glad to help.'}
                    </p>
                  </div>
                  <a
                    href="mailto:sweetohubs@gmail.com"
                    className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>sweetohubs@gmail.com</span>
                  </a>
                </div>
              </>
            )}

            {/* TERMS & CONDITIONS */}
            {activeTab === 'terms' && (
              <div className="space-y-5">
                <p className="text-sm text-slate-600">
                  {isFr
                    ? 'Les présentes Conditions Générales régissent votre accès et votre utilisation de la plateforme SWEETO DOCs (création de CV, lettres de motivation, édition et conversion de documents, et outils carrière). En utilisant SWEETO DOCs, vous acceptez ces conditions.'
                    : 'These Terms & Conditions govern your access to and use of SWEETO DOCs, including our CV & cover letter builders, Word/PDF editing and conversion tools, and career suite. By using SWEETO DOCs, you agree to these terms.'}
                </p>

                {[
                  {
                    title: isFr ? '1. Description du service' : '1. Services Provided',
                    body: isFr
                      ? 'SWEETO DOCs fournit des outils en ligne permettant de rédiger, mettre en forme, analyser, convertir et exporter des documents professionnels (CV, lettres de motivation, lettres de démission, fichiers PDF et Word) ainsi que des outils d’aide à la recherche d’emploi et à la préparation d’entretien.'
                      : 'SWEETO DOCs provides online tools to author, format, analyze, convert, and export career documents (CVs, cover letters, resignation letters, PDF and Word files), alongside job search, application tracking, and interview preparation utilities.',
                  },
                  {
                    title: isFr ? '2. Propriété de vos documents' : '2. Ownership of Your Content',
                    body: isFr
                      ? 'Vous conservez 100 % des droits de propriété sur tous les textes, photos, CV, lettres et fichiers que vous créez ou importez sur SWEETO DOCs. Vous nous accordez uniquement l’autorisation technique temporaire nécessaire pour afficher, convertir, enregistrer ou analyser vos documents à votre demande.'
                      : 'You retain 100% ownership of all text, photos, CVs, cover letters, and files you create or upload to SWEETO DOCs. You grant us only the limited technical permission needed to render, save, convert, or analyze your files when you initiate an action.',
                  },
                  {
                    title: isFr ? '3. Comptes utilisateurs et confidentialité d’accès' : '3. Accounts & Access',
                    body: isFr
                      ? 'Lorsque vous créez un compte SWEETO DOCs, vous êtes responsable de la confidentialité de vos identifiants et de l’exactitude des informations fournies. Signalez-nous immédiatement tout accès non autorisé.'
                      : 'When you create a SWEETO DOCs account, you are responsible for safeguarding your login credentials and ensuring the information you enter is accurate. Please notify us promptly if you suspect unauthorized access.',
                  },
                  {
                    title: isFr ? '4. Utilisation des fonctionnalités IA' : '4. AI-Assisted Features & Accuracy',
                    body: isFr
                      ? 'Nos outils d’aide à la rédaction, d’analyse CV et de préparation d’entretien proposent des suggestions automatisées pour vous faire gagner du temps. Vous demeurez responsable de relire et vérifier l’exactitude de chaque information (diplômes, dates, expériences, coordonnées) avant tout envoi à un recruteur.'
                      : 'Our AI review, writing, and interview coaching features provide automated suggestions to help you move faster. You are solely responsible for reviewing and verifying all facts, dates, qualifications, and claims before sharing any document with employers.',
                  },
                  {
                    title: isFr ? '5. Formules, exports et paiements' : '5. Plans, Exports & Billing',
                    body: isFr
                      ? 'SWEETO DOCs propose un accès gratuit ainsi que des options payantes (export unique ou formules Pro). Les tarifs applicables sont toujours affichés clairement avant toute confirmation. Les accès débloqués restent disponibles conformément aux conditions de la formule choisie.'
                      : 'SWEETO DOCs offers both free tools and optional paid upgrades (single exports or Pro plans). All applicable fees are displayed clearly before you confirm any purchase.',
                  },
                  {
                    title: isFr ? '6. Utilisation acceptable' : '6. Acceptable Use',
                    body: isFr
                      ? 'Vous vous engagez à ne pas utiliser la plateforme à des fins illégales, frauduleuses ou nuisibles, ni à tenter de contourner les mesures de sécurité, surcharger nos serveurs ou extraire massivement le service par des moyens automatisés.'
                      : 'You agree not to use SWEETO DOCs for unlawful, fraudulent, or abusive purposes, and not to attempt to disrupt service security, overload infrastructure, or scrape the platform.',
                  },
                  {
                    title: isFr ? '7. Responsabilité et évolution du service' : '7. Availability & Limitation of Liability',
                    body: isFr
                      ? 'Nous mettons tout en œuvre pour assurer un service fiable, mais SWEETO DOCs est fourni « en l’état » sans garantie de disponibilité ininterrompue ni de résultat d’embauche spécifique. Nous vous recommandons de conserver une copie exportée (PDF ou Word) de vos documents importants.'
                      : 'We work hard to keep SWEETO DOCs reliable, but the platform is provided "as is" without guarantees of uninterrupted uptime or specific hiring outcomes. We encourage keeping exported PDF or Word backups of important documents.',
                  },
                  {
                    title: isFr ? '8. Contact' : '8. Contact Us',
                    body: isFr
                      ? 'Pour toute question relative aux présentes conditions, écrivez-nous à sweetohubs@gmail.com.'
                      : 'For questions regarding these Terms & Conditions, contact us at sweetohubs@gmail.com.',
                  },
                ].map((section) => (
                  <section key={section.title} className="space-y-1.5">
                    <h3 className="text-sm font-bold text-[#0F244D]">{section.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {section.body}
                    </p>
                  </section>
                ))}
              </div>
            )}

            {/* PRIVACY POLICY */}
            {activeTab === 'privacy' && (
              <div className="space-y-5">
                <div className="rounded-xl border border-blue-100 bg-[#F5F8FF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-[#0F244D]">
                      {isFr ? 'Vos préférences de confidentialité' : 'Your Privacy Controls'}
                    </p>
                    <p className="text-xs text-slate-600">
                      {isFr
                        ? 'Modifiez vos choix de cookies ou de personnalisation à tout moment.'
                        : 'Update your cookie and personalization preferences at any time.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCookieSettings();
                    }}
                    className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>{isFr ? 'Personnaliser les cookies' : 'Manage Cookie Settings'}</span>
                  </button>
                </div>

                {[
                  {
                    title: isFr ? '1. Données que vous fournissez' : '1. Information You Provide',
                    body: isFr
                      ? 'Lorsque vous créez un CV, une lettre de motivation ou un profil sur SWEETO DOCs, vous choisissez librement les informations saisies (nom, coordonnées, parcours, compétences, photo, candidatures suivies). Ces données servent exclusivement à générer et enregistrer vos documents.'
                      : 'When you build a CV, cover letter, or profile on SWEETO DOCs, you choose what information to enter (name, contact details, work history, skills, headshot, tracked applications). This data is used solely to power your workspace and generate your documents.',
                  },
                  {
                    title: isFr ? '2. Stockage local et synchronisation' : '2. Local Storage & Account Sync',
                    body: isFr
                      ? 'Vos brouillons, préférences de langue, modèles favoris et suivi de candidatures sont enregistrés localement sur votre navigateur pour un accès rapide, et synchronisés avec votre compte privé lorsque vous êtes connecté.'
                      : 'Your drafts, language preferences, templates, and job tracker items are stored locally in your browser for fast offline-friendly access, and synced to your private account when you sign in.',
                  },
                  {
                    title: isFr ? '3. Traitement des fichiers importés et outils IA' : '3. Uploaded Files & AI Processing',
                    body: isFr
                      ? 'Les fichiers PDF, Word ou images que vous importez pour édition, conversion ou analyse IA sont traités uniquement pour exécuter l’action demandée. SWEETO DOCs ne vend pas vos CV et ne partage pas vos fichiers avec des courtiers en données.'
                      : 'PDF, Word, or image files you upload for editing, conversion, or AI review are processed strictly to fulfill the requested action. SWEETO DOCs never sells your CVs or shares your personal files with data brokers.',
                  },
                  {
                    title: isFr ? '4. Cookies et traceurs' : '4. Cookies & Consent',
                    body: isFr
                      ? 'Nous utilisons des cookies essentiels pour le fonctionnement du studio et, uniquement selon vos choix dans la bannière de consentement, des cookies de préférences, d’analyse d’audience ou de personnalisation. Vous pouvez accepter, refuser ou personnaliser ces catégories à tout moment.'
                      : 'We use strictly necessary cookies to keep the studio working reliably and, subject to your consent choices, optional preference, analytics, or personalisation cookies. You can accept, reject, or customise categories anytime.',
                  },
                  {
                    title: isFr ? '5. Vos droits (accès, rectification, suppression)' : '5. Your Privacy Rights',
                    body: isFr
                      ? 'Vous pouvez consulter, modifier, exporter ou supprimer vos documents directement depuis votre bibliothèque ou votre profil. Pour toute demande de suppression de compte ou d’exercice de vos droits RGPD, contactez sweetohubs@gmail.com.'
                      : 'You can view, edit, export, or delete your documents directly from your Library or Profile at any time. To request account removal or exercise GDPR/global privacy rights, email sweetohubs@gmail.com.',
                  },
                ].map((section) => (
                  <section key={section.title} className="space-y-1.5">
                    <h3 className="text-sm font-bold text-[#0F244D]">{section.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {section.body}
                    </p>
                  </section>
                ))}
              </div>
            )}

            {/* COOKIE POLICY */}
            {activeTab === 'cookies' && (
              <div className="space-y-5">
                <p className="text-sm text-slate-600">
                  {isFr
                    ? 'Les cookies et technologies similaires de stockage local permettent à SWEETO DOCs de mémoriser vos documents, votre langue et vos réglages, tout en vous donnant un contrôle total sur les traceurs optionnels.'
                    : 'Cookies and similar local storage technologies help SWEETO DOCs remember your documents, language, and workspace settings while giving you full control over optional categories.'}
                </p>

                <div className="space-y-3">
                  {[
                    {
                      name: isFr ? 'Cookies strictement nécessaires' : 'Strictly Necessary Cookies',
                      badge: isFr ? 'Toujours actifs' : 'Always active',
                      desc: isFr
                        ? 'Indispensables pour ouvrir vos documents, maintenir votre session sécurisée, mémoriser votre choix de consentement et exporter vos fichiers.'
                        : 'Required for core studio functionality, secure sessions, saving your consent choice, and exporting documents.',
                    },
                    {
                      name: isFr ? 'Préférences & confort d’utilisation' : 'Functional & Preference Cookies',
                      badge: isFr ? 'Optionnel' : 'Optional',
                      desc: isFr
                        ? 'Mémorisent votre langue (FR/EN), votre pays de résidence CV, vos modèles favoris et vos réglages d’affichage.'
                        : 'Remember your language (EN/FR), selected CV country standard, favorite templates, and layout preferences.',
                    },
                    {
                      name: isFr ? 'Mesure d’audience & performance' : 'Analytics & Performance Cookies',
                      badge: isFr ? 'Optionnel' : 'Optional',
                      desc: isFr
                        ? 'Nous aident à comprendre quels outils et modèles sont les plus utiles afin d’améliorer la rapidité et la stabilité de SWEETO DOCs.'
                        : 'Help us understand which tools and templates are most helpful so we can improve speed and reliability.',
                    },
                    {
                      name: isFr ? 'Contenu personnalisé & offres' : 'Personalised Content & Ads',
                      badge: isFr ? 'Optionnel' : 'Optional',
                      desc: isFr
                        ? 'Permettent d’afficher des suggestions de modèles, de métiers ou d’offres plus pertinentes selon votre parcours.'
                        : 'Allow more relevant template, career guide, or promotional suggestions tailored to your interests.',
                    },
                  ].map((cat) => (
                    <div
                      key={cat.name}
                      className="rounded-xl border border-blue-100 bg-white p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs sm:text-sm font-bold text-[#0F244D]">{cat.name}</h4>
                        <span className="text-[11px] font-semibold text-blue-700 inline-flex items-center gap-1">
                          {cat.badge === 'Always active' || cat.badge === 'Toujours actifs' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ) : null}
                          <span>{cat.badge}</span>
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{cat.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCookieSettings();
                    }}
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>
                      {isFr ? 'Modifier mes préférences de cookies' : 'Customise Cookie Preferences'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
