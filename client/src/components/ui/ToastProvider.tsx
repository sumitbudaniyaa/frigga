import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ToastContext, type ToastItem, type ToastTone } from './ToastContext';

const TONE_BORDER_CLASSES: Record<ToastTone, string> = {
  success: 'border-l-success',
  error: 'border-l-danger',
  info: 'border-l-accent',
};

const AUTO_DISMISS_MS = 4000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);

      const timer = window.setTimeout(() => {
        dismiss(id);
      }, AUTO_DISMISS_MS);
      timersRef.current.set(id, timer);
    },
    [dismiss],
  );

  const value = useMemo(
    () => ({
      showToast,
      success: (message: string) => showToast(message, 'success'),
      error: (message: string) => showToast(message, 'error'),
      info: (message: string) => showToast(message, 'info'),
    }),
    [showToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed right-6 bottom-6 z-[80] flex max-w-[360px] flex-col gap-2"
        aria-live="polite"
        aria-atomic="false"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-md border-l-[3px] bg-page px-4 py-3 text-[13px] text-ink shadow-floating ${TONE_BORDER_CLASSES[item.tone]}`}
          >
            <div className="flex items-center gap-2">
              {item.tone === 'success' && (
                <CheckCircle2 size={16} className="shrink-0 text-success" aria-hidden="true" />
              )}
              {item.tone === 'error' && (
                <AlertCircle size={16} className="shrink-0 text-danger" aria-hidden="true" />
              )}
              {item.tone === 'info' && (
                <Info size={16} className="shrink-0 text-accent" aria-hidden="true" />
              )}
              <span>{item.message}</span>
            </div>
            <button
              type="button"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border-none bg-transparent text-ink-tertiary hover:bg-hover hover:text-ink"
              aria-label="Dismiss notification"
              onClick={() => dismiss(item.id)}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
