import React, { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Loader2,
  Mail,
  Mic,
  MicOff,
  Sparkles,
  X,
} from 'lucide-react';
import { CVDocument, UILocale } from '../types/cv';
import { draftDocumentWithAI } from '../utils/aiClient';

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<{ 0?: { transcript?: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface AIDraftModalProps {
  initialKind: 'cv' | 'letter';
  locale: UILocale;
  activeCv?: CVDocument;
  onClose: () => void;
  onApplyDraft: (
    kind: 'cv' | 'letter',
    data: Record<string, unknown>,
    titleHint: string
  ) => void;
}

const ROLE_QUICK_CHIPS = {
  en: ['Graphic Designer', 'Software Developer', 'Accountant', 'Nurse', 'Sales Associate', 'Student / Intern'],
  fr: ['Graphiste', 'Développeur web', 'Comptable', 'Infirmier(ère)', 'Conseiller commercial', 'Étudiant / Stage'],
};

const SOFT_INPUT =
  'w-full bg-[#F5F8FF] border border-blue-100 rounded-md px-3 py-2.5 text-sm text-[#0F244D] placeholder:text-slate-400 hover:border-blue-200 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 transition-colors';

export const AIDraftModal: React.FC<AIDraftModalProps> = ({
  initialKind,
  locale,
  activeCv,
  onClose,
  onApplyDraft,
}) => {
  const isFr = locale === 'fr';
  const [kind, setKind] = useState<'cv' | 'letter'>(initialKind);
  const [targetRole, setTargetRole] = useState('');
  const [company, setCompany] = useState('');
  const [notes, setNotes] = useState('');
  const [useActiveCv, setUseActiveCv] = useState(true);
  const [outputLocale, setOutputLocale] = useState<UILocale>(locale);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    );

  const hasCvContent = Boolean(
    activeCv &&
      (activeCv.personal.firstName.trim() ||
        activeCv.summary.trim() ||
        activeCv.experience.length > 0 ||
        activeCv.education.length > 0)
  );

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore stop errors on unmount
      }
    };
  }, []);

  const toggleVoice = () => {
    if (!speechSupported) return;
    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    const SpeechCtor = (
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    ) as new () => SpeechRecognitionLike;

    const rec = new SpeechCtor();
    rec.lang = outputLocale === 'fr' ? 'fr-FR' : 'en-US';
    rec.continuous = false;
    rec.interimResults = false;
    rec.onresult = (event) => {
      const parts: string[] = [];
      for (let i = 0; i < event.results.length; i += 1) {
        const transcript = event.results[i]?.[0]?.transcript;
        if (transcript) parts.push(transcript);
      }
      const spoken = parts.join(' ').trim();
      if (spoken) {
        setNotes((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!notes.trim() && !targetRole.trim()) {
      setError(
        isFr
          ? 'Ajoutez le poste visé ou quelques phrases sur vous.'
          : 'Please enter a target job title or a short note about yourself.'
      );
      return;
    }

    setLoading(true);
    try {
      const data = await draftDocumentWithAI({
        kind,
        notes: notes.trim(),
        targetRole: targetRole.trim(),
        company: company.trim(),
        locale: outputLocale,
        sourceCv: kind === 'letter' && useActiveCv && hasCvContent ? activeCv : undefined,
      });
      onApplyDraft(
        kind,
        data,
        targetRole.trim() ||
          (kind === 'letter'
            ? isFr
              ? 'Lettre de motivation'
              : 'Cover Letter'
            : isFr
            ? 'Mon CV'
            : 'My CV')
      );
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isFr
          ? 'La création a échoué. Réessayez.'
          : 'Could not generate your draft. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F244D]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isFr ? 'Créer avec un court texte' : 'Create from a short note'}
        className="w-full max-w-xl bg-white rounded-xl border border-blue-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-blue-100 bg-[#F5F8FF] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-[#0F244D] truncate">
                {isFr ? 'Créer mon document facilement' : 'Write my document easily'}
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                {isFr
                  ? 'Écrivez ou dictez quelques mots — nous remplissons tout pour vous.'
                  : 'Type or speak a few simple lines — we fill in the full editable draft.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isFr ? 'Fermer' : 'Close'}
            className="w-8 h-8 rounded-md flex items-center justify-center text-slate-500 hover:bg-blue-100/70 hover:text-[#0F244D]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleGenerate} className="p-5 overflow-y-auto space-y-4">
          {/* Document type switch + language */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-0.5 rounded-lg bg-[#EEF4FF] border border-blue-100">
              <button
                type="button"
                onClick={() => setKind('cv')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  kind === 'cv'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-[#0F244D]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>CV</span>
              </button>
              <button
                type="button"
                onClick={() => setKind('letter')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  kind === 'letter'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-[#0F244D]'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{isFr ? 'Lettre de motivation' : 'Cover Letter'}</span>
              </button>
            </div>

            <div className="inline-flex items-center gap-1 text-xs">
              <span className="text-slate-500 mr-1">{isFr ? 'Langue :' : 'Language:'}</span>
              <button
                type="button"
                onClick={() => setOutputLocale('en')}
                className={`px-2 py-1 rounded-md border text-[11px] font-medium ${
                  outputLocale === 'en'
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-blue-100 text-slate-600 hover:bg-slate-50'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setOutputLocale('fr')}
                className={`px-2 py-1 rounded-md border text-[11px] font-medium ${
                  outputLocale === 'fr'
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-blue-100 text-slate-600 hover:bg-slate-50'
                }`}
              >
                FR
              </button>
            </div>
          </div>

          {/* Target role */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {isFr ? 'Quel poste visez-vous ?' : 'What job are you applying for?'}
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder={
                isFr
                  ? 'ex. Graphiste, Développeur, Assistant administratif...'
                  : 'e.g. Graphic Designer, Accountant, Store Manager...'
              }
              className={SOFT_INPUT}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ROLE_QUICK_CHIPS[outputLocale].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setTargetRole(chip)}
                  className="px-2 py-0.5 rounded-md border border-blue-100 bg-white text-[11px] text-slate-600 hover:border-blue-400 hover:text-blue-700 transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Company name for cover letter */}
          {kind === 'letter' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {isFr ? 'Entreprise (optionnel)' : 'Company name (optional)'}
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder={isFr ? 'ex. Orange CI, Studio Nova...' : 'e.g. Acme Studio, Horizon Health...'}
                className={SOFT_INPUT}
              />
            </div>
          )}

          {/* Short plain-language note + voice */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-medium text-slate-700">
                {isFr
                  ? 'Parlez brièvement de vous (en mots simples)'
                  : 'Tell us about yourself (in plain words)'}
              </label>
              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleVoice}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                    listening
                      ? 'border-rose-400 bg-rose-50 text-rose-700'
                      : 'border-blue-200 bg-white text-blue-700 hover:bg-blue-50'
                  }`}
                >
                  {listening ? (
                    <>
                      <MicOff className="w-3 h-3" />
                      <span>{isFr ? 'Arrêter' : 'Stop'}</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3 h-3" />
                      <span>{isFr ? 'Dicter' : 'Speak'}</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <textarea
              rows={5}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                kind === 'letter'
                  ? isFr
                    ? 'Exemple : Je suis motivé par ce poste parce que j’aime travailler en équipe. J’ai 2 ans d’expérience en vente et je suis disponible dès maintenant...'
                    : 'Example: I am excited about this role because I love helping customers. I have 2 years of experience in retail and can start immediately...'
                  : isFr
                  ? 'Exemple : Je m’appelle Aminata Koné, je suis à Abidjan. J’ai un BTS en comptabilité et 2 ans chez Beta Conseil. Je maîtrise Excel, la paie et le français/anglais...'
                  : 'Example: My name is Alex Mensah, based in Accra. I studied Graphic Design at Zenith University and worked 2 years at Bright Studio designing posters and social media ads...'
              }
              className={`${SOFT_INPUT} resize-y leading-relaxed`}
            />
          </div>

          {kind === 'letter' && hasCvContent && (
            <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#F5F8FF] border border-blue-100 cursor-pointer">
              <input
                type="checkbox"
                checked={useActiveCv}
                onChange={(e) => setUseActiveCv(e.target.checked)}
                className="mt-0.5 rounded border-blue-300 text-blue-600 focus:ring-blue-600"
              />
              <span className="text-xs text-[#0F244D]">
                <span className="font-medium block">
                  {isFr
                    ? `Utiliser mon CV ouvert (« ${activeCv?.title || 'CV'} »)`
                    : `Use my open CV ("${activeCv?.title || 'CV'}")`}
                </span>
                <span className="text-[11px] text-slate-500">
                  {isFr
                    ? 'La lettre reprend automatiquement vos coordonnées et votre parcours.'
                    : 'The letter automatically matches your name, contact info, and real experience.'}
                </span>
              </span>
            </label>
          )}

          {error && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
              {error}
            </p>
          )}

          <div className="pt-1 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-blue-100 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {isFr ? 'Annuler' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm disabled:opacity-60 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{isFr ? 'Rédaction en cours...' : 'Writing your draft...'}</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {kind === 'letter'
                      ? isFr
                        ? 'Créer ma lettre'
                        : 'Create my letter'
                      : isFr
                      ? 'Créer mon CV'
                      : 'Create my CV'}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
