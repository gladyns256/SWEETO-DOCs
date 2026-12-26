import React, { useEffect } from 'react';
import { Check, CreditCard, Download, Lock, Printer, Sparkles, X } from 'lucide-react';
import {
  PRO_CV_TEMPLATE_LIMIT,
  PRO_DAILY_UPLOAD_LIMIT,
  PRO_LETTER_TEMPLATE_LIMIT,
  PRO_MAX_DEVICES,
  PRO_MONTHLY_EXTRACT_LIMIT,
  PRO_MONTHLY_PRICE_FCFA,
  SINGLE_EXPORT_PRICE_FCFA,
  YEARLY_MONTHLY_EQUIVALENT_FCFA,
  YEARLY_PRICE_FCFA,
} from '../data/templateAccess';
import { UILocale } from '../types/cv';

export interface ExportPaymentModalProps {
  locale: UILocale;
  documentTitle: string;
  documentKind: 'cv' | 'letter';
  actionLabel: string;
  isPrint?: boolean;
  onPayAndProceed: () => void;
  onUpgradePro: () => void;
  onClose: () => void;
}

export const ExportPaymentModal: React.FC<ExportPaymentModalProps> = ({
  locale,
  documentTitle,
  documentKind,
  actionLabel,
  isPrint = false,
  onPayAndProceed,
  onUpgradePro,
  onClose,
}) => {
  const isFr = locale === 'fr';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFr ? 'Paiement pour exporter' : 'Pay to download or print'}
      className="fixed inset-0 z-50 bg-[#0B2351]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[88dvh] flex flex-col bg-white rounded-xl border border-blue-100 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-blue-100 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#0B2351] text-white flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#0F244D] truncate">
                {isFr ? 'Exporter ce document' : 'Export this document'}
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                {documentKind === 'cv'
                  ? isFr
                    ? 'CV prêt à télécharger'
                    : 'Finished CV'
                  : isFr
                  ? 'Lettre prête à télécharger'
                  : 'Finished Cover Letter'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Fermer' : 'Close'}
            className="w-8 h-8 rounded-lg border border-blue-100 bg-[#F5F8FF] text-[#0F244D] hover:bg-blue-100/80 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          <div className="rounded-xl bg-[#F5F8FF] border border-blue-100 p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-blue-700 uppercase tracking-wide">
                {actionLabel}
              </div>
              <div className="text-sm font-semibold text-[#0F244D] truncate mt-0.5">
                {documentTitle}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xl font-bold text-[#0F244D] font-mono tabular-nums">
                {SINGLE_EXPORT_PRICE_FCFA} <span className="text-xs font-sans font-semibold">FCFA</span>
              </div>
              <div className="text-[10.5px] text-slate-500">
                {isFr ? 'Paiement unique' : 'One-time fee'}
              </div>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {isFr
              ? `Sur l’offre gratuite, vous pouvez créer et modifier ce document librement. Réglez ${SINGLE_EXPORT_PRICE_FCFA} FCFA une seule fois pour débloquer définitivement le téléchargement et l’impression de « ${documentTitle} ».`
              : `On the free tier, downloading or printing a finished document costs ${SINGLE_EXPORT_PRICE_FCFA} FCFA once per document. After paying, you can download and print "${documentTitle}" anytime.`}
          </p>

          <ul className="space-y-2 text-xs text-slate-600 border-y border-blue-100 py-3">
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>
                {isFr
                  ? 'Export PDF haute qualité & impression directe'
                  : 'High-resolution PDF download & direct printing'}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>
                {isFr
                  ? 'Téléchargement Word (.docx) modifiable inclus pour ce document'
                  : 'Editable Word (.docx) download included for this document'}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>
                {isFr
                  ? 'Accès permanent au téléchargement pour ce document'
                  : 'Re-download this same document anytime at no extra cost'}
              </span>
            </li>
          </ul>

          <button
            type="button"
            onClick={onUpgradePro}
            className="w-full px-3.5 py-2.5 rounded-lg border border-blue-200 bg-blue-50/60 hover:bg-blue-50 text-left flex items-center justify-between gap-2 transition-colors"
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#0F244D] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>
                  {isFr
                    ? `Ou Pro (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('fr-FR')} F/mois) · Annuel (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('fr-FR')} F×12)`
                    : `Or Pro (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('en-US')} F/mo) · Yearly (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('en-US')} F×12)`}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {isFr
                  ? `Annuel (${YEARLY_PRICE_FCFA.toLocaleString('fr-FR')} F/an) : tous les modèles, imports, extractions & appareils illimités · Pro : ${PRO_CV_TEMPLATE_LIMIT} CV, ${PRO_LETTER_TEMPLATE_LIMIT} lettres, ${PRO_DAILY_UPLOAD_LIMIT} imports/j, ${PRO_MONTHLY_EXTRACT_LIMIT} extr./mois, ${PRO_MAX_DEVICES} appareils`
                  : `Yearly (${YEARLY_PRICE_FCFA.toLocaleString('en-US')} F/yr): all templates, unlimited uploads, extracts & devices · Pro: ${PRO_CV_TEMPLATE_LIMIT} CV, ${PRO_LETTER_TEMPLATE_LIMIT} letters, ${PRO_DAILY_UPLOAD_LIMIT}/day, ${PRO_MONTHLY_EXTRACT_LIMIT}/mo, ${PRO_MAX_DEVICES} devices`}
              </div>
            </div>
            <Lock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          </button>

          <p className="text-[10.5px] text-slate-400 leading-relaxed">
            {isFr
              ? 'Étape de confirmation locale : connectez un prestataire de paiement (Mobile Money / Stripe) pour encaisser de vrais paiements de 600 FCFA.'
              : 'Demo confirmation step: connect a live payment provider (Mobile Money / Stripe) to process real 600 FCFA transactions.'}
          </p>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 sm:px-5 py-3 bg-[#F5F8FF] border-t border-blue-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg border border-blue-200 bg-white text-xs font-medium text-[#0F244D] hover:bg-blue-50 transition-colors"
          >
            {isFr ? 'Annuler' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={onPayAndProceed}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors whitespace-nowrap"
          >
            {isPrint ? <Printer className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
            <span>
              {isFr
                ? `Payer ${SINGLE_EXPORT_PRICE_FCFA} FCFA`
                : `Pay ${SINGLE_EXPORT_PRICE_FCFA} FCFA`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
