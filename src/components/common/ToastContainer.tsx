import React from 'react';
import { X, CheckCircle2, AlertTriangle, Info, XCircle } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';

export const ToastContainer: React.FC = () => {
  const toasts = useNexoStore((s) => s.toasts);
  const dismissToast = useNexoStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed top-20 right-4 z-[90] flex flex-col gap-2 w-[340px] max-w-[calc(100vw-2rem)]"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
          ) : t.type === 'error' ? (
            <XCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
          ) : t.type === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-[#155EEF] shrink-0 mt-0.5" />
          );
        return (
          <div
            key={t.id}
            className="flex items-start gap-2.5 p-3.5 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-700 rounded-lg shadow-sm"
          >
            {icon}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[#101828] dark:text-white leading-snug">{t.title}</p>
              {t.message && <p className="text-xs text-[#667085] dark:text-slate-400 mt-0.5">{t.message}</p>}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-[#667085] hover:text-[#101828] dark:hover:text-white p-0.5 shrink-0"
              aria-label="Đóng thông báo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
