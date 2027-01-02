import React, { useEffect, useRef, useState } from 'react';
import {
  ClipboardCheck,
  Loader2,
  MessageCircleQuestion,
  Send,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { CoverLetterDocument, CVDocument, UILocale } from '../types/cv';
import { AIChatMessage, askAssistantWithAI } from '../utils/aiClient';

interface AIAssistantDrawerProps {
  locale: UILocale;
  view: string;
  cvDoc: CVDocument;
  letterDoc: CoverLetterDocument;
  onOpenDraftModal: (kind: 'cv' | 'letter') => void;
  onOpenReviewModal: (tab: 'review' | 'tailor') => void;
}

const QUICK_QUESTIONS = {
  en: [
    'What should I write in Profile?',
    'How do I make my CV fit one page?',
    'What skills should I list?',
    'How do I start a cover letter?',
  ],
  fr: [
    'Que mettre dans le Profil ?',
    'Comment faire tenir mon CV sur 1 page ?',
    'Quelles compétences ajouter ?',
    'Comment commencer une lettre ?',
  ],
};

export const AIAssistantDrawer: React.FC<AIAssistantDrawerProps> = ({
  locale,
  view,
  cvDoc,
  letterDoc,
  onOpenDraftModal,
  onOpenReviewModal,
}) => {
  const isFr = locale === 'fr';
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<AIChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: isFr
        ? 'Bonjour ! Je peux vous expliquer chaque rubrique, améliorer vos phrases ou créer votre CV et lettre à partir de quelques mots.'
        : 'Hi! I can explain any section, help polish your wording, or draft a CV or cover letter from a short note.',
    },
  ]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [
          {
            id: 'welcome',
            role: 'assistant',
            content: isFr
              ? 'Bonjour ! Je peux vous expliquer chaque rubrique, améliorer vos phrases ou créer votre CV et lettre à partir de quelques mots.'
              : 'Hi! I can explain any section, help polish your wording, or draft a CV or cover letter from a short note.',
          },
        ];
      }
      return prev;
    });
  }, [isFr]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending) return;

    const userMsg: AIChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const reply = await askAssistantWithAI({
        message: text,
        history: nextHistory
          .filter((m) => m.id !== 'welcome')
          .map((m) => ({ role: m.role, content: m.content })),
        locale,
        view,
        cvDoc,
        letterDoc,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: reply,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          content:
            err instanceof Error
              ? err.message
              : isFr
              ? 'Désolé, une erreur est survenue. Réessayez.'
              : 'Sorry, something went wrong. Please try again.',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (
    view === 'auth' ||
    view === 'editor' ||
    view === 'preview' ||
    view === 'letter-editor' ||
    view === 'letter-preview' ||
    view === 'documents' ||
    view === 'letters' ||
    view === 'library' ||
    view === 'templates' ||
    view === 'profile'
  ) {
    return null;
  }

  return (
    <div className="no-print">
      {/* Floating launcher button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={isFr ? 'Ouvrir l’assistant d’aide' : 'Open help assistant'}
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-lg shadow-blue-600/25 border border-blue-500 transition-all duration-200 hover:-translate-y-0.5"
        >
          <MessageCircleQuestion className="w-4 h-4" />
          <span className="hidden sm:inline">{isFr ? 'Besoin d’aide ?' : 'Need help?'}</span>
        </button>
      )}

      {/* Slide-over helper panel */}
      {open && (
        <div
          role="dialog"
          aria-label={isFr ? 'Assistant SWEETO DOCs' : 'SWEETO DOCs Helper'}
          className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-[360px] h-[520px] max-h-[calc(100vh-5rem)] bg-white text-[#0F244D] [color-scheme:light] rounded-2xl border border-blue-200 shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="px-4 py-3 bg-[#0F244D] text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">
                  {isFr ? 'Guide de rédaction' : 'Document Helper'}
                </p>
                <p className="text-[10px] text-blue-200 truncate">
                  {isFr ? 'Posez une question simple' : 'Ask anything in plain words'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={isFr ? 'Fermer' : 'Close'}
              className="w-7 h-7 rounded-md flex items-center justify-center text-blue-100 hover:bg-white/10 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Quick shortcut bar */}
          <div className="px-3 py-2 bg-[#F5F8FF] border-b border-blue-100 flex flex-wrap gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenDraftModal(view === 'letter-editor' || view === 'letter-preview' ? 'letter' : 'cv');
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-blue-200 text-[11px] font-medium text-blue-700 hover:bg-blue-50"
            >
              <Sparkles className="w-3 h-3" />
              <span>{isFr ? 'Créer d’une note' : 'Create from note'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenReviewModal('review');
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-blue-200 text-[11px] font-medium text-[#0F244D] hover:bg-blue-50"
            >
              <ClipboardCheck className="w-3 h-3 text-blue-600" />
              <span>{isFr ? 'Vérifier' : 'Check doc'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenReviewModal('tailor');
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-blue-200 text-[11px] font-medium text-[#0F244D] hover:bg-blue-50"
            >
              <Target className="w-3 h-3 text-blue-600" />
              <span>{isFr ? 'Adapter offre' : 'Match job'}</span>
            </button>
          </div>

          {/* Chat messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white'
                      : 'bg-[#F5F8FF] text-[#0F244D] border border-blue-100'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs bg-[#F5F8FF] text-slate-600 border border-blue-100">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                  <span>{isFr ? 'Je réfléchis...' : 'Thinking...'}</span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick prompts */}
          {messages.length <= 2 && (
            <div className="px-3 pb-2 flex flex-wrap gap-1.5 shrink-0">
              {QUICK_QUESTIONS[locale].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="px-2 py-1 rounded-md border border-blue-100 bg-white text-[10.5px] text-slate-600 hover:border-blue-400 hover:text-blue-700 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 border-t border-blue-100 bg-white flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isFr ? 'Posez votre question...' : 'Ask a simple question...'}
              className="flex-1 bg-[#F5F8FF] border border-blue-100 rounded-lg px-3 py-2 text-xs text-[#0F244D] placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label={isFr ? 'Envoyer' : 'Send'}
              className="w-8 h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shrink-0 disabled:opacity-45"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
