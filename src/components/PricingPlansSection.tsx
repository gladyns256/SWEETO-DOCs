import React from 'react';
import {
  ArrowRight,
  Check,
  CreditCard,
  Crown,
  Infinity as InfinityIcon,
  Minus,
  Sparkles,
} from 'lucide-react';
import {
  FREE_UPLOAD_LIMIT,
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
  YEARLY_SAVINGS_FCFA,
} from '../data/templateAccess';
import { UILocale } from '../types/cv';

interface PricingPlansSectionProps {
  locale: UILocale;
  planTier?: UserPlanTier;
  proUnlocked?: boolean;
  compact?: boolean;
  onSelectFree?: () => void;
  onSelectPayPerExport?: () => void;
  onSelectPro?: () => void;
  onSelectYearly?: () => void;
}

interface PlanFeature {
  label: string;
  included: boolean;
}

interface PlanCardConfig {
  id: 'free' | 'single' | 'pro' | 'yearly';
  name: string;
  subtitle: string;
  price: string;
  unit: string;
  billingNote?: string;
  badge?: string;
  featured?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  features: PlanFeature[];
  ctaLabel: string;
  onAction?: () => void;
  disabled?: boolean;
}

export const PricingPlansSection: React.FC<PricingPlansSectionProps> = ({
  locale,
  planTier,
  proUnlocked = false,
  compact = false,
  onSelectFree,
  onSelectPayPerExport,
  onSelectPro,
  onSelectYearly,
}) => {
  const isFr = locale === 'fr';
  const resolvedTier: UserPlanTier = planTier ?? (proUnlocked ? 'pro' : 'free');
  const numLocale = isFr ? 'fr-FR' : 'en-US';
  const proPrice = PRO_MONTHLY_PRICE_FCFA.toLocaleString(numLocale);
  const yearlyMonthly = YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString(numLocale);
  const yearlyTotal = YEARLY_PRICE_FCFA.toLocaleString(numLocale);
  const yearlySavings = YEARLY_SAVINGS_FCFA.toLocaleString(numLocale);

  const plans: PlanCardConfig[] = [
    {
      id: 'free',
      name: isFr ? 'Gratuit' : 'Free',
      subtitle: isFr
        ? 'Pour découvrir SWEETO DOCs et préparer un premier brouillon.'
        : 'Try SWEETO DOCs and prepare your first draft at zero cost.',
      price: '0',
      unit: isFr ? 'FCFA · pour toujours' : 'FCFA · forever',
      icon: Sparkles,
      features: [
        {
          label: isFr
            ? '2 modèles CV & 2 modèles de lettre gratuits'
            : '2 free CV & 2 free cover letter templates',
          included: true,
        },
        {
          label: isFr
            ? `${FREE_UPLOAD_LIMIT} imports de documents au total`
            : `${FREE_UPLOAD_LIMIT} document uploads total`,
          included: true,
        },
        {
          label: isFr ? '1 seul appareil connecté à la fois' : '1 active device at a time',
          included: true,
        },
        {
          label: isFr
            ? 'Bibliothèque visible en lecture seule'
            : 'View-only locked library',
          included: false,
        },
        {
          label: isFr
            ? 'Extraction de modèle désactivée'
            : 'Template extraction disabled',
          included: false,
        },
        {
          label: isFr
            ? `Export / impression payant (${SINGLE_EXPORT_PRICE_FCFA} FCFA)`
            : `Download / print costs ${SINGLE_EXPORT_PRICE_FCFA} FCFA`,
          included: false,
        },
      ],
      ctaLabel:
        resolvedTier !== 'free'
          ? isFr
            ? 'Plan gratuit'
            : 'Free tier'
          : isFr
          ? 'Commencer gratuitement'
          : 'Continue free',
      onAction: onSelectFree,
    },
    {
      id: 'single',
      name: isFr ? 'Paiement à l’export' : 'Pay per Export',
      subtitle: isFr
        ? 'Sans abonnement. Payez uniquement quand votre document est prêt.'
        : 'No subscription. Pay only when a finished document is ready.',
      price: String(SINGLE_EXPORT_PRICE_FCFA),
      unit: isFr ? 'FCFA · par document' : 'FCFA · one-time / doc',
      icon: CreditCard,
      features: [
        {
          label: isFr
            ? 'Toutes les fonctions du plan gratuit incluses'
            : 'Everything included in the Free tier',
          included: true,
        },
        {
          label: isFr
            ? 'Export PDF haute qualité & impression directe'
            : 'High-resolution PDF download & printing',
          included: true,
        },
        {
          label: isFr
            ? 'Document Word (.docx) modifiable inclus'
            : 'Editable Word (.docx) download included',
          included: true,
        },
        {
          label: isFr
            ? 'Retéléchargez le même document à vie'
            : 'Re-download that same document anytime',
          included: true,
        },
        {
          label: isFr
            ? 'Aucun renouvellement mensuel'
            : 'No recurring monthly charge',
          included: true,
        },
        {
          label: isFr
            ? 'Modèles & bibliothèque verrouillés'
            : 'Extra templates & library stay locked',
          included: false,
        },
      ],
      ctaLabel: isFr
        ? `Exporter un doc · ${SINGLE_EXPORT_PRICE_FCFA} F`
        : `Unlock on export · ${SINGLE_EXPORT_PRICE_FCFA} F`,
      onAction: onSelectPayPerExport,
    },
    {
      id: 'pro',
      name: isFr ? 'Pro Mensuel' : 'Pro Monthly',
      subtitle: isFr
        ? 'Accès étendu au mois pour postuler rapidement et gérer vos documents.'
        : 'Flexible monthly access for active job seekers and multi-device use.',
      price: proPrice,
      unit: isFr ? 'FCFA / mois' : 'FCFA / month',
      icon: Crown,
      features: [
        {
          label: isFr
            ? `${PRO_CV_TEMPLATE_LIMIT} modèles CV & ${PRO_LETTER_TEMPLATE_LIMIT} modèles de lettre`
            : `${PRO_CV_TEMPLATE_LIMIT} CV & ${PRO_LETTER_TEMPLATE_LIMIT} cover letter templates`,
          included: true,
        },
        {
          label: isFr
            ? 'Bibliothèque complète (voir, modifier, supprimer)'
            : 'Full library (view, edit, duplicate & delete)',
          included: true,
        },
        {
          label: isFr
            ? `${PRO_DAILY_UPLOAD_LIMIT} imports / jour (réinitialisé le lendemain)`
            : `${PRO_DAILY_UPLOAD_LIMIT} uploads & edits / day (resets next day)`,
          included: true,
        },
        {
          label: isFr
            ? `${PRO_MONTHLY_EXTRACT_LIMIT} extractions de modèles / mois`
            : `${PRO_MONTHLY_EXTRACT_LIMIT} template extractions / month`,
          included: true,
        },
        {
          label: isFr
            ? `Connecté sur ${PRO_MAX_DEVICES} appareils en même temps`
            : `Signed in on up to ${PRO_MAX_DEVICES} devices at once`,
          included: true,
        },
        {
          label: isFr
            ? 'Téléchargements PDF, Word & impressions inclus'
            : 'PDF, Word (.docx) downloads & prints included',
          included: true,
        },
      ],
      ctaLabel:
        resolvedTier === 'pro'
          ? isFr
            ? 'Plan Pro actif'
            : 'Pro plan active'
          : isFr
          ? `Choisir Pro · ${proPrice} F/mois`
          : `Choose Pro · ${proPrice} F/mo`,
      onAction: onSelectPro,
      disabled: resolvedTier === 'pro',
    },
    {
      id: 'yearly',
      name: isFr ? 'Annuel Illimité' : 'Yearly Unlimited',
      subtitle: isFr
        ? 'Tout débloqué sans limite, au meilleur tarif annuel.'
        : 'Every template and workflow feature unlocked with zero limits.',
      price: yearlyTotal,
      unit: isFr ? 'FCFA / an' : 'FCFA / year',
      billingNote: isFr
        ? `${yearlyMonthly} FCFA × 12 mois · Économisez ${yearlySavings} FCFA/an`
        : `${yearlyMonthly} FCFA × 12 months · Save ${yearlySavings} FCFA/yr`,
      badge: isFr ? 'Meilleure offre' : 'Best value',
      featured: true,
      icon: InfinityIcon,
      features: [
        {
          label: isFr
            ? 'TOUS les modèles CV & lettres débloqués'
            : 'ALL CV & cover letter templates unlocked',
          included: true,
        },
        {
          label: isFr
            ? 'Bibliothèque complète (voir, modifier, supprimer)'
            : 'Full library (view, edit, duplicate & delete)',
          included: true,
        },
        {
          label: isFr
            ? 'Imports & modifications illimités'
            : 'Unlimited file uploads & edits',
          included: true,
        },
        {
          label: isFr
            ? 'Extractions de modèles illimitées'
            : 'Unlimited template extractions',
          included: true,
        },
        {
          label: isFr
            ? 'Appareils connectés illimités en simultané'
            : 'Unlimited devices connected at once',
          included: true,
        },
        {
          label: isFr
            ? 'Téléchargements PDF, Word & impressions inclus'
            : 'PDF, Word (.docx) downloads & prints included',
          included: true,
        },
      ],
      ctaLabel:
        resolvedTier === 'yearly'
          ? isFr
            ? 'Plan Annuel actif'
            : 'Yearly plan active'
          : isFr
          ? `Passer à l’Annuel · ${yearlyMonthly} F×12`
          : `Go Yearly · ${yearlyMonthly} F×12`,
      onAction: onSelectYearly,
      disabled: resolvedTier === 'yearly',
    },
  ];

  const gridClass = compact
    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'
    : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch';

  return (
    <div className={gridClass}>
      {plans.map((plan) => {
        const Icon = plan.icon;
        const isFeatured = Boolean(plan.featured);
        return (
          <article
            key={plan.id}
            className={`relative rounded-3xl flex flex-col transition-all duration-500 sweeto-ease overflow-hidden ${
              compact ? 'p-4' : 'p-6 sm:p-7'
            } ${
              isFeatured
                ? 'bg-gradient-to-b from-[#071738] via-[#0B2351] to-[#123A8A] text-white border border-blue-400/35 shadow-[0_28px_64px_-20px_rgba(7,23,56,0.58)] hover:-translate-y-1.5'
                : 'bg-white text-[#071738] border border-slate-200/90 shadow-[0_14px_38px_-22px_rgba(7,23,56,0.12)] hover:border-blue-300 hover:shadow-[0_24px_54px_-20px_rgba(18,69,181,0.18)] hover:-translate-y-1'
            }`}
          >
            {isFeatured && (
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-400 via-blue-400 to-indigo-400"
              />
            )}
            {/* Header Row */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    isFeatured
                      ? 'bg-white/12 text-sky-200 border border-white/20'
                      : 'bg-blue-50 text-blue-600 border border-blue-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <h3
                  className={`font-serif font-extrabold leading-tight ${
                    compact ? 'text-[15px]' : 'text-lg'
                  } ${isFeatured ? 'text-white' : 'text-[#071738]'}`}
                >
                  {plan.name}
                </h3>
              </div>

              {plan.badge && (
                <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-gradient-to-r from-sky-400 to-blue-500 text-white shadow-sm whitespace-nowrap">
                  {plan.badge}
                </span>
              )}
            </div>

            <p
              className={`mt-3 text-xs leading-relaxed ${
                isFeatured ? 'text-blue-100/85' : 'text-slate-600'
              }`}
            >
              {plan.subtitle}
            </p>

            {/* Price */}
            <div
              className={`mt-5 pb-5 border-b ${
                isFeatured ? 'border-white/15' : 'border-slate-100'
              }`}
            >
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span
                  className={`font-mono font-extrabold tabular-nums tracking-tight ${
                    compact ? 'text-2xl' : 'text-[2.1rem] leading-none'
                  } ${isFeatured ? 'text-white' : 'text-[#071738]'}`}
                >
                  {plan.price}
                </span>
                <span
                  className={`text-xs font-semibold ${
                    isFeatured ? 'text-blue-200' : 'text-slate-500'
                  }`}
                >
                  {plan.unit}
                </span>
              </div>
              {plan.billingNote && (
                <p
                  className={`mt-1.5 text-[11px] font-bold ${
                    isFeatured ? 'text-sky-300' : 'text-blue-600'
                  }`}
                >
                  {plan.billingNote}
                </p>
              )}
            </div>

            {/* Feature List */}
            <ul className={`flex-1 ${compact ? 'my-3.5 space-y-2' : 'my-5 space-y-2.5'}`}>
              {plan.features.map((feat) => (
                <li
                  key={feat.label}
                  className={`flex items-start gap-2.5 ${
                    compact ? 'text-[11px]' : 'text-xs'
                  } leading-snug`}
                >
                  {feat.included ? (
                    <span
                      className={`w-4 h-4 mt-0.5 rounded-full flex items-center justify-center shrink-0 ${
                        isFeatured ? 'bg-sky-400/20 text-sky-300' : 'bg-blue-50 text-blue-600'
                      }`}
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  ) : (
                    <span
                      className={`w-4 h-4 mt-0.5 rounded-full flex items-center justify-center shrink-0 ${
                        isFeatured ? 'text-blue-300/40' : 'text-slate-300'
                      }`}
                    >
                      <Minus className="w-3 h-3" />
                    </span>
                  )}
                  <span
                    className={
                      feat.included
                        ? isFeatured
                          ? 'text-blue-50 font-medium'
                          : 'text-slate-700 font-medium'
                        : isFeatured
                        ? 'text-blue-200/55'
                        : 'text-slate-400'
                    }
                  >
                    {feat.label}
                  </span>
                </li>
              ))}
            </ul>

            {/* CTA */}
            {plan.onAction && (
              <button
                type="button"
                disabled={plan.disabled}
                onClick={plan.onAction}
                className={`group mt-auto w-full min-h-[44px] px-4 py-2.5 rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all duration-300 sweeto-ease disabled:opacity-65 disabled:cursor-default ${
                  isFeatured
                    ? 'bg-white hover:bg-blue-50 text-[#071738] shadow-lg shadow-[#030A1C]/40'
                    : 'bg-[#F3F7FF] hover:bg-[#071738] text-[#071738] hover:text-white border border-blue-200/80 hover:border-[#071738]'
                }`}
              >
                <span className="truncate">{plan.ctaLabel}</span>
                {!plan.disabled && (
                  <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5" />
                )}
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
};
