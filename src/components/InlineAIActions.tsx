import React, { useState } from 'react';
import {
  CheckCheck,
  Languages,
  Loader2,
  Minimize2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { UILocale } from '../types/cv';
import {
  AIFieldType,
  AIRewriteAction,
  rewriteTextWithAI,
} from '../utils/aiClient';

interface InlineAIActionsProps {
  fieldType: AIFieldType;
  text: string;
  context?: string;
  locale: UILocale;
  showTranslate?: boolean;
  onApply: (nextText: string) => void;
  onError?: (msg: string) => void;
}

export const InlineAIActions: React.FC<InlineAIActionsProps> = ({
  fieldType,
  text,
  context,
  locale,
  showTranslate = true,
  onApply,
  onError,
}) => {
  const isFr = locale === 'fr';
  const [busyAction, setBusyAction] = useState<AIRewriteAction | null>(null);
  const hasText = Boolean(text.trim());

  const runAction = async (action: AIRewriteAction) => {
    if (busyAction) return;
    if (action !== 'write' && !hasText) return;
    setBusyAction(action);
    try {
      const targetLocale: UILocale =
        action === 'translate' ? (isFr ? 'en' : 'fr') : locale;
      const updated = await rewriteTextWithAI({
        action,
        fieldType,
        text,
        context,
        locale: targetLocale,
      });
      if (updated) {
        onApply(updated);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : isFr
          ? 'Impossible de modifier le texte.'
          : 'Could not update the text.';
      onError?.(msg);
    } finally {
      setBusyAction(null);
    }
  };

  const baseBtn =
    'inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border border-blue-100 bg-[#F5F8FF] text-[#0F244D] hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap';

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        disabled={busyAction !== null}
        onClick={() => runAction('write')}
        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap"
      >
        {busyAction === 'write' ? (
          <Loader2 className="w-3 h-3 animate-spin" />
        ) : (
          <Sparkles className="w-3 h-3" />
        )}
        <span>{isFr ? 'Rédiger' : 'Write for me'}</span>
      </button>

      <button
        type="button"
        disabled={busyAction !== null || !hasText}
        onClick={() => runAction('grammar')}
        className={baseBtn}
      >
        {busyAction === 'grammar' ? (
          <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
        ) : (
          <CheckCheck className="w-3 h-3 text-blue-600" />
        )}
        <span>{isFr ? 'Corriger' : 'Fix grammar'}</span>
      </button>

      <button
        type="button"
        disabled={busyAction !== null || !hasText}
        onClick={() => runAction('improve')}
        className={baseBtn}
      >
        {busyAction === 'improve' ? (
          <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
        ) : (
          <Wand2 className="w-3 h-3 text-blue-600" />
        )}
        <span>{isFr ? 'Plus clair' : 'Make clearer'}</span>
      </button>

      <button
        type="button"
        disabled={busyAction !== null || !hasText}
        onClick={() => runAction('shorter')}
        className={baseBtn}
      >
        {busyAction === 'shorter' ? (
          <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
        ) : (
          <Minimize2 className="w-3 h-3 text-blue-600" />
        )}
        <span>{isFr ? 'Plus court' : 'Shorter'}</span>
      </button>

      {showTranslate && (
        <button
          type="button"
          disabled={busyAction !== null || !hasText}
          onClick={() => runAction('translate')}
          className={baseBtn}
        >
          {busyAction === 'translate' ? (
            <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
          ) : (
            <Languages className="w-3 h-3 text-blue-600" />
          )}
          <span>{isFr ? '→ EN' : '→ FR'}</span>
        </button>
      )}
    </div>
  );
};
