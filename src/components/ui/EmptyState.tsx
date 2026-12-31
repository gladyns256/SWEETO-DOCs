import React from 'react';

interface EmptyStateProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}) => {
  return (
    <div className="rounded-2xl border-2 border-dashed border-blue-200/80 dark:border-slate-700 bg-white dark:bg-slate-900/70 px-6 py-10 sm:py-14 text-center flex flex-col items-center justify-center max-w-2xl mx-auto">
      <span className="w-12 h-12 rounded-2xl bg-[#EEF4FF] dark:bg-slate-800 text-blue-600 dark:text-sky-400 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6" />
      </span>
      <h3 className="text-base sm:text-lg font-extrabold text-[#071738] dark:text-white">
        {title}
      </h3>
      <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md leading-relaxed">
        {description}
      </p>
      {(actionLabel || secondaryLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="h-10 px-5 rounded-full bg-[#071738] dark:bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
            >
              {actionLabel}
            </button>
          )}
          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="h-10 px-5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[#071738] dark:text-slate-200 text-xs font-bold transition-colors"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
