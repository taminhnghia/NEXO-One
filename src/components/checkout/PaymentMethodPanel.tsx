import React, { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { AlertTriangle, Check, Copy, Download, RefreshCw, ShieldCheck } from 'lucide-react';
import { PAYMENT_I18N, type PaymentLocale, type ProviderStatus } from '../../data/paymentCore';

interface ProviderSummary {
  providerId: string;
  displayName: string;
  priority: string;
  adapterStatus: string;
  status: ProviderStatus;
  eligibleForCheckout?: boolean;
  capabilities: {
    supportedCurrencies: readonly string[];
    verifyWebhook: boolean;
  };
  merchantNotesVi: string;
}

interface PaymentMethodPanelProps {
  currency?: string;
  environment?: 'mock' | 'sandbox' | 'live';
  contractTotal?: number;
  dueNow?: number;
  referenceCode?: string;
  bankAccountNumber?: string;
  bankName?: string;
  qrPayload?: string;
  expiresAtIso?: string;
  obligations?: Array<{ id: string; label: string; amount: number }>;
  selectedObligationId?: string;
  onSelectObligation?: (id: string) => void;
  onRefreshStatus?: () => void;
}

/**
 * Upgraded Checkout Payment Panel (V3.9.9 Mega Prompt 22)
 * - Uses installed `qrcode` library for real scannable QR rendering & PNG download.
 * - Hides disabled/scaffolded providers and ineligible methods.
 * - Honest clipboard copy status reporting (never falsely shows "Copied" on failure).
 * - Never fakes successful payments or marks browser redirects as PAID.
 */
export const PaymentMethodPanel: React.FC<PaymentMethodPanelProps> = ({
  currency = 'VND',
  environment = 'mock',
  contractTotal,
  dueNow,
  referenceCode,
  bankAccountNumber,
  bankName,
  qrPayload,
  expiresAtIso,
  obligations,
  selectedObligationId,
  onSelectObligation,
  onRefreshStatus,
}) => {
  const [locale, setLocale] = useState<PaymentLocale>('vi');
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const t = PAYMENT_I18N[locale];

  const loadProviders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/ops?action=payment_eligibility&currency=${encodeURIComponent(currency)}&env=${encodeURIComponent(environment)}`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const json = (await res.json()) as { data?: { methods?: ProviderSummary[] }; methods?: ProviderSummary[] };
        setProviders(json?.data?.methods || json?.methods || []);
      }
    } catch {
      // Keep honest empty state
    } finally {
      setLoading(false);
    }
  }, [currency, environment]);

  useEffect(() => {
    loadProviders().catch(() => {});
  }, [loadProviders]);

  useEffect(() => {
    let active = true;
    if (!qrPayload) {
      setQrDataUrl(null);
      setQrError(null);
      return;
    }
    QRCode.toDataURL(qrPayload, { width: 220, margin: 2, errorCorrectionLevel: 'M' })
      .then((url) => {
        if (active) {
          setQrDataUrl(url);
          setQrError(null);
        }
      })
      .catch(() => {
        if (active) {
          setQrDataUrl(null);
          setQrError('Không tạo được ảnh mã QR hợp lệ.');
        }
      });
    return () => {
      active = false;
    };
  }, [qrPayload]);

  // Only show eligible active adapters (never scaffolded disabled providers)
  const available = providers.filter(
    (p) =>
      p.adapterStatus !== 'SCAFFOLDED_DISABLED' &&
      p.status !== 'DISABLED' &&
      p.eligibleForCheckout !== false &&
      p.capabilities.supportedCurrencies.includes(currency.toUpperCase())
  );

  const handleCopy = async (field: string, value: string | undefined) => {
    setCopyError(null);
    if (!value || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      setCopyError('Trình duyệt không hỗ trợ sao chép tự động.');
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      setCopyError('Không thể sao chép vào clipboard. Vui lòng chọn và sao chép thủ công.');
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `nexo-qr-${referenceCode || 'payment'}.png`;
    link.click();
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
        <span>
          {t.precommercialNotice} {environment !== 'live' ? '(Môi trường thử nghiệm — KHÔNG thu tiền thật)' : ''}
        </span>
      </div>

      {obligations && obligations.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[#101828] dark:text-white">Nghĩa vụ thanh toán hợp lệ</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {obligations.map((ob) => (
              <button
                key={ob.id}
                type="button"
                onClick={() => onSelectObligation?.(ob.id)}
                className={`text-left p-2.5 rounded border text-xs transition-colors ${
                  selectedObligationId === ob.id
                    ? 'border-[#155EEF] bg-[#EFF4FF]'
                    : 'border-[#E4E7EC] dark:border-slate-700'
                }`}
              >
                <p className="font-semibold text-[#081B33] dark:text-white">{ob.label}</p>
                <p className="font-mono text-[#155EEF] font-bold">
                  {ob.amount.toLocaleString('vi-VN')} {currency}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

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
            onClick={() => {
              loadProviders().catch(() => {});
              onRefreshStatus?.();
            }}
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
                  <span className="font-mono text-[10px] text-[#155EEF]">{p.status}</span>
                </div>
                <p className="text-[11px] text-[#667085] mt-0.5">{p.merchantNotesVi}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {(qrDataUrl || qrError) && (
        <div className="flex flex-col sm:flex-row items-center gap-4 p-3 bg-[#F7F9FC] dark:bg-slate-800 rounded border border-[#E4E7EC] dark:border-slate-700">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="VietQR thanh toán" className="w-[180px] h-[180px] rounded bg-white p-1 border" />
          ) : (
            <p className="text-xs text-[#DC2626]">{qrError}</p>
          )}
          <div className="space-y-2 text-xs flex-1">
            <p className="font-semibold text-[#081B33] dark:text-white">Mã QR chuyển khoản (VietQR)</p>
            <p className="text-[11px] text-[#667085]">
              {environment !== 'live' ? 'MOCK_VERIFIED — Chỉ dùng để kiểm thử, không chuyển tiền thật.' : t.qrInstructionWarning}
            </p>
            {qrDataUrl && (
              <button
                type="button"
                onClick={handleDownloadQr}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#081B33] text-white font-semibold text-[11px]"
              >
                <Download className="w-3.5 h-3.5" /> Tải ảnh QR (PNG)
              </button>
            )}
          </div>
        </div>
      )}

      {(referenceCode || bankAccountNumber || dueNow !== undefined) && (
        <div className="p-3 bg-[#F7F9FC] dark:bg-slate-800 rounded border border-[#E4E7EC] dark:border-slate-700 text-xs space-y-2">
          {bankAccountNumber && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#667085]">Tài khoản {bankName ? `(${bankName})` : ''}</span>
              <button
                type="button"
                onClick={() => handleCopy('bank', bankAccountNumber)}
                className="inline-flex items-center gap-1 font-mono font-bold text-[#081B33] dark:text-white"
              >
                {bankAccountNumber}
                {copiedField === 'bank' ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5 text-[#155EEF]" />}
              </button>
            </div>
          )}
          {dueNow !== undefined && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#667085]">Số tiền</span>
              <button
                type="button"
                onClick={() => handleCopy('amount', String(dueNow))}
                className="inline-flex items-center gap-1 font-mono font-bold text-[#155EEF]"
              >
                {dueNow.toLocaleString('vi-VN')} {currency}
                {copiedField === 'amount' ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
          {referenceCode && (
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[#667085] mr-2">Nội dung CK:</span>
                <span className="font-mono font-bold text-[#081B33] dark:text-white">{referenceCode}</span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('ref', referenceCode)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#155EEF]"
              >
                {copiedField === 'ref' ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedField === 'ref' ? t.copied : t.copyReference}
              </button>
            </div>
          )}
          {expiresAtIso && (
            <p className="text-[10px] text-[#667085]">
              {t.expiresIn}: {new Date(expiresAtIso).toLocaleString('vi-VN')}
            </p>
          )}
          {copyError && <p className="text-[10px] text-[#DC2626]">{copyError}</p>}
        </div>
      )}

      <div className="text-[10px] text-[#667085] space-y-0.5 border-t border-[#E4E7EC] dark:border-slate-800 pt-2">
        <p>• {t.qrInstructionWarning}</p>
        <p>• {t.internalDocWarning}</p>
      </div>
    </div>
  );
};
