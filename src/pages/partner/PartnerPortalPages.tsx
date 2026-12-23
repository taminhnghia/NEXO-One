import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, CheckCircle2 } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { formatDate, formatMoney } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';
import { buildOfficialUrl } from '../../config/env';

export const PartnerDashboardPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const setReferralCode = useNexoStore((s) => s.setReferralCode);
  const createPayoutRequest = useNexoStore((s) => s.createPayoutRequest);
  const addToast = useNexoStore((s) => s.addToast);

  const partner = db.partners[0];
  const myCommissions = db.commissions.filter((c) => c.partnerId === partner.id);
  const myPayouts = db.payoutRequests.filter((p) => p.partnerId === partner.id);
  const refActive = db.activePartnerReferralCode === partner.referralCode;

  const [payoutAmt, setPayoutAmt] = useState(1000000);
  const [bankInfo, setBankInfo] = useState('Ngân hàng Demo - ****1234');

  const refUrl = buildOfficialUrl(`/r/${encodeURIComponent(partner.referralCode)}`);

  const copyRef = () => {
    navigator.clipboard?.writeText(refUrl).catch(() => {});
    addToast({ type: 'success', title: `Đã sao chép link giới thiệu (${partner.referralCode})` });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#155EEF]">{partner.code} · {partner.partnerType} · Hạng {partner.level}</p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-0.5">Partner Portal — {partner.name}</h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { setReferralCode(partner.referralCode); addToast({ type: 'success', title: `Đã kích hoạt mã giới thiệu ${partner.referralCode} cho phiên mua thử.` }); }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> {refActive ? 'Đang gắn mã giới thiệu' : 'Gắn mã test đơn hàng (Flow 05)'}
          </button>
          <Link to="/services" className="px-3.5 py-2 text-xs font-medium border border-[#E4E7EC] dark:border-slate-700 rounded-md">Đặt đơn thử</Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { l: 'Tỷ lệ hoa hồng', v: `${partner.commissionRate}%` },
          { l: 'Số dư khả dụng', v: formatMoney(partner.availableBalance) },
          { l: 'Hoa hồng chờ duyệt', v: formatMoney(partner.pendingBalance) },
          { l: 'Đã đối soát / chi trả', v: formatMoney(partner.paidBalance) },
        ].map((k) => (
          <div key={k.l} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5">
            <p className="text-xs text-[#667085]">{k.l}</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#081B33] dark:text-white mt-1.5">{k.v}</p>
          </div>
        ))}
      </div>

      {/* Referral Box */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#101828] dark:text-white">Link giới thiệu &amp; Mã Affiliate</h2>
        <div className="flex flex-col sm:flex-row gap-2">
          <input readOnly value={refUrl} className="flex-1 px-3 py-2 text-xs font-mono bg-[#F7F9FC] dark:bg-slate-800 border border-[#E4E7EC] dark:border-slate-700 rounded-md" />
          <button onClick={copyRef} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#081B33] rounded-md whitespace-nowrap">
            <Copy className="w-3.5 h-3.5" /> Sao chép link
          </button>
        </div>
        <p className="text-[11px] text-[#667085]">
          Luồng kiểm thử Flow 05: Nhấn &ldquo;Gắn mã test đơn hàng&rdquo; → mua bất kỳ dịch vụ nào với thanh toán Demo thành công → quay lại đây kiểm tra bản ghi hoa hồng chống trùng lặp (ruleKey).
        </p>
      </div>

      {/* Commissions Ledger */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800 font-bold text-sm text-[#081B33] dark:text-white">
          Sổ cái Hoa hồng ({myCommissions.length})
        </div>
        <table className="w-full text-xs border-collapse min-w-[680px]">
          <thead>
            <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
              <th className="p-3 font-semibold">Mã HH / Đơn</th>
              <th className="p-3 font-semibold">Ngày</th>
              <th className="p-3 font-semibold text-right">Giá trị đơn</th>
              <th className="p-3 font-semibold text-right">Tỷ lệ</th>
              <th className="p-3 font-semibold text-right">Hoa hồng</th>
              <th className="p-3 font-semibold">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {myCommissions.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-mono">{c.code} · {c.orderCode}</td>
                <td className="p-3 font-mono">{formatDate(c.createdAt)}</td>
                <td className="p-3 text-right font-mono tabular-nums">{formatMoney(c.orderAmount)}</td>
                <td className="p-3 text-right font-mono tabular-nums">{c.rate}%</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold text-[#155EEF]">{formatMoney(c.commissionAmount)}</td>
                <td className="p-3"><StatusText status={c.commissionStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Payout Request */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={(e) => { e.preventDefault(); createPayoutRequest(partner.id, payoutAmt, bankInfo); }}
          className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3 text-xs"
        >
          <h2 className="text-sm font-bold text-[#101828] dark:text-white">Gửi yêu cầu đối soát hoa hồng (Demo)</h2>
          <input type="number" value={payoutAmt} onChange={(e) => setPayoutAmt(Number(e.target.value) || 0)} className="w-full px-3 py-2 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" placeholder="Số tiền yêu cầu" />
          <input value={bankInfo} onChange={(e) => setBankInfo(e.target.value)} className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" placeholder="Thông tin ngân hàng (Demo)" />
          <button type="submit" className="px-4 py-2 bg-[#155EEF] text-white font-semibold rounded-md">Gửi yêu cầu đối soát</button>
        </form>

        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-2 text-xs">
          <h2 className="text-sm font-bold text-[#101828] dark:text-white">Lịch sử đối soát ({myPayouts.length})</h2>
          {myPayouts.map((p) => (
            <div key={p.id} className="flex items-center justify-between py-2 border-b border-[#E4E7EC] dark:border-slate-800 last:border-0">
              <div>
                <p className="font-mono font-semibold">{p.code}</p>
                <p className="text-[#667085]">{p.bankInfo}</p>
              </div>
              <div className="text-right">
                <p className="font-mono font-semibold">{formatMoney(p.amount)}</p>
                <StatusText status={p.payoutStatus} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
