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
import { useAuth } from '../../contexts/AuthContext';
import {
  ADMIN_FINANCE_NAV_ITEMS,
  ECOSYSTEM_PAYMENT_APPS,
  OWNER_PAYMENT_SETUP_STEPS_VI,
  PAYMENT_PLATFORM_VERSION,
  PAYMENT_PROVIDER_DESCRIPTORS,
  type FinanceWorkflowMaturity,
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
  data?: {
    version: string;
    flags: PaymentFeatureFlags;
    providers: SafeProviderItem[];
  };
  version?: string;
  flags?: PaymentFeatureFlags;
  providers?: SafeProviderItem[];
}

interface IntentRow {
  paymentIntentId: string;
  merchantReference: string;
  orderId: string;
  providerId: string;
  environment: string;
  amount: number;
  amountPaid: number;
  currency: string;
  paymentStatus: string;
  reconciled: boolean;
  createdAt: string;
}

interface TransactionRow {
  transactionId: string;
  paymentIntentId: string;
  orderId: string;
  providerId: string;
  amount: number;
  currency: string;
  type: string;
  status: string;
  createdAt: string;
}

interface AuditRow {
  auditId: string;
  actorUid: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

function statusColor(status: ProviderStatus) {
  switch (status) {
    case 'LIVE_VERIFIED':
      return 'text-[#16A34A]';
    case 'SANDBOX_VERIFIED':
      return 'text-[#155EEF]';
    case 'CONFIGURED':
    case 'CONFIGURED_NOT_VERIFIED':
      return 'text-[#D97706]';
    case 'ERROR':
      return 'text-[#DC2626]';
    default:
      return 'text-[#667085]';
  }
}

function maturityBadgeClass(maturity: FinanceWorkflowMaturity) {
  switch (maturity) {
    case 'LIVE_VERIFIED':
    case 'WORKFLOW_VERIFIED':
      return 'bg-emerald-50 text-[#16A34A] border-emerald-200';
    case 'DATABASE_CONNECTED':
    case 'API_IMPLEMENTED':
      return 'bg-blue-50 text-[#155EEF] border-blue-200';
    case 'ENGINE_ONLY':
      return 'bg-amber-50 text-[#D97706] border-amber-200';
    case 'BLOCKED':
      return 'bg-red-50 text-[#DC2626] border-red-200';
    default:
      return 'bg-slate-100 text-[#475467] border-slate-200';
  }
}

export const AdminFinanceCenterPage: React.FC = () => {
  const { firebaseUser } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [loading, setLoading] = useState<boolean>(true);
  const [flags, setFlags] = useState<PaymentFeatureFlags | null>(null);
  const [providers, setProviders] = useState<SafeProviderItem[]>([]);
  const [kpiSummary, setKpiSummary] = useState<Record<string, Record<string, number | null>> | null>(null);
  const [intents, setIntents] = useState<IntentRow[]>([]);
  const [transactions, setTransactions] = useState<TransactionRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);
  const [csvText, setCsvText] = useState('txId,txDate,amount,currency,reference\nTX001,2026-12-23,500000,VND,NXO-SAMPLE01');
  const [reconcileResult, setReconcileResult] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [tabNotice, setTabNotice] = useState<string | null>(null);

