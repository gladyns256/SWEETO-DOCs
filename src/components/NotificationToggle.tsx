import React, { useEffect, useRef, useState } from 'react';
import { Bell, BellOff, CheckCheck, CircleAlert, Info, Trash2 } from 'lucide-react';
import { UILocale } from '../types/cv';

export interface AppNotificationItem {
  id: string;
  message: string;
  tone: 'neutral' | 'error';
  createdAt: string;
  read: boolean;
}

interface NotificationToggleProps {
  locale: UILocale;
  enabled: boolean;
  notifications: AppNotificationItem[];
  onToggleEnabled: () => void;
  onMarkRead?: (id: string) => void;
  onMarkAllRead?: () => void;
  onClearAll?: () => void;
  compact?: boolean;
}

function formatNotificationTime(iso: string, isFr: boolean): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return isFr ? 'À l’instant' : 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return isFr ? `Il y a ${diffMin} min` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return isFr ? `Il y a ${diffHr} h` : `${diffHr}h ago`;
  return new Date(ts).toLocaleDateString(isFr ? 'fr-FR' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export const NotificationToggle: React.FC<NotificationToggleProps> = ({
  locale,
  enabled,
  notifications,
  onToggleEnabled,
  onMarkRead,
  onMarkAllRead,
  onClearAll,
  compact = false,
}) => {
  const isFr = locale === 'fr';
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const unreadCount = enabled ? notifications.filter((n) => !n.read).length : 0;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const btnLabel = enabled
    ? unreadCount > 0
      ? isFr
        ? `Notifications (${unreadCount} non lues)`
        : `Notifications (${unreadCount} unread)`
      : isFr
      ? 'Notifications activées'
      : 'Notifications on'
    : isFr
    ? 'Notifications désactivées'
    : 'Notifications off';

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title={btnLabel}
        aria-label={btnLabel}
        aria-expanded={open}
        className={`relative flex items-center justify-center rounded-full sm:rounded-md border transition-colors shrink-0 ${
          compact ? 'w-8 h-8 sm:w-9 sm:h-9' : 'w-9 h-9 sm:w-10 sm:h-10'
        } ${
          open
            ? 'border-blue-400 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/70 dark:text-sky-300'
            : enabled
            ? 'border-blue-100 bg-white text-slate-700 hover:text-blue-700 hover:border-blue-300 hover:bg-blue-50/70 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 dark:hover:text-sky-300'
            : 'border-slate-200 bg-slate-50 text-slate-400 hover:text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-500 dark:hover:text-slate-300'
        }`}
      >
        {enabled ? <Bell className="w-[18px] h-[18px]" /> : <BellOff className="w-[18px] h-[18px]" />}
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold leading-none flex items-center justify-center ring-2 ring-white dark:ring-slate-900 tabular-nums"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={isFr ? 'Panneau des notifications' : 'Notifications panel'}
          className="fixed top-[60px] right-3 sm:absolute sm:top-12 sm:right-0 z-50 w-[min(21rem,calc(100vw-1.5rem))] bg-white dark:bg-slate-900 border border-blue-100 dark:border-slate-700 rounded-xl shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100"
        >
          {/* Header with On / Off Switch */}
          <div className="px-3.5 py-3 bg-[#F5F8FF] dark:bg-slate-800/90 border-b border-blue-100 dark:border-slate-700 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#0F244D] dark:text-white flex items-center gap-1.5">
                <span>{isFr ? 'Notifications' : 'Notifications'}</span>
                {unreadCount > 0 && (
                  <span className="text-[10px] font-mono font-semibold text-blue-700 dark:text-sky-400">
                    ({unreadCount})
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {enabled
                  ? isFr
                    ? 'Alertes activées'
                    : 'Alerts are on'
                  : isFr
                  ? 'Alertes en pause'
                  : 'Alerts are paused'}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label={
                isFr
                  ? 'Activer ou désactiver les notifications'
                  : 'Toggle notifications'
              }
              onClick={onToggleEnabled}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                enabled
                  ? 'bg-blue-600 border-blue-600'
                  : 'bg-slate-200 border-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
                  enabled ? 'translate-x-[22px]' : 'translate-x-[3px]'
                }`}
              />
            </button>
          </div>

          {/* Body */}
          {!enabled ? (
            <div className="px-4 py-6 text-center space-y-1.5">
              <BellOff className="w-5 h-5 text-slate-400 mx-auto" />
              <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                {isFr ? 'Notifications désactivées' : 'Notifications muted'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {isFr
                  ? 'Activez l’interrupteur ci-dessus pour recevoir vos alertes de sauvegarde, d’export et de compte.'
                  : 'Turn on the switch above to see save, export, plan, and account alerts.'}
              </p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="px-4 py-6 text-center space-y-1.5">
              <Bell className="w-5 h-5 text-blue-300 dark:text-sky-400 mx-auto" />
              <p className="text-xs font-medium text-[#0F244D] dark:text-white">
                {isFr ? 'Aucune notification' : 'You’re all caught up'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isFr
                  ? 'Vos alertes récentes apparaîtront ici.'
                  : 'Recent activity updates will appear here.'}
              </p>
            </div>
          ) : (
            <ul className="max-h-72 overflow-y-auto divide-y divide-blue-50 dark:divide-slate-800">
              {notifications.map((item) => {
                const isError = item.tone === 'error';
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onMarkRead?.(item.id)}
                      className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors hover:bg-blue-50/60 dark:hover:bg-slate-800/80 ${
                        item.read ? 'bg-white dark:bg-slate-900' : 'bg-[#F5F8FF]/80 dark:bg-blue-950/35'
                      }`}
                    >
                      <span className="mt-0.5 shrink-0">
                        {isError ? (
                          <CircleAlert className="w-3.5 h-3.5 text-rose-600" />
                        ) : (
                          <Info className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-[11.5px] leading-snug ${
                            item.read
                              ? 'text-slate-600 dark:text-slate-400'
                              : 'text-[#0F244D] dark:text-slate-100 font-medium'
                          }`}
                        >
                          {item.message}
                        </p>
                        <span className="block text-[10px] text-slate-400 mt-1">
                          {formatNotificationTime(item.createdAt, isFr)}
                        </span>
                      </div>
                      {!item.read && (
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0"
                        />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Footer Actions */}
          {enabled && notifications.length > 0 && (
            <div className="px-3.5 py-2 bg-[#F5F8FF] dark:bg-slate-800/90 border-t border-blue-100 dark:border-slate-700 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onMarkAllRead}
                disabled={unreadCount === 0}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-sky-400 hover:text-blue-900 dark:hover:text-sky-300 disabled:text-slate-400 dark:disabled:text-slate-600 disabled:cursor-default transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{isFr ? 'Tout lire' : 'Mark all read'}</span>
              </button>
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isFr ? 'Effacer' : 'Clear'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
