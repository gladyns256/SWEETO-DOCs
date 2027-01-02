import React, { useEffect, useState } from 'react';
import { Check, Clock, CreditCard, Download, Lock, Printer, Smartphone, Sparkles, X } from 'lucide-react';
import {
  PASS_24H_PRICE_FCFA,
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

type PaymentMethod = 'wave' | 'orange' | 'mtn' | 'moov' | 'card';
type CheckoutOption = 'single' | 'pass24h';

export interface ExportPaymentModalProps {
  locale: UILocale;
  documentTitle: string;
  documentKind: 'cv' | 'letter' | 'document';
  actionLabel: string;
  isPrint?: boolean;
  onPayAndProceed: () => void;
  onActivate24hPass?: () => void;
  onUpgradePro: () => void;
  onClose: () => void;
}

const PAYMENT_METHODS: { id: PaymentMethod; label: string; color: string }[] = [
  { id: 'wave', label: 'Wave', color: 'border-sky-300 bg-sky-50 text-sky-900' },
  { id: 'orange', label: 'Orange Money', color: 'border-orange-300 bg-orange-50 text-orange-900' },
  { id: 'mtn', label: 'MTN MoMo', color: 'border-amber-300 bg-amber-50 text-amber-900' },
  { id: 'moov', label: 'Moov Money', color: 'border-blue-300 bg-blue-50 text-blue-900' },
  { id: 'card', label: 'Visa / Card', color: 'border-slate-300 bg-slate-50 text-slate-900' },
];

export const ExportPaymentModal: React.FC<ExportPaymentModalProps> = ({
  locale,
  documentTitle,
  documentKind,
  actionLabel,
  isPrint = false,
  onPayAndProceed,
  onActivate24hPass,
  onUpgradePro,
  onClose,
}) => {
  const isFr = locale === 'fr';
  const [option, setOption] = useState<CheckoutOption>('pass24h');
  const [method, setMethod] = useState<PaymentMethod>('wave');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const activePrice = option === 'pass24h' ? PASS_24H_PRICE_FCFA : SINGLE_EXPORT_PRICE_FCFA;

  const handleConfirm = () => {
    if (option === 'pass24h' && onActivate24hPass) {
      onActivate24hPass();
    } else {
      onPayAndProceed();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFr ? 'Débloquer le téléchargement' : 'Unlock download or print'}
      className="fixed inset-0 z-[85] bg-[#0B2351]/60 backdrop-blur-[2px] text-[#0F244D] [color-scheme:light] flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90dvh] flex flex-col bg-white rounded-2xl border border-blue-100 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-blue-100 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#0B2351] text-white flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#0F244D] truncate">
                {isFr ? 'Débloquer votre document HD' : 'Unlock Your HD Document'}
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                {documentTitle} · {actionLabel}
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
          <p className="text-xs text-slate-600 leading-relaxed">
            {isFr
              ? 'Édition et aperçu 100% gratuits sans inscription. Votre document est sauvegardé automatiquement — choisissez votre pass pour télécharger ou imprimer immédiatement :'
              : 'Editing and previewing are 100% free with no sign-up. Your work is auto-saved — pick a pass to download or print right away:'}
          </p>

          {/* 2 Pass Choices: 24h Unlimited Pass vs Single Document */}
          <div className="grid grid-cols-1 gap-2.5">
            {onActivate24hPass && (
              <button
                type="button"
                onClick={() => setOption('pass24h')}
                className={`text-left rounded-xl border-2 p-3.5 transition-all ${
                  option === 'pass24h'
                    ? 'border-blue-600 bg-blue-50/75 ring-2 ring-blue-600/15'
                    : 'border-slate-200 bg-white hover:border-blue-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="text-xs font-extrabold text-[#071738]">
                      {isFr ? 'Pass 24 Heures Illimité' : '24-Hour Unlimited Pass'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[9.5px] font-extrabold">
                      {isFr ? 'Populaire' : 'Best Value'}
                    </span>
                  </div>
                  <span className="text-base font-extrabold text-[#071738] font-mono tabular-nums">
                    {PASS_24H_PRICE_FCFA.toLocaleString('fr-FR')} F
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  {isFr
                    ? 'Téléchargez & imprimez TOUS vos CV, Lettres, Factures, PDF et Photos Passeport pendant 24h (corrigez une faute sans repayer).'
                    : 'Download & print ALL CVs, Letters, Invoices, PDFs & ID Photos for 24h — fix any typo and re-download free.'}
                </p>
              </button>
            )}

            <button
              type="button"
              onClick={() => setOption('single')}
              className={`text-left rounded-xl border-2 p-3.5 transition-all ${
                option === 'single'
                  ? 'border-blue-600 bg-blue-50/75 ring-2 ring-blue-600/15'
                  : 'border-slate-200 bg-white hover:border-blue-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#071738]">
                  {documentKind === 'cv'
                    ? isFr
                      ? 'Ce CV uniquement (Accès permanent)'
                      : 'This CV only (Permanent unlock)'
                    : documentKind === 'letter'
                    ? isFr
                      ? 'Cette lettre uniquement'
                      : 'This letter only'
                    : isFr
                    ? 'Ce document uniquement'
                    : 'This document only'}
                </span>
                <span className="text-base font-extrabold text-[#071738] font-mono tabular-nums">
                  {SINGLE_EXPORT_PRICE_FCFA} F
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1">
                {isFr
                  ? 'Export PDF HD, Word (.docx) et impression illimitée pour ce document.'
                  : 'HD PDF, editable Word (.docx), and unlimited printing for this document.'}
              </p>
            </button>
          </div>

          {/* Local West Africa Mobile Money & Card Selector */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              <Smartphone className="w-3.5 h-3.5 text-blue-600" />
              <span>{isFr ? 'Moyen de paiement (Mobile Money & Carte)' : 'Payment Method (Mobile Money & Card)'}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${
                    method === m.id
                      ? `${m.color} ring-2 ring-blue-600/30 shadow-2xs`
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <ul className="space-y-1.5 text-xs text-slate-600 border-y border-blue-100 py-3">
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>
                {isFr
                  ? 'Export PDF haute qualité, Word (.docx) & impression sans filigrane'
                  : 'High-resolution PDF, editable Word (.docx) & watermark-free printing'}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>
                {isFr
                  ? 'Déblocage instantané — aucune donnée perdue'
                  : 'Instant unlock — your document is preserved automatically'}
              </span>
            </li>
          </ul>

          <button
            type="button"
            onClick={onUpgradePro}
            className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 bg-blue-50/60 hover:bg-blue-50 text-left flex items-center justify-between gap-2 transition-colors"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F244D] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>
                  {isFr
                    ? `Pro (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('fr-FR')} F/mois) · Annuel (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('fr-FR')} F×12)`
                    : `Pro (${PRO_MONTHLY_PRICE_FCFA.toLocaleString('en-US')} F/mo) · Yearly (${YEARLY_MONTHLY_EQUIVALENT_FCFA.toLocaleString('en-US')} F×12)`}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {isFr
                  ? `Annuel (${YEARLY_PRICE_FCFA.toLocaleString('fr-FR')} F/an) : tout illimité · Pro : ${PRO_CV_TEMPLATE_LIMIT} CV, ${PRO_LETTER_TEMPLATE_LIMIT} lettres, ${PRO_DAILY_UPLOAD_LIMIT} imports/j, ${PRO_MONTHLY_EXTRACT_LIMIT} extr./mois, ${PRO_MAX_DEVICES} appareils`
                  : `Yearly (${YEARLY_PRICE_FCFA.toLocaleString('en-US')} F/yr): all unlimited · Pro: ${PRO_CV_TEMPLATE_LIMIT} CVs, ${PRO_LETTER_TEMPLATE_LIMIT} letters, ${PRO_DAILY_UPLOAD_LIMIT}/day, ${PRO_MONTHLY_EXTRACT_LIMIT}/mo, ${PRO_MAX_DEVICES} devices`}
              </div>
            </div>
            <Lock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
          </button>

          <p className="text-[10.5px] text-slate-400 leading-relaxed">
            {isFr
              ? 'Confirmation immédiate en mode démonstration · Connectez CinetPay, Paystack, Wave ou FedaPay pour encaisser automatiquement.'
              : 'Instant confirmation in local/demo mode · Connect CinetPay, Paystack, Wave, or FedaPay for live Mobile Money billing.'}
          </p>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 sm:px-5 py-3 bg-[#F5F8FF] border-t border-blue-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl border border-blue-200 bg-white text-xs font-bold text-[#0F244D] hover:bg-blue-50 transition-colors"
          >
            {isFr ? 'Annuler' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-sm transition-colors whitespace-nowrap"
          >
            {isPrint ? <Printer className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
            <span>
              {isFr
                ? `Payer ${activePrice.toLocaleString('fr-FR')} FCFA (${PAYMENT_METHODS.find((m) => m.id === method)?.label})`
                : `Pay ${activePrice.toLocaleString('en-US')} FCFA (${PAYMENT_METHODS.find((m) => m.id === method)?.label})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