  const getAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (firebaseUser) {
      const token = await firebaseUser.getIdToken();
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }, [firebaseUser]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    try {
      const res = await fetch('/api/ops?action=payment_flags', { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as PaymentFlagsResponse;
        const payload = json.data || json;
        setFlags(payload.flags || null);
        setProviders(payload.providers || []);
      } else {
        setApiError(`Không tải được trạng thái thanh toán (${res.status}).`);
      }

      if (firebaseUser) {
        const headers = await getAuthHeaders();
        const kpiRes = await fetch('/api/ops?action=payment_finance_kpis', { headers, cache: 'no-store' });
        if (kpiRes.ok) {
          const kj = await kpiRes.json();
          setKpiSummary(kj?.data?.kpis?.byCurrency || null);
        }
      }
    } catch {
      setApiError('Không thể kết nối tới /api/ops?action=payment_flags.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, getAuthHeaders]);

  const loadTabData = useCallback(
    async (tab: string) => {
      setTabNotice(null);
      if (!firebaseUser) {
        if (['intents', 'transactions', 'audit'].includes(tab)) {
          setTabNotice('Vui lòng đăng nhập tài khoản Finance Admin để tải dữ liệu từ máy chủ.');
        }
        return;
      }
      const headers = await getAuthHeaders();
      try {
        if (tab === 'intents') {
          const res = await fetch('/api/ops?action=payment_intents_list&limit=25', { headers, cache: 'no-store' });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            setTabNotice(json?.message || json?.error || `Không tải được Payment Intents (${res.status}).`);
            setIntents([]);
            return;
          }
          setIntents(json?.data?.items || []);
        } else if (tab === 'transactions') {
          const res = await fetch('/api/ops?action=payment_transactions_list&limit=25', { headers, cache: 'no-store' });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            setTabNotice(json?.message || json?.error || `Không tải được giao dịch (${res.status}).`);
            setTransactions([]);
            return;
          }
          setTransactions(json?.data?.items || []);
        } else if (tab === 'audit') {
          const res = await fetch('/api/ops?action=payment_audit_logs&limit=30', { headers, cache: 'no-store' });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) {
            setTabNotice(json?.message || json?.error || `Không tải được Financial Audit Logs (${res.status}).`);
            setAuditLogs([]);
            return;
          }
          setAuditLogs(json?.data?.items || []);
        }
      } catch {
        setTabNotice('Lỗi kết nối khi tải dữ liệu từ máy chủ.');
      }
    },
    [firebaseUser, getAuthHeaders]
  );

  useEffect(() => {
    loadData().catch(() => {});
  }, [loadData]);

  useEffect(() => {
    if (['intents', 'transactions', 'audit'].includes(activeTab)) {
      loadTabData(activeTab).catch(() => {});
    }
  }, [activeTab, loadTabData]);

