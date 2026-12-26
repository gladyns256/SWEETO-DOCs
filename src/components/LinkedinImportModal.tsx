import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { STRINGS } from '../data/i18n';
import { UILocale } from '../types/cv';

interface LinkedinImportModalProps {
  locale: UILocale;
  onClose: () => void;
  onImport: (rawText: string) => void;
}

export const LinkedinImportModal: React.FC<LinkedinImportModalProps> = ({
  locale,
  onClose,
  onImport,
}) => {
  const s = STRINGS[locale];
  const [text, setText] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="linkedin-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#0B2351]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-xl border border-blue-100 shadow-2xl w-full max-w-lg max-h-[85dvh] flex flex-col overflow-hidden"
      >
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-blue-100 bg-white">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-md bg-blue-600 text-white font-bold text-sm flex items-center justify-center tracking-tighter shrink-0">
              in
            </span>
            <h2 id="linkedin-modal-title" className="text-sm font-semibold text-[#0F244D]">
              {s.linkedinModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={locale === 'fr' ? 'Fermer' : 'Close'}
            className="w-8 h-8 rounded-lg border border-blue-100 bg-[#F5F8FF] text-[#0F244D] hover:bg-blue-100/80 flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3.5">
          <p className="text-xs text-slate-600 leading-relaxed">{s.linkedinModalDesc}</p>
          <textarea
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={s.linkedinPlaceholder}
            className="w-full bg-[#F5F8FF] border border-blue-100 rounded-lg p-3 text-sm text-[#0F244D] placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 resize-y"
          />
        </div>

        <div className="shrink-0 px-4 sm:px-5 py-3 bg-[#F5F8FF] border-t border-blue-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-[#0F244D] bg-white border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors"
          >
            {s.cancel}
          </button>
          <button
            type="button"
            disabled={!text.trim()}
            onClick={() => onImport(text)}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-40 transition-colors"
          >
            {s.applyImport}
          </button>
        </div>
      </div>
    </div>
  );
};

