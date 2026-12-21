import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  danger = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  return (
    <div className="no-print fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-700 rounded-lg p-6">
        <div className="flex items-start gap-3">
          {danger && <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />}
          <div>
            <h3 className="text-base font-semibold text-[#101828] dark:text-white">{title}</h3>
            <p className="mt-1.5 text-sm text-[#344054] dark:text-slate-300 leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-[#344054] dark:text-slate-200 bg-white dark:bg-slate-800 border border-[#E4E7EC] dark:border-slate-700 rounded-md hover:bg-[#F7F9FC] dark:hover:bg-slate-700 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium text-white rounded-md transition-colors ${
              danger ? 'bg-[#DC2626] hover:bg-red-700' : 'bg-[#155EEF] hover:bg-[#2970FF]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