  const handleCsvDryRun = async () => {
    setReconcileResult(null);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/ops?action=payment_reconcile_csv', {
        method: 'POST',
        headers,
        body: JSON.stringify({ csvText }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReconcileResult(
          `Dry-run bị từ chối (${res.status}): ${json?.message || json?.error || 'Cần đăng nhập Finance Admin và cấu hình Admin DB.'}`
        );
        return;
      }
      const d = json?.data || json;
      setReconcileResult(
        `Dry-run OK: ${d.rowsParsed ?? 0} dòng, ${d.matchedCount ?? 0} khớp đề xuất, ${d.reviewRequiredCount ?? 0} cần rà soát thủ công. (Unbounded duplicate check: ${d.unboundedDuplicateCheck ? 'ON' : 'OFF'})`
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

  const currentNavMeta = ADMIN_FINANCE_NAV_ITEMS.find((x) => x.id === activeTab);
  const vndKpi = kpiSummary?.VND || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <CreditCard className="w-4 h-4" /> Unified Payment, Finance & Reconciliation Center · {PAYMENT_PLATFORM_VERSION}
          </p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-1">
            Trung tâm Tài chính & Thanh toán (Admin)
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Trạng thái: <strong>IMPLEMENTED - LIVE PAYMENT ACCEPTANCE PENDING</strong>. Mọi giao dịch live, hoàn tiền tự động, payout và quyết toán đều đang bị khóa.
          </p>
        </div>
        <button
          onClick={() => {
            loadData().catch(() => {});
            if (['intents', 'transactions', 'audit'].includes(activeTab)) loadTabData(activeTab).catch(() => {});
          }}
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
          <strong>Chế độ an toàn Pre-Commercial:</strong> KPI thương mại tự động loại trừ dữ liệu <span className="font-mono">pilot</span>, <span className="font-mono">mock</span> và <span className="font-mono">sandbox</span>. Không hiển thị số 0 giả khi chưa có DB live.
        </div>
      </div>

      {apiError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-[#DC2626]">{apiError}</div>
      )}

      {/* 17-item Finance Navigation with honest maturity labels */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E4E7EC] dark:border-slate-800 pb-3">
        {ADMIN_FINANCE_NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            title={`${item.maturity}: ${item.note}`}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
              activeTab === item.id
                ? 'bg-[#081B33] text-white'
                : 'bg-[#F7F9FC] dark:bg-slate-800 text-[#475467] dark:text-slate-300 hover:bg-[#EFF4FF]'
            }`}
          >
            <span className="font-mono opacity-70">{item.code}</span>
            {item.label}
          </button>
        ))}
      </div>

      {currentNavMeta && (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className={`px-2 py-0.5 rounded border font-mono font-semibold ${maturityBadgeClass(currentNavMeta.maturity)}`}>
            {currentNavMeta.maturity}
          </span>
          <span className="text-[#667085]">{currentNavMeta.note}</span>
        </div>
      )}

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
            <ShieldCheck className="w-4 h-4 text-[#155EEF]" /> Tổng quan Tài chính (Tách biệt tiền tệ · Không đếm trùng đơn hàng)
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            {[
              ['Gross Order Value', vndKpi?.grossOrderValue],
              ['Total Billed', vndKpi?.totalBilled],
              ['Verified Cash Collected', vndKpi?.verifiedCashCollected],
              ['Outstanding Receivables', vndKpi?.outstandingReceivables],
              ['Overdue Receivables', vndKpi?.overdueReceivables],
              ['Refund Amount', vndKpi?.refundAmount],
              ['Net Collected Cash', vndKpi?.netCollectedCash],
              ['Reconciled Count', vndKpi?.reconciledCount],
            ].map(([label, val]) => (
              <div key={String(label)} className="border border-[#E4E7EC] dark:border-slate-800 rounded-md p-3">
                <p className="text-[#667085]">{String(label)}</p>
                <p className="font-mono font-semibold text-[#081B33] dark:text-white mt-1">
                  {typeof val === 'number' ? `${val.toLocaleString('vi-VN')} ${label === 'Reconciled Count' ? '' : 'VND'}` : 'UNAVAILABLE'}
                </p>
                <p className="text-[10px] text-[#98A2B3] mt-0.5">
                  {vndKpi ? 'Dữ liệu live đã loại trừ pilot/mock/sandbox' : 'Chưa có kết nối DB live đã xác thực'}
                </p>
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
              payOS không có sandbox domain riêng; môi trường mock/sandbox sử dụng MockPayOsAdapter cục bộ.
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

      {/* Live API Tabs: Intents, Transactions, Audit Logs */}
      {activeTab === 'intents' && (
        <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-3 overflow-x-auto">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">Payment Intents (DTO an toàn · Đã ẩn idempotencyKey)</h2>
          {tabNotice && <p className="text-xs text-[#D97706]">{tabNotice}</p>}
          {intents.length === 0 && !tabNotice ? (
            <p className="text-xs text-[#667085]">Chưa có bản ghi PaymentIntent nào.</p>
          ) : (
            <table className="w-full text-xs text-left min-w-[760px]">
              <thead className="bg-[#F7F9FC] dark:bg-slate-800 text-[#667085]">
                <tr>
                  <th className="p-2">Mã tham chiếu</th>
                  <th className="p-2">Đơn hàng</th>
                  <th className="p-2">Kênh / Env</th>
                  <th className="p-2">Số tiền / Đã thu</th>
                  <th className="p-2">Trạng thái</th>
                  <th className="p-2">Đối soát</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
                {intents.map((i) => (
                  <tr key={i.paymentIntentId}>
                    <td className="p-2 font-mono">{i.merchantReference}</td>
                    <td className="p-2 font-mono">{i.orderId}</td>
                    <td className="p-2 font-mono">{i.providerId} · {i.environment}</td>
                    <td className="p-2 font-mono">{i.amount.toLocaleString('vi-VN')} / {i.amountPaid.toLocaleString('vi-VN')} {i.currency}</td>
                    <td className="p-2 font-mono font-semibold">{i.paymentStatus}</td>
                    <td className="p-2 font-mono">{i.reconciled ? 'RECONCILED' : 'PENDING'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {activeTab === 'transactions' && (
        <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-3 overflow-x-auto">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">Verified Payment Transactions</h2>
          {tabNotice && <p className="text-xs text-[#D97706]">{tabNotice}</p>}
          {transactions.length === 0 && !tabNotice ? (
            <p className="text-xs text-[#667085]">Chưa có giao dịch đã xác minh nào.</p>
          ) : (
            <table className="w-full text-xs text-left min-w-[760px]">
              <thead className="bg-[#F7F9FC] dark:bg-slate-800 text-[#667085]">
                <tr>
                  <th className="p-2">Tx ID</th>
                  <th className="p-2">Intent</th>
                  <th className="p-2">Loại</th>
                  <th className="p-2">Số tiền</th>
                  <th className="p-2">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
                {transactions.map((t) => (
                  <tr key={t.transactionId}>
                    <td className="p-2 font-mono">{t.transactionId}</td>
                    <td className="p-2 font-mono">{t.paymentIntentId}</td>
                    <td className="p-2 font-mono">{t.type}</td>
                    <td className="p-2 font-mono">{t.amount.toLocaleString('vi-VN')} {t.currency}</td>
                    <td className="p-2 font-mono font-semibold">{t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {activeTab === 'audit' && (
        <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-3 overflow-x-auto">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">Financial Audit Logs (Immutable · Redacted)</h2>
          {tabNotice && <p className="text-xs text-[#D97706]">{tabNotice}</p>}
          {auditLogs.length === 0 && !tabNotice ? (
            <p className="text-xs text-[#667085]">Chưa có nhật ký kiểm toán tài chính nào.</p>
          ) : (
            <table className="w-full text-xs text-left min-w-[720px]">
              <thead className="bg-[#F7F9FC] dark:bg-slate-800 text-[#667085]">
                <tr>
                  <th className="p-2">Thời gian</th>
                  <th className="p-2">Hành động</th>
                  <th className="p-2">Actor</th>
                  <th className="p-2">Đối tượng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
                {auditLogs.map((a) => (
                  <tr key={a.auditId}>
                    <td className="p-2 font-mono text-[11px]">{new Date(a.createdAt).toLocaleString('vi-VN')}</td>
                    <td className="p-2 font-mono font-semibold">{a.action}</td>
                    <td className="p-2 font-mono">{a.actorUid}</td>
                    <td className="p-2 font-mono">{a.entityType}:{a.entityId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {/* CSV Reconciliation Dry-Run Tool */}
      {activeTab === 'reconciliation' && (
        <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white inline-flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#155EEF]" /> Đối soát sao kê ngân hàng CSV (Dry-Run & Unbounded Duplicate Check)
          </h2>
          <p className="text-xs text-[#667085]">
            Cột bắt buộc: <span className="font-mono">txId,txDate,amount,currency,reference</span>. Phê duyệt lô đối soát bắt buộc maker-checker qua API server.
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
              Hệ sinh thái sẵn sàng tích hợp Payment API v1 (HMAC-SHA256)
            </h2>
            <p className="text-[11px] text-[#667085]">
              Mọi yêu cầu từ BizBox hoặc ứng dụng hệ sinh thái bắt buộc có chữ ký HMAC-SHA256 hợp lệ, timestamp chống replay, idempotencyKey và ủy quyền tổ chức đã lưu trên máy chủ.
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

      {/* Honest state for other DB-backed ledger tabs */}
      {!['overview', 'providers', 'intents', 'transactions', 'reconciliation', 'audit', 'settings'].includes(activeTab) && (
        <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-6 text-center space-y-2">
          <AlertTriangle className="w-6 h-6 text-[#D97706] mx-auto" />
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
            Phân hệ: {currentNavMeta?.label}
          </h2>
          <p className="text-xs text-[#667085] max-w-xl mx-auto">
            {currentNavMeta?.note}
          </p>
          <p className="text-[11px] font-mono text-[#16A34A] inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Zero fake ledger rows displayed
          </p>
        </section>
      )}
    </div>
  );
};
