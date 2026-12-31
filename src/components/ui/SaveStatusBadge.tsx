import React from 'react';
import { AlertCircle, CheckCircle2, CloudOff, Loader2 } from 'lucide-react';
import { UILocale } from '../../types/cv';

export type SaveSyncState = 'saved' | 'saving' | 'offline' | 'error';

interface SaveStatusBadgeProps {
  state: SaveSyncState;
  locale: UILocale;
  onRetry?: () => void;
}

export const SaveStatusBadge: React.FC<SaveStatusBadgeProps> = ({
  state,
  locale,
  onRetry,
}) => {
  const isFr = locale === 'fr';

  if (state === 'saving') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[11px] font-bold text-blue-700 dark:text-blue-300">
        <Loader2 className="w-3 h-3 animate-spin" />
        <span>{isFr ? 'Enregistrement...' : 'Saving...'}</span>
      </span>
    );
  }

  if (state === 'offline') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-800 dark:text-amber-300">
        <CloudOff className="w-3 h-3" />
        <span>{isFr ? 'Brouillon local' : 'Local draft'}</span>
      </span>
    );
  }

  if (state === 'error') {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-[11px] font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100"
      >
        <AlertCircle className="w-3 h-3" />
        <span>{isFr ? 'Échec · Réessayer' : 'Sync failed · Retry'}</span>
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
      <CheckCircle2 className="w-3 h-3" />
      <span>{isFr ? 'Enregistré' : 'Saved'}</span>
    </span>
  );
};
