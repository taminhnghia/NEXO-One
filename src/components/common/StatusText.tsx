import React from 'react';
import { CheckCircle2, AlertCircle, Clock, XCircle, Info } from 'lucide-react';

interface StatusTextProps {
  status: string;
  label?: string;
}

/**
 * Clean unboxed semantic text with icon + explicit label (no pill capsules, no hue-only signaling).
 */
export const StatusText: React.FC<StatusTextProps> = ({ status, label }) => {
  const s = (status || '').toLowerCase();
  const display = label || status;

  if (
    s.includes('active') ||
    s.includes('paid') ||
    s.includes('completed') ||
    s.includes('approved') ||
    s.includes('resolved') ||
    s.includes('won') ||
    s.includes('published') ||
    s.includes('converted') ||
    s.includes('available')
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16A34A] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        <span>{display}</span>
      </span>
    );
  }

  if (
    s.includes('pending') ||
    s.includes('waiting') ||
    s.includes('review') ||
    s.includes('progress') ||
    s.includes('expiring') ||
    s.includes('beta') ||
    s.includes('soon') ||
    s.includes('revision') ||
    s.includes('grace') ||
    s.includes('trial') ||
    s.includes('past due')
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D97706] whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>{display}</span>
      </span>
    );
  }

  if (
    s.includes('failed') ||
    s.includes('cancelled') ||
    s.includes('rejected') ||
    s.includes('expired') ||
    s.includes('suspended') ||
    s.includes('reversed') ||
    s.includes('lost') ||
    s.includes('overdue') ||
    s.includes('critical') ||
    s.includes('urgent')
  ) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DC2626] whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{display}</span>
      </span>
    );
  }

  if (s.includes('open') || s.includes('new') || s.includes('sent') || s.includes('planned')) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#155EEF] dark:text-[#60A5FA] whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{display}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#667085] dark:text-slate-400 whitespace-nowrap">
      <Info className="w-3.5 h-3.5 shrink-0" />
      <span>{display}</span>
    </span>
  );
};
