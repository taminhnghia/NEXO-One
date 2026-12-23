import React, { useState } from 'react';
import { AlertTriangle, FileText, Receipt, RefreshCw, ShieldCheck, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PAYMENT_I18N, type PaymentLocale } from '../../data/paymentCore';

/**
 * My NEXO > Billing & Payments (V3.9.5 Mega Prompt 18 §21)
 *
 * Strictly organization-isolated. Never displays another customer's financial data.
 * Never fabricates paid invoices, receipts, or live credit balances when backend DB is unavailable.
 */
export const CustomerBillingCenterPage: React.FC = () => {
  const [locale, setLocale] = useState<PaymentLocale>('vi');
  const t = PAYMENT_I18N[locale];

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

      <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-[#92400E] flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p><strong>{t.precommercialNotice}</strong></p>
          <p>{t.internalDocWarning}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: t.dueNow, icon: Receipt, value: 'UNAVAILABLE' },
          { label: t.remainingBalance, icon: FileText, value: 'UNAVAILABLE' },
          { label: 'Credit Balance', icon: ShieldCheck, value: 'UNAVAILABLE' },
        ].map((card) => (
          <div key={card.label} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
            <div className="flex items-center justify-between text-xs text-[#667085]">
              <span>{card.label}</span>
              <card.icon className="w-4 h-4 text-[#155EEF]" />
            </div>
            <p className="text-lg font-bold font-mono text-[#081B33] dark:text-white mt-2">{card.value}</p>
            <p className="text-[11px] text-[#98A2B3] mt-0.5">Chưa có dữ liệu hóa đơn live của tổ chức.</p>
          </div>
        ))}
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[
          {
            title: 'Lịch sử thanh toán & Hóa đơn cần thanh toán',
            desc: 'Hiển thị PaymentIntents, biên nhận nội bộ (không phải hóa đơn GTGT) và số dư còn lại sau khi máy chủ xác minh.',
          },
          {
            title: 'Đợt thanh toán hợp đồng & Lịch thu định kỳ',
            desc: 'Theo dõi các mốc tạm ứng/triển khai/nghiệm thu, kỳ gia hạn sắp tới và thời gian ân hạn.',
          },
          {
            title: 'Yêu cầu hoàn tiền & Đối soát',
            desc: 'Mọi yêu cầu hoàn tiền đi qua quy trình phê duyệt maker-checker; không tự động hoàn tiền khi chưa có bằng chứng ngân hàng.',
          },
          {
            title: 'Sao kê tài khoản doanh nghiệp',
            desc: 'Phạm vi dữ liệu cô lập tuyệt đối theo tổ chức (organizationId). Không bao giờ hiển thị dữ liệu của tổ chức khác.',
          },
        ].map((box) => (
          <div key={box.title} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-1.5">
            <h2 className="text-sm font-bold text-[#081B33] dark:text-white">{box.title}</h2>
            <p className="text-xs text-[#667085]">{box.desc}</p>
          </div>
        ))}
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
