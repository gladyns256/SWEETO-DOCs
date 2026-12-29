import React, { useRef, useState } from 'react';
import {
  Check,
  FileUp,
  Globe,
  Loader2,
  Send,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { UILocale } from '../types/cv';
import {
  createBlockId,
  EditableAlign,
  EditableBlockType,
  EditableDocBlock,
  EditableDocument,
} from '../utils/documentEditor';

interface ChatTurn {
  role: 'user' | 'ai';
  text: string;
  checklist?: string[];
  applied?: boolean;
}

const DOC_CATEGORIES = [
  { id: 'visa-cover', fr: 'Lettre Visa / Voyage', en: 'Visa Cover Letter' },
  { id: 'visa-invitation', fr: 'Invitation & Hébergement', en: 'Visa Invitation' },
  { id: 'visa-sponsorship', fr: 'Prise en charge', en: 'Sponsorship Letter' },
  { id: 'employer-noc', fr: 'Attestation / NOC Employeur', en: 'Employer NOC' },
  { id: 'official-attestation', fr: 'Attestation sur l’honneur', en: 'Official Declaration' },
  { id: 'contract', fr: 'Contrat / Accord', en: 'Contract / Agreement' },
  { id: 'general', fr: 'Autre document', en: 'Custom Document' },
] as const;

export interface DocumentAICopilotPanelProps {
  locale: UILocale;
  doc: EditableDocument;
  initialTab?: 'copilot' | 'generate';
  onApplyDocument: (nextTitle: string, nextBlocks: EditableDocBlock[]) => void;
  onClose?: () => void;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const s = String(reader.result || '');
      const idx = s.indexOf(',');
      resolve(idx >= 0 ? s.slice(idx + 1) : s);
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

function normalizeAiBlocks(rawBlocks: unknown): EditableDocBlock[] {
  if (!Array.isArray(rawBlocks) || rawBlocks.length === 0) return [];
  const validTypes = new Set<EditableBlockType>(['heading', 'subheading', 'paragraph', 'bullet', 'divider']);
  const validAligns = new Set<EditableAlign>(['left', 'center', 'right']);
  return rawBlocks.map((b) => {
    const obj = (b && typeof b === 'object' ? b : {}) as Record<string, unknown>;
    const type = validTypes.has(obj.type as EditableBlockType)
      ? (obj.type as EditableBlockType)
      : 'paragraph';
    const align = validAligns.has(obj.align as EditableAlign)
      ? (obj.align as EditableAlign)
      : 'left';
    return {
      id: createBlockId(),
      type,
      text: typeof obj.text === 'string' ? obj.text : '',
      bold: Boolean(obj.bold ?? (type === 'heading' || type === 'subheading')),
      italic: Boolean(obj.italic),
      align,
    };
  });
}

export const DocumentAICopilotPanel: React.FC<DocumentAICopilotPanelProps> = ({
  locale,
  doc,
  initialTab = 'copilot',
  onApplyDocument,
  onClose,
}) => {
  const isFr = locale === 'fr';
  const [tab, setTab] = useState<'copilot' | 'generate'>(initialTab);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Copilot chat state
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<ChatTurn[]>([]);

  // Generate complete doc state
  const [category, setCategory] = useState<string>('visa-cover');
  const [facts, setFacts] = useState('');
  const [extraInstruction, setExtraInstruction] = useState('');
  const [refFile, setRefFile] = useState<File | null>(null);
  const [genSummary, setGenSummary] = useState<{ reply: string; checklist?: string[] } | null>(null);
  const refInputRef = useRef<HTMLInputElement | null>(null);

  const runCopilot = async (instructionText: string) => {
    const clean = instructionText.trim();
    if (!clean || busy) return;
    setError(null);
    setBusy(true);
    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setPrompt('');

    try {
      const res = await fetch('/api/ai/document-studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'edit',
          locale,
          instruction: clean,
          currentTitle: doc.title,
          currentBlocks: doc.blocks.map((b) => ({
            type: b.type,
            text: b.text,
            bold: b.bold,
            italic: b.italic,
            align: b.align,
          })),
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.result) {
        throw new Error(
          payload?.error ||
            (isFr ? 'Impossible de contacter l’assistant IA.' : 'Could not reach AI assistant.')
        );
      }

      const r = payload.result;
      const applied = Boolean(r.applyChanges);
      if (applied) {
        const nextBlocks = normalizeAiBlocks(r.blocks);
        if (nextBlocks.length > 0) {
          onApplyDocument(String(r.title || doc.title), nextBlocks);
        }
      }
      setMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          text: String(r.reply || (isFr ? 'Terminé.' : 'Done.')),
          checklist: Array.isArray(r.checklist) ? r.checklist.map(String) : undefined,
          applied,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI request failed.');
    } finally {
      setBusy(false);
    }
  };

  const runGenerateComplete = async () => {
    if ((!facts.trim() && !extraInstruction.trim() && !refFile) || busy) {
      setError(
        isFr
          ? 'Indiquez vos détails ou importez un fichier modèle pour que l’IA rédige le document.'
          : 'Add your facts/details or attach a reference file so AI can generate the document.'
      );
      return;
    }
    setError(null);
    setGenSummary(null);
    setBusy(true);

    try {
      let base64Data: string | undefined;
      let mimeType: string | undefined;
      let fileName: string | undefined;
      if (refFile) {
        base64Data = await fileToBase64(refFile);
        mimeType = refFile.type;
        fileName = refFile.name;
      }

      const res = await fetch('/api/ai/document-studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'generate',
          locale,
          docCategory: category,
          facts,
          instruction: extraInstruction,
          base64Data,
          mimeType,
          fileName,
        }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.result) {
        throw new Error(
          payload?.error ||
            (isFr ? 'Impossible de générer le document.' : 'Could not generate complete document.')
        );
      }
      const r = payload.result;
      const nextBlocks = normalizeAiBlocks(r.blocks);
      if (nextBlocks.length > 0) {
        onApplyDocument(String(r.title || doc.title), nextBlocks);
      }
      setGenSummary({
        reply: String(r.reply || (isFr ? 'Document complet généré.' : 'Complete document generated.')),
        checklist: Array.isArray(r.checklist) ? r.checklist.map(String) : undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setBusy(false);
    }
  };

  const quickPrompts = isFr
    ? [
        'Rends ce document plus formel pour une ambassade ou administration',
        'Corrige toutes les fautes d’orthographe et améliore le style',
        'Traduis tout ce document en anglais professionnel',
        'Quelles informations ou pièces justificatives manquent dans ce document ?',
      ]
    : [
        'Make this document formal and embassy-ready',
        'Fix grammar, clarity, and professional tone',
        'Translate the entire document into formal French',
        'Review this document — what details or attachments are missing?',
      ];

  return (
    <aside className="w-full lg:w-[360px] xl:w-[390px] shrink-0 border-l border-blue-100 bg-white flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-blue-100 bg-gradient-to-r from-[#071738] to-[#123B8A] text-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="w-4 h-4 text-sky-300 shrink-0" />
          <span className="text-xs font-extrabold tracking-tight truncate">
            {isFr ? 'Assistant IA · Éditeur & Visa' : 'AI Studio Copilot & Generator'}
          </span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center"
            aria-label="Close AI panel"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Mode Switch */}
      <div className="px-3.5 pt-3 pb-2 border-b border-slate-100 shrink-0">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('copilot')}
            className={`py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              tab === 'copilot' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isFr ? 'Demander à l’IA' : 'Ask AI'}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('generate')}
            className={`py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
              tab === 'generate' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>{isFr ? 'Tout faire (IA)' : 'Do It Completely'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mx-3.5 mt-2.5 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 shrink-0">
          {error}
        </div>
      )}

      {/* TAB 1: LIVE COPILOT */}
      {tab === 'copilot' ? (
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
            {messages.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isFr
                    ? 'Posez une question sur votre document ou demandez à l’IA de le modifier, traduire, remplir ou formaliser directement.'
                    : 'Ask a question about your document or tell AI to rewrite, translate, fill blanks, or formalize it directly.'}
                </p>
                <div className="space-y-1.5">
                  <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                    {isFr ? 'Actions rapides' : 'Quick actions'}
                  </div>
                  {quickPrompts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      disabled={busy}
                      onClick={() => void runCopilot(q)}
                      className="w-full text-left px-3 py-2 rounded-xl border border-blue-100 bg-[#F7FAFF] hover:bg-blue-50 text-xs font-semibold text-[#071738] transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#071738] text-white ml-6'
                      : 'bg-[#F4F8FF] border border-blue-100 text-slate-800 mr-2 space-y-2'
                  }`}
                >
                  <div>{m.text}</div>
                  {m.applied && (
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10.5px] font-bold">
                      <Check className="w-3 h-3" />
                      <span>{isFr ? 'Appliqué au document (Annuler dispo)' : 'Applied to document (Undo ready)'}</span>
                    </div>
                  )}
                  {m.checklist && m.checklist.length > 0 && (
                    <ul className="space-y-1 pt-1 border-t border-blue-200/60 text-[11px] text-slate-700 list-disc pl-4">
                      {m.checklist.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))
            )}
            {busy && (
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 px-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{isFr ? 'L’IA travaille sur votre document...' : 'AI is updating your document...'}</span>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runCopilot(prompt);
            }}
            className="p-3 border-t border-slate-200 bg-slate-50/70 flex items-end gap-2 shrink-0"
          >
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void runCopilot(prompt);
                }
              }}
              placeholder={
                isFr
                  ? 'Ex : Remplis la lettre avec mon voyage à Lyon du 5 au 18 août...'
                  : 'E.g., Fill in my trip to Paris Aug 5–18 and translate to French...'
              }
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <button
              type="submit"
              disabled={busy || !prompt.trim()}
              className="w-10 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white flex items-center justify-center shrink-0"
              aria-label="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        /* TAB 2: DO IT COMPLETELY */
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3.5">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
              {isFr ? 'Type de document' : 'Document Type'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {DOC_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors ${
                    category === c.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                  }`}
                >
                  {isFr ? c.fr : c.en}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
              {isFr ? 'Vos informations & faits nécessaires' : 'Provide your facts & details'}
            </label>
            <textarea
              rows={5}
              value={facts}
              onChange={(e) => setFacts(e.target.value)}
              placeholder={
                isFr
                  ? 'Ex : Nom complet, pays/ville, dates de voyage, hôtel ou hôte, emploi/revenus, objet précis, destinataire...'
                  : 'E.g., Full name, destination, travel dates, host/hotel, job & ties, sponsor info, recipient/embassy...'
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-slate-600 mb-1">
              {isFr ? 'Consignes particulières (optionnel)' : 'Extra instructions (optional)'}
            </label>
            <input
              type="text"
              value={extraInstruction}
              onChange={(e) => setExtraInstruction(e.target.value)}
              placeholder={
                isFr ? 'Ex : Rédiger en anglais, ton très formel, inclure liste de pièces' : 'E.g., Write in French, formal tone, include document checklist'
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800"
            />
          </div>

          <div>
            <input
              ref={refInputRef}
              type="file"
              accept="image/*,application/pdf,.pdf"
              className="hidden"
              onChange={(e) => setRefFile(e.target.files?.[0] || null)}
            />
            <button
              type="button"
              onClick={() => refInputRef.current?.click()}
              className="w-full px-3 py-2 rounded-xl border border-dashed border-blue-300 bg-blue-50/50 hover:bg-blue-50 text-xs font-bold text-blue-700 flex items-center justify-center gap-2"
            >
              <FileUp className="w-4 h-4" />
              <span className="truncate">
                {refFile
                  ? refFile.name
                  : isFr
                  ? 'Joindre une image ou PDF de référence (optionnel)'
                  : 'Attach reference image or PDF (optional)'}
              </span>
            </button>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void runGenerateComplete()}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-55 text-white text-xs font-extrabold shadow-sm flex items-center justify-center gap-2"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
            <span>
              {isFr ? 'Générer le document complet' : 'Generate Complete Document'}
            </span>
          </button>

          {genSummary && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 space-y-2 text-xs text-emerald-900">
              <div className="font-bold flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{genSummary.reply}</span>
              </div>
              {genSummary.checklist && genSummary.checklist.length > 0 && (
                <div className="pt-1 border-t border-emerald-200/80">
                  <div className="text-[10.5px] font-extrabold uppercase text-emerald-700 mb-1">
                    {isFr ? 'À vérifier / compléter :' : 'Items to verify / fill:'}
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                    {genSummary.checklist.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 text-[10.5px] text-slate-500 flex items-start gap-2">
            <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
            <span>
              {isFr
                ? 'Après génération, vous pouvez modifier chaque bloc manuellement, ajouter votre signature et exporter en Word (.docx) ou PDF.'
                : 'After generation, edit any block manually, add your signature, and export to Word (.docx) or PDF.'}
            </span>
          </div>
        </div>
      )}
    </aside>
  );
};
