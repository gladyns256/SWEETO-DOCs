import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  FileOutput,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { CVDocument, ProfileDefaults, UILocale } from '../types/cv';
import { generateResignationLetterWithAI } from '../utils/aiClient';

interface ResignationLetterModalProps {
  locale: UILocale;
  activeCv?: CVDocument;
  profileDefaults?: ProfileDefaults;
  onClose: () => void;
  onSaveToLetters: (draft: {
    title: string;
    senderFirstName: string;
    senderLastName: string;
    senderRole: string;
    senderEmail: string;
    senderPhone: string;
    senderCity: string;
    company: string;
    managerName: string;
    subject: string;
    greeting: string;
    body: string;
    closing: string;
    signatureName: string;
  }) => void;
}

type ResignationTone = 'grateful' | 'formal' | 'direct';

export const ResignationLetterModal: React.FC<ResignationLetterModalProps> = ({
  locale,
  activeCv,
  profileDefaults,
  onClose,
  onSaveToLetters,
}) => {
  const isFr = locale === 'fr';

  const initialFirst = activeCv?.personal.firstName || profileDefaults?.firstName || '';
  const initialLast = activeCv?.personal.lastName || profileDefaults?.lastName || '';
  const initialFullName = [initialFirst, initialLast].filter(Boolean).join(' ');
  const initialRole = activeCv?.personal.role || profileDefaults?.role || '';
  const initialCompany = activeCv?.experience?.[0]?.company || '';

  const [fullName, setFullName] = useState(initialFullName);
  const [jobTitle, setJobTitle] = useState(initialRole);
  const [company, setCompany] = useState(initialCompany);
  const [managerName, setManagerName] = useState('');
  const [lastDay, setLastDay] = useState('');
  const [noticePeriod, setNoticePeriod] = useState(isFr ? '1 mois' : '2 weeks');
  const [tone, setTone] = useState<ResignationTone>('grateful');
  const [reason, setReason] = useState('');
  const [handover, setHandover] = useState('');

  const [subject, setSubject] = useState(
    isFr
      ? `Démission – ${initialRole || 'Poste actuel'}`
      : `Resignation – ${initialRole || 'Current Position'}`
  );
  const [greeting, setGreeting] = useState(
    isFr ? 'Madame, Monsieur,' : 'Dear Hiring Manager,'
  );
  const [body, setBody] = useState(
    isFr
      ? `Par la présente, je vous informe de ma décision de démissionner de mon poste${
          initialRole ? ` de ${initialRole}` : ''
        }${initialCompany ? ` au sein de ${initialCompany}` : ''}.\n\nConformément à mon préavis, mon dernier jour de travail sera confirmé selon le délai convenu. Je tiens à vous remercier sincèrement pour la confiance accordée et les expériences enrichissantes vécues au sein de l’équipe.\n\nJe m’engage pleinement à assurer une passation fluide et organisée de mes dossiers avant mon départ.`
      : `Please accept this letter as formal notice of my resignation from my position${
          initialRole ? ` as ${initialRole}` : ''
        }${initialCompany ? ` at ${initialCompany}` : ''}.\n\nIn accordance with my notice period, I will work closely with you to confirm my final day and ensure a smooth handover of all ongoing responsibilities.\n\nThank you sincerely for the opportunities, guidance, and support I have experienced during my time with the team.`
  );
  const [closing, setClosing] = useState(
    isFr ? 'Veuillez agréer mes salutations distinguées,' : 'Sincerely,'
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const todayFormatted = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(isFr ? 'fr-FR' : 'en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }, [isFr]);

  const handleGenerate = async () => {
    setError(null);
    if (!jobTitle.trim() && !company.trim()) {
      setError(
        isFr
          ? 'Indiquez au moins votre poste ou le nom de votre entreprise.'
          : 'Please enter at least your job title or company name.'
      );
      return;
    }
    setLoading(true);
    try {
      const result = await generateResignationLetterWithAI({
        fullName,
        jobTitle,
        company,
        managerName,
        lastDay,
        noticePeriod,
        tone,
        reason,
        handover,
        locale,
      });
      setSubject(result.subject);
      setGreeting(result.greeting);
      setBody(result.body);
      setClosing(result.closing);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'Impossible de générer la lettre.'
          : 'Could not draft the resignation letter.'
      );
    } finally {
      setLoading(false);
    }
  };

  const fullPlainText = useMemo(() => {
    const lines = [
      todayFormatted,
      managerName ? managerName : '',
      company ? company : '',
      '',
      subject ? `${isFr ? 'Objet :' : 'Subject:'} ${subject}` : '',
      '',
      greeting,
      '',
      body,
      '',
      closing,
      fullName || initialFullName,
    ];
    return lines.filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n');
  }, [todayFormatted, managerName, company, subject, isFr, greeting, body, closing, fullName, initialFullName]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullPlainText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(isFr ? 'Copie impossible sur ce navigateur.' : 'Could not copy to clipboard.');
    }
  };

  const handleSave = () => {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    const first = parts[0] || initialFirst;
    const last = parts.slice(1).join(' ') || initialLast;
    onSaveToLetters({
      title: isFr
        ? `Lettre de démission${company ? ` – ${company}` : ''}`
        : `Resignation Letter${company ? ` – ${company}` : ''}`,
      senderFirstName: first,
      senderLastName: last,
      senderRole: jobTitle,
      senderEmail: activeCv?.personal.email || profileDefaults?.email || '',
      senderPhone: activeCv?.personal.phone || profileDefaults?.phone || '',
      senderCity: activeCv?.personal.city || profileDefaults?.city || '',
      company,
      managerName,
      subject,
      greeting,
      body,
      closing,
      signatureName: fullName || initialFullName,
    });
    onClose();
  };

  const tones: { id: ResignationTone; label: string }[] = [
    { id: 'grateful', label: isFr ? 'Reconnaissant' : 'Warm & Grateful' },
    { id: 'formal', label: isFr ? 'Formel RH' : 'Formal HR' },
    { id: 'direct', label: isFr ? 'Court & direct' : 'Short & Direct' },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFr ? 'Créateur de lettre de démission' : 'Resignation Letter Builder'}
      className="fixed inset-0 z-50 bg-[#0B2351]/50 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[92vh] bg-white rounded-xl border border-blue-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-blue-100 flex items-center justify-between gap-3 bg-[#F5F8FF] shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#0F244D] truncate">
              {isFr ? 'Lettre de démission' : 'Resignation Letter Builder'}
            </h2>
            <p className="text-xs text-slate-600 truncate">
              {isFr
                ? 'Rédigez une lettre claire et respectueuse, prête à enregistrer ou imprimer.'
                : 'Draft a clear, respectful resignation letter ready to copy, edit, or print.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Fermer' : 'Close'}
            className="w-9 h-9 rounded-md border border-blue-100 bg-white text-slate-600 hover:text-blue-700 hover:bg-blue-50 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 lg:grid-cols-[400px_1fr] divide-y lg:divide-y-0 lg:divide-x divide-blue-100">
          {/* Left Form */}
          <div className="p-5 space-y-4 bg-white">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {isFr ? 'Votre nom complet' : 'Your full name'}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isFr ? 'Ex. Awa Koné' : 'e.g. Jordan Taylor'}
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {isFr ? 'Poste actuel' : 'Current job title'}
                </label>
                <input
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder={isFr ? 'Ex. Responsable marketing' : 'e.g. Product Designer'}
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {isFr ? 'Entreprise' : 'Company name'}
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder={isFr ? 'Ex. Horizon Groupe' : 'e.g. Northstar Labs'}
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {isFr ? 'Destinataire (manager / RH)' : 'Manager or HR name'}
                </label>
                <input
                  type="text"
                  value={managerName}
                  onChange={(e) => setManagerName(e.target.value)}
                  placeholder={isFr ? 'Ex. Mme Diallo' : 'e.g. Ms. Chen'}
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {isFr ? 'Dernier jour de travail' : 'Last working day'}
                </label>
                <input
                  type="date"
                  value={lastDay}
                  onChange={(e) => setLastDay(e.target.value)}
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {isFr ? 'Durée de préavis' : 'Notice period'}
                </label>
                <input
                  type="text"
                  value={noticePeriod}
                  onChange={(e) => setNoticePeriod(e.target.value)}
                  placeholder={isFr ? 'Ex. 1 mois' : 'e.g. 2 weeks'}
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                {isFr ? 'Ton de la lettre' : 'Letter tone'}
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#EEF4FF]">
                {tones.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTone(item.id)}
                    className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      tone === item.id
                        ? 'bg-white text-[#0F244D] shadow-sm'
                        : 'text-slate-600 hover:text-[#0F244D]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {isFr ? 'Motif (facultatif)' : 'Reason (optional)'}
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  isFr
                    ? 'Ex. Nouvelle opportunité professionnelle, déménagement...'
                    : 'e.g. New career opportunity, relocation...'
                }
                className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {isFr ? 'Note de passation (facultatif)' : 'Handover note (optional)'}
              </label>
              <input
                type="text"
                value={handover}
                onChange={(e) => setHandover(e.target.value)}
                placeholder={
                  isFr
                    ? 'Ex. Je formerai mon remplaçant et documenterai mes dossiers.'
                    : 'e.g. Happy to train my replacement and document workflows.'
                }
                className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            {error && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className="w-full h-10 px-4 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {loading
                  ? isFr
                    ? 'Rédaction en cours...'
                    : 'Drafting letter...'
                  : isFr
                  ? 'Rédiger avec l’IA'
                  : 'Draft with AI'}
              </span>
            </button>
          </div>

          {/* Right Live Editable Sheet */}
          <div className="p-5 bg-[#F5F8FF] flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-semibold text-[#0F244D]">
                {isFr ? 'Aperçu modifiable' : 'Editable letter preview'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="h-8 px-3 rounded-md border border-blue-200 bg-white hover:bg-blue-50 text-xs font-medium text-[#0F244D] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-blue-600" />}
                  <span>{copied ? (isFr ? 'Copié' : 'Copied') : isFr ? 'Copier' : 'Copy text'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="h-8 px-3.5 rounded-md bg-[#0F244D] hover:bg-blue-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <FileOutput className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Ouvrir dans l’éditeur' : 'Save & open in editor'}</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-lg border border-blue-100 shadow-sm p-6 sm:p-7 space-y-4 flex-1">
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 text-xs text-slate-600">
                <div>
                  <p className="font-semibold text-slate-900 text-sm">
                    {fullName || (isFr ? 'Votre nom' : 'Your Name')}
                  </p>
                  {jobTitle && <p>{jobTitle}</p>}
                </div>
                <p className="text-slate-500 whitespace-nowrap">{todayFormatted}</p>
              </div>

              {(managerName || company) && (
                <div className="text-xs text-slate-700 space-y-0.5">
                  {managerName && <p className="font-medium text-slate-900">{managerName}</p>}
                  {company && <p>{company}</p>}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  {isFr ? 'Objet' : 'Subject'}
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <input
                  type="text"
                  value={greeting}
                  onChange={(e) => setGreeting(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <textarea
                  rows={9}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full px-3 py-2.5 rounded border border-slate-200 text-xs leading-relaxed text-slate-800 focus:outline-none focus:border-blue-500 resize-y"
                />
              </div>

              <div className="space-y-1.5 pt-1">
                <input
                  type="text"
                  value={closing}
                  onChange={(e) => setClosing(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
                />
                <p className="px-2.5 text-sm font-serif font-semibold text-[#0F244D]">
                  {fullName || (isFr ? 'Signature' : 'Signature')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
