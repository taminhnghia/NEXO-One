import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  Lock,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  ADMIN_FINANCE_NAV_ITEMS,
  ECOSYSTEM_PAYMENT_APPS,
  OWNER_PAYMENT_SETUP_STEPS_VI,
  PAYMENT_PROVIDER_DESCRIPTORS,
  type PaymentFeatureFlags,
  type ProviderCapabilities,
  type ProviderStatus,
} from '../../data/paymentCore';

interface SafeProviderItem {
  providerId: string;
  displayName: string;
  priority: string;
  adapterStatus: string;
  status: ProviderStatus;
  officialDocsUrl: string;
  requiredEnvKeys: readonly string[];
  configuredEnvKeys: readonly string[];
  missingEnvKeys: readonly string[];
  capabilities: ProviderCapabilities;
  merchantNotesVi: string;
  feeNoteVi: string;
}

interface PaymentFlagsResponse {
  ok: boolean;
  version: string;
  flags: PaymentFeatureFlags;
  providers: SafeProviderItem[];
}

function statusColor(status: ProviderStatus) {
  switch (status) {
    case 'LIVE_VERIFIED':
      return 'text-[#16A34A]';
    case 'SANDBOX_VERIFIED':
      return 'text-[#155EEF]';
    case 'CONFIGURED':
      return 'text-[#D97706]';
    case 'ERROR':
      return 'text-[#DC2626]';
    default:
      return 'text-[#667085]';
  }
}

