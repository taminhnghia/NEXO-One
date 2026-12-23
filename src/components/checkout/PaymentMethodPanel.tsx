import React, { useEffect, useState } from 'react';
import { AlertTriangle, Check, Copy, RefreshCw, ShieldCheck } from 'lucide-react';
import { PAYMENT_I18N, type PaymentLocale, type ProviderStatus } from '../../data/paymentCore';

interface ProviderSummary {
  providerId: string;
  displayName: string;
  priority: string;
  status: ProviderStatus;
  capabilities: {
    supportedCurrencies: readonly string[];
    verifyWebhook: boolean;
  };
  merchantNotesVi: string;
}

interface PaymentMethodPanelProps {
  currency?: string;
  contractTotal?: number;
  dueNow?: number;
  referenceCode?: string;
  expiresAtIso?: string;
}

/**
 * Upgraded Checkout Payment Panel (V3.9.5 Mega Prompt 18 §10)
 * - Displays only server-reported payment provider availability.
 * - Never fakes successful payments or marks browser redirects as PAID.
 * - Includes VI/EN/ZH/JA localization, copy reference, and manual refresh without polling loops.
 */
export const PaymentMethodPanel: React.FC<PaymentMethodPanelProps> = ({
  currency = 'VND',
  contractTotal,
  dueNow,
  referenceCode,
  expiresAtIso,
}) => {
  const [locale, setLocale] = useState<PaymentLocale>('vi');
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const t = PAYMENT_I18N[locale];

  const loadProviders = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ops?action=payment_providers', { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as { providers?: ProviderSummary[] };
        setProviders(json.providers || []);
      }
    } catch {
      // Keep honest empty state
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProviders().catch(() => {});
  }, []);

  const available = providers.filter(
    (p) =>
      (p.status === 'CONFIGURED' || p.status === 'SANDBOX_VERIFIED' || p.status === 'LIVE_VERIFIED') &&
      p.capabilities.supportedCurrencies.includes(currency.toUpperCase())
  );

  const handleCopy = () => {
    if (!referenceCode || typeof navigator === 'undefined') return;
    navigator.clipboard?.writeText(referenceCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#081B33] dark:text-white inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#155EEF]" /> {t.title}
          </h3>
          <p className="text-[11px] text-[#667085]">{t.subtitle}</p>
        </div>
        <select
          value={locale}
          onChange={(e) => setLocale(e.target.value as PaymentLocale)}
          className="text-[11px] border border-[#D0D5DD] dark:border-slate-700 rounded px-2 py-1 bg-white dark:bg-slate-900"
          aria-label="Checkout payment language"
        >
          <option value="vi">VI</option>
          <option value="en">EN</option>
          <option value="zh">ZH</option>
          <option value="ja">JA</option>
        </select>
      </div>

      <div className="p-2.5 bg-amber-50 border border-amber-200 rounded text-[11px] text-[#92400E] flex items-start gap-2">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>{t.precommercialNotice}</span>
      </div>

      {(contractTotal !== undefined || dueNow !== undefined) && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
          {contractTotal !== undefined && (
            <div className="border border-[#E4E7EC] dark:border-slate-800 rounded p-2">
              <p className="text-[10px] text-[#667085]">{t.contractValue}</p>
              <p className="font-mono font-bold text-[#081B33] dark:text-white">
                {contractTotal.toLocaleString('vi-VN')} {currency}
              </p>
            </div>
          )}
          {dueNow !== undefined && (
            <div className="border border-[#E4E7EC] dark:border-slate-800 rounded p-2">
              <p className="text-[10px] text-[#667085]">{t.dueNow}</p>
              <p className="font-mono font-bold text-[#155EEF]">
                {dueNow.toLocaleString('vi-VN')} {currency}
              </p>
            </div>
          )}
          {contractTotal !== undefined && dueNow !== undefined && (
            <div className="border border-[#E4E7EC] dark:border-slate-800 rounded p-2">
              <p className="text-[10px] text-[#667085]">{t.remainingBalance}</p>
              <p className="font-mono font-bold text-[#081B33] dark:text-white">
                {Math.max(0, contractTotal - dueNow).toLocaleString('vi-VN')} {currency}
              </p>
            </div>
          )}
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-[#101828] dark:text-white">{t.paymentMethods}</p>
          <button
            type="button"
            onClick={loadProviders}
            disabled={loading}
            className="text-[11px] font-semibold text-[#155EEF] inline-flex items-center gap-1"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} /> {t.refreshStatus}
          </button>
        </div>
        {available.length === 0 ? (
          <p className="text-xs text-[#667085] p-3 bg-[#F7F9FC] dark:bg-slate-800 rounded border border-[#E4E7EC] dark:border-slate-700">
            {t.noAvailableMethods}
          </p>
        ) : (
          <div className="space-y-1.5">
            {available.map((p) => (
              <div key={p.providerId} className="p-2.5 border border-[#E4E7EC] dark:border-slate-800 rounded text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#101828] dark:text-white">{p.displayName}</span>
                  <span className="font-mono text-[10px] text-[#D97706]">{p.status}</span>
                </div>
                <p className="text-[11px] text-[#667085] mt-0.5">{p.merchantNotesVi}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {referenceCode && (
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[#F7F9FC] dark:bg-slate-800 rounded border border-[#E4E7EC] dark:border-slate-700 text-xs">
          <div>
            <span className="font-mono font-bold text-[#081B33] dark:text-white">{referenceCode}</span>
            {expiresAtIso && (
              <span className="ml-2 text-[10px] text-[#667085]">
                {t.expiresIn}: {new Date(expiresAtIso).toLocaleString('vi-VN')}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#155EEF]"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? t.copied : t.copyReference}
          </button>
        </div>
      )}

      <div className="text-[10px] text-[#667085] space-y-0.5 border-t border-[#E4E7EC] dark:border-slate-800 pt-2">
        <p>• {t.qrInstructionWarning}</p>
        <p>• {t.internalDocWarning}</p>
      </div>
    </div>
  );
};
