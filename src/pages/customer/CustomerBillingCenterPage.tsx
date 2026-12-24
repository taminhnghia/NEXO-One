import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, FileText, Receipt, RefreshCw, ShieldCheck, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { PAYMENT_I18N, type PaymentLocale } from '../../data/paymentCore';

interface CustomerPaymentRow {
  paymentIntentId: string;
  merchantReference: string;
  orderId: string;
  providerId: string;
  environment: string;
  amount: number;
  amountPaid: number;
  amountRemaining: number;
  currency: string;
  paymentStatus: string;
  reconciled: boolean;
  createdAt: string;
}

/**
 * My NEXO > Billing & Payments (V3.9.8 Mega Prompt 21)
 *
 * Strictly organization-isolated. Fetches authorized payment records via backend API.
 * Clears state on user/org change, aborts stale fetches, and never fabricates balances.
 */
export const CustomerBillingCenterPage: React.FC = () => {
  const { firebaseUser } = useAuth();
  const [locale, setLocale] = useState<PaymentLocale>('vi');
  const [loading, setLoading] = useState(false);
  const [payments, setPayments] = useState<CustomerPaymentRow[]>([]);
  const [loadNotice, setLoadNotice] = useState<string | null>(null);
  const t = PAYMENT_I18N[locale];

  const loadBilling = useCallback(async (signal?: AbortSignal) => {
    if (!firebaseUser) {
      setPayments([]);
      setLoadNotice('Đăng nhập để xem lịch sử thanh toán và nghĩa vụ hợp lệ của tổ chức.');
      return;
    }
    setLoading(true);
    setLoadNotice(null);
    try {
      const token = await firebaseUser.getIdToken();
      const res = await fetch('/api/ops?action=payment_intents_list&limit=25', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
        signal,
      });
      if (signal?.aborted) return;
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPayments([]);
        setLoadNotice(json?.message || json?.error || `Không tải được dữ liệu thanh toán (${res.status}).`);
        return;
      }
      setPayments(json?.data?.items || []);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setPayments([]);
      setLoadNotice('Không thể kết nối máy chủ thanh toán.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    const controller = new AbortController();
    setPayments([]);
    loadBilling(controller.signal).catch(() => {});
    return () => controller.abort();
  }, [loadBilling]);

  const vndDue = payments
    .filter((p) => p.currency === 'VND' && p.environment === 'live' && p.paymentStatus === 'PENDING')
    .reduce((sum, p) => sum + p.amountRemaining, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <Wallet className="w-4 h-4" /> My NEXO · Billing & Payments
          </p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-1">{t.title}</h1>
          <p className="text-xs text-[#667085] mt-1">{t.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadBilling().catch(() => {})}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#D0D5DD] dark:border-slate-700 rounded-md hover:bg-[#F7F9FC]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
          <select
            value={locale}
            onChange={(e) => setLocale(e.target.value as PaymentLocale)}
            className="text-xs border border-[#D0D5DD] dark:border-slate-700 rounded-md px-2.5 py-1.5 bg-white dark:bg-slate-900"
            aria-label="Language"
          >
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
            <option value="zh">中文</option>
            <option value="ja">日本語</option>
          </select>
        </div>
      </div>

      <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-[#92400E] flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p><strong>{t.precommercialNotice}</strong></p>
          <p>{t.internalDocWarning}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            label: t.dueNow,
            icon: Receipt,
            value: firebaseUser && !loadNotice ? `${vndDue.toLocaleString('vi-VN')} VND` : 'UNAVAILABLE',
          },
          {
            label: 'Giao dịch đã ghi nhận',
            icon: FileText,
            value: firebaseUser && !loadNotice ? String(payments.length) : 'UNAVAILABLE',
          },
          {
            label: 'Credit Balance',
            icon: ShieldCheck,
            value: 'UNAVAILABLE',
          },
        ].map((card) => (
          <div key={card.label} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
            <div className="flex items-center justify-between text-xs text-[#667085]">
              <span>{card.label}</span>
              <card.icon className="w-4 h-4 text-[#155EEF]" />
            </div>
            <p className="text-lg font-bold font-mono text-[#081B33] dark:text-white mt-2">{card.value}</p>
            <p className="text-[11px] text-[#98A2B3] mt-0.5">
              {card.value === 'UNAVAILABLE' ? 'Chưa có dữ liệu live đã xác thực của tổ chức.' : 'Chỉ tính giao dịch LIVE đã xác minh.'}
            </p>
          </div>
        ))}
      </div>

      <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-3 overflow-x-auto">
        <h2 className="text-sm font-bold text-[#081B33] dark:text-white">Lịch sử giao dịch & Trạng thái xác minh</h2>
        {loadNotice ? (
          <p className="text-xs text-[#667085]">{loadNotice}</p>
        ) : payments.length === 0 ? (
          <p className="text-xs text-[#667085]">Chưa có yêu cầu thanh toán nào trong tài khoản/tổ chức của bạn.</p>
        ) : (
          <table className="w-full text-xs text-left min-w-[700px]">
            <thead className="bg-[#F7F9FC] dark:bg-slate-800 text-[#667085]">
              <tr>
                <th className="p-2">Mã tham chiếu</th>
                <th className="p-2">Đơn hàng</th>
                <th className="p-2">Số tiền / Đã thu</th>
                <th className="p-2">Trạng thái</th>
                <th className="p-2">Đối soát</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {payments.map((p) => (
                <tr key={p.paymentIntentId}>
                  <td className="p-2 font-mono font-semibold">
                    <Link to={`/payment/pending?intent=${encodeURIComponent(p.paymentIntentId)}`} className="text-[#155EEF] hover:underline">
                      {p.merchantReference}
                    </Link>
                  </td>
                  <td className="p-2 font-mono">{p.orderId}</td>
                  <td className="p-2 font-mono">
                    {p.amount.toLocaleString('vi-VN')} / {p.amountPaid.toLocaleString('vi-VN')} {p.currency}
                  </td>
                  <td className="p-2 font-mono font-semibold">{p.paymentStatus}</td>
                  <td className="p-2 font-mono">{p.reconciled ? 'RECONCILED' : 'PENDING'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <Link
          to="/account/renewals"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#155EEF] text-white font-semibold rounded-md hover:bg-[#2970FF]"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Trung tâm Gia hạn
        </Link>
        <Link
          to="/account/orders"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#D0D5DD] dark:border-slate-700 font-semibold rounded-md hover:bg-[#F7F9FC]"
        >
          Xem Đơn hàng
        </Link>
      </div>
    </div>
  );
};