export const AdminFinanceCenterPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [loading, setLoading] = useState<boolean>(true);
  const [flags, setFlags] = useState<PaymentFeatureFlags | null>(null);
  const [providers, setProviders] = useState<SafeProviderItem[]>([]);
  const [csvText, setCsvText] = useState('txId,txDate,amount,currency,reference\nTX001,2026-12-23,500000,VND,NXO-SAMPLE01');
  const [reconcileResult, setReconcileResult] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const res = await fetch('/api/ops?action=payment_flags', { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as PaymentFlagsResponse;
        setFlags(json.flags);
        setProviders(json.providers || []);
      } else {
        setApiError(`Không tải được trạng thái thanh toán (${res.status}).`);
      }
    } catch {
      setApiError('Không thể kết nối tới /api/ops?action=payment_flags.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData().catch(() => {});
  }, [loadData]);

  const handleCsvDryRun = async () => {
    setReconcileResult(null);
    try {
      const res = await fetch('/api/ops?action=payment_reconcile_csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvText }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReconcileResult(
          `Dry-run bị từ chối (${res.status}): ${json?.error?.message || 'Cần đăng nhập Finance Admin và cấu hình Admin DB.'}`
        );
        return;
      }
      setReconcileResult(
        `Dry-run OK: ${json.rowsParsed ?? 0} dòng, ${json.matchedCount ?? 0} khớp đề xuất, ${json.reviewRequiredCount ?? 0} cần rà soát thủ công.`
      );
    } catch {
      setReconcileResult('Không thể gọi API đối soát CSV.');
    }
  };

  const displayProviders: SafeProviderItem[] =
    providers.length > 0
      ? providers
      : PAYMENT_PROVIDER_DESCRIPTORS.map((d) => ({
          ...d,
          status: d.adapterStatus === 'SCAFFOLDED_DISABLED' ? 'DISABLED' : 'NOT_CONFIGURED',
          configuredEnvKeys: [],
          missingEnvKeys: d.requiredEnvKeys,
        }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <CreditCard className="w-4 h-4" /> Unified Payment, Finance & Reconciliation Center · V3.9.5
          </p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-1">
            Trung tâm Tài chính & Thanh toán (Admin)
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Trạng thái: <strong>IMPLEMENTED - PAYMENT ACCEPTANCE PENDING</strong>. Mọi giao dịch live, hoàn tiền tự động, payout và quyết toán đều đang bị khóa.
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-[#92400E] flex items-start gap-2.5">
        <Lock className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <strong>Chế độ an toàn Pre-Commercial:</strong> Số liệu tài chính thực chỉ hiển thị khi server Firestore đã kết nối và xác thực quyền. Không có giao dịch giả lập hay số 0 sai lệch.
        </div>
      </div>

      {apiError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-[#DC2626]">{apiError}</div>
      )}

      {/* 17-item Finance Navigation */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E4E7EC] dark:border-slate-800 pb-3">
        {ADMIN_FINANCE_NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === item.id
                ? 'bg-[#081B33] text-white'
                : 'bg-[#F7F9FC] dark:bg-slate-800 text-[#475467] dark:text-slate-300 hover:bg-[#EFF4FF]'
            }`}
          >
            <span className="font-mono opacity-70 mr-1">{item.code}</span>
            {item.label}
          </button>
        ))}
      </div>

      {/* Feature Flag Status Grid */}
      {(activeTab === 'overview' || activeTab === 'settings') && (
        <section className="grid grid-cols-2 lg:grid-cols-6 gap-3">
          {[
            ['PAYMENT_ENABLED', flags?.PAYMENT_ENABLED ?? false],
            ['LIVE_PAYMENT_ENABLED', flags?.LIVE_PAYMENT_ENABLED ?? false],
            ['PAYMENT_SANDBOX_ENABLED', flags?.PAYMENT_SANDBOX_ENABLED ?? false],
            ['AUTO_REFUND_ENABLED', flags?.AUTO_REFUND_ENABLED ?? false],
            ['REAL_PAYOUT_ENABLED', flags?.REAL_PAYOUT_ENABLED ?? false],
            ['AUTO_SETTLEMENT_ENABLED', flags?.AUTO_SETTLEMENT_ENABLED ?? false],
          ].map(([label, enabled]) => (
            <div key={String(label)} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-3">
              <p className="text-[10px] font-mono text-[#667085] break-all">{String(label)}</p>
              <p className={`text-sm font-bold font-mono mt-1 ${enabled ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                {enabled ? 'TRUE' : 'FALSE (LOCKED)'}
              </p>
            </div>
          ))}
        </section>
      )}

      {/* Overview KPI Honesty Panel */}
      {activeTab === 'overview' && (
        <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#155EEF]" /> Tổng quan Tài chính (Tách biệt tiền tệ · Không giả số liệu)
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            {[
              'Gross Order Value',
              'Total Billed',
              'Verified Cash Collected',
              'Outstanding Receivables',
              'Overdue Receivables',
              'Refund Amount',
              'Net Collected Cash',
              'Provider Fees',
              'Commission Accrual',
              'Supplier Payables',
              'Recurring Billed',
              'Reconciliation Rate',
            ].map((kpi) => (
              <div key={kpi} className="border border-[#E4E7EC] dark:border-slate-800 rounded-md p-3">
                <p className="text-[#667085]">{kpi}</p>
                <p className="font-mono font-semibold text-[#081B33] dark:text-white mt-1">UNAVAILABLE</p>
                <p className="text-[10px] text-[#98A2B3] mt-0.5">Chưa có kết nối DB live đã xác thực</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Providers Capability Matrix */}
      {(activeTab === 'providers' || activeTab === 'overview') && (
        <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
          <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800">
            <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
              Ma trận Cổng thanh toán & Năng lực thực tế (P0 / P1 / P2)
            </h2>
            <p className="text-[11px] text-[#667085] mt-0.5">
              Không bao giờ đánh dấu LIVE_VERIFIED chỉ vì có biến môi trường. Không lộ merchant secret.
            </p>
          </div>
          <table className="w-full text-xs text-left min-w-[900px]">
            <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-[#667085]">
              <tr>
                <th className="p-3">Provider / Ưu tiên</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3">Hỗ trợ thực tế</th>
                <th className="p-3">Tiền tệ</th>
                <th className="p-3">Env Keys còn thiếu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {displayProviders.map((p) => (
                <tr key={p.providerId} className="align-top">
                  <td className="p-3">
                    <p className="font-semibold text-[#101828] dark:text-white">{p.displayName}</p>
                    <p className="font-mono text-[10px] text-[#667085]">{p.priority} · {p.adapterStatus}</p>
                    <p className="text-[11px] text-[#667085] mt-1">{p.merchantNotesVi}</p>
                  </td>
                  <td className={`p-3 font-mono font-semibold whitespace-nowrap ${statusColor(p.status)}`}>
                    {p.status}
                  </td>
                  <td className="p-3 text-[11px] space-y-0.5 text-[#344054] dark:text-slate-300">
                    <p>Webhook: {p.capabilities.verifyWebhook ? 'Có' : 'Không'}</p>
                    <p>Refund: {p.capabilities.refundPayment ? 'Có' : 'Không xác nhận'}</p>
                    <p>Recurring: {p.capabilities.recurringPayment ? 'Có' : 'Không'}</p>
                  </td>
                  <td className="p-3 font-mono text-[11px]">{p.capabilities.supportedCurrencies.join(', ')}</td>
                  <td className="p-3 font-mono text-[10px] text-[#667085]">
                    {p.missingEnvKeys.length > 0 ? p.missingEnvKeys.join(', ') : 'None (or policy-based)'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* CSV Reconciliation Dry-Run Tool */}
      {activeTab === 'reconciliation' && (
        <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white inline-flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#155EEF]" /> Đối soát sao kê ngân hàng CSV (Dry-Run & Preview)
          </h2>
          <p className="text-xs text-[#667085]">
            Cột bắt buộc: <span className="font-mono">txId,txDate,amount,currency,reference</span>. Không tự động phê duyệt các dòng khớp mơ hồ hoặc sai số tiền.
          </p>
          <textarea
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            rows={5}
            className="w-full font-mono text-xs border border-[#D0D5DD] dark:border-slate-700 rounded-md p-3 bg-white dark:bg-slate-900"
          />
          <button
            onClick={handleCsvDryRun}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
          >
            Chạy Dry-Run đối soát
          </button>
          {reconcileResult && (
            <div className="p-3 rounded-md bg-[#F7F9FC] dark:bg-slate-800 border border-[#E4E7EC] text-xs font-mono">
              {reconcileResult}
            </div>
          )}
        </section>
      )}

      {/* Ecosystem & Settings Section */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-2">
            <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
              Hệ sinh thái sẵn sàng tích hợp Payment API v1
            </h2>
            <p className="text-[11px] text-[#667085]">
              Chưa kích hoạt live sang các repo khác. Mọi yêu cầu phải có chữ ký, correlationId, idempotencyKey và xác nhận đồng ý hợp đồng.
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              {ECOSYSTEM_PAYMENT_APPS.map((app) => (
                <div key={app.appId} className="border border-[#E4E7EC] dark:border-slate-800 rounded p-2">
                  <p className="font-semibold text-[#101828] dark:text-white">{app.name}</p>
                  <p className="font-mono text-[10px] text-[#667085]">{app.status}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-2">
            <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
              10 bước Owner Payment Setup (Server-only)
            </h2>
            <ol className="space-y-1.5 text-xs">
              {OWNER_PAYMENT_SETUP_STEPS_VI.map((s) => (
                <li key={s.step} className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[#155EEF]">{s.step}.</span>
                  <div>
                    <p className="font-medium text-[#101828] dark:text-white">{s.title}</p>
                    <p className="text-[11px] text-[#667085]">{s.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}

      {/* Honest placeholder for DB-backed ledger tabs */}
      {!['overview', 'providers', 'reconciliation', 'settings'].includes(activeTab) && (
        <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-6 text-center space-y-2">
          <AlertTriangle className="w-6 h-6 text-[#D97706] mx-auto" />
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
            Phân hệ: {ADMIN_FINANCE_NAV_ITEMS.find((x) => x.id === activeTab)?.label}
          </h2>
          <p className="text-xs text-[#667085] max-w-xl mx-auto">
            Collection Firestore server-controlled và authorization đã được thiết lập (chặn mọi thao tác ghi từ trình khách, bắt buộc maker-checker cho hoàn tiền và điều chỉnh sổ cái). Chưa có bản ghi live vì Firebase Admin DB chưa được xác minh trong môi trường này.
          </p>
          <p className="text-[11px] font-mono text-[#16A34A] inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Zero fake ledger rows displayed
          </p>
        </section>
      )}
    </div>
  );
};
