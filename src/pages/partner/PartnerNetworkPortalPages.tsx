import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, CheckCircle2, Download, ShieldAlert, Briefcase, Wallet, GraduationCap, FileText, Store, Users, QrCode } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { v11Actions } from '../../stores/useV11Store';
import { buildOfficialUrl, CLIENT_ENV } from '../../config/env';
import { PARTNER_LEVEL_META } from '../../config/partnerMeta';
import { formatDate, formatMoney } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';
import { QrCodeDisplay } from '../../components/common/QrCodeCanvas';
import {
  getAccessiblePartnerProfile,
  getAccessibleWorkOrders,
} from '../../services/accessControlService';

function useActivePartnerProfile() {
  const db = useNexoStore((s) => s.db);
  const activeRole = useNexoStore((s) => s.activeRole);
  const activeOrgId = useNexoStore((s) => s.activeOrgId);
  const ctx = {
    activeRole,
    activePartnerProfileId: db.v11.activePartnerProfileId,
    activeOrgId,
  };
  const profile = getAccessiblePartnerProfile(db, ctx);
  const accessibleWorkOrders = getAccessibleWorkOrders(db, ctx);
  return { db, profile, accessibleWorkOrders, activeRole };
}

const PartnerAccessDeniedCard: React.FC = () => (
  <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-8 text-center space-y-3">
    <ShieldAlert className="w-8 h-8 text-[#DC2626] mx-auto" />
    <h1 className="text-lg font-bold text-[#081B33] dark:text-white">Chưa xác định hồ sơ đối tác hợp lệ</h1>
    <p className="text-xs text-[#667085]">
      Hệ thống không tự động chọn hồ sơ đối tác mặc định (partnerProfiles[0]) để đảm bảo cô lập dữ liệu và quyền truy cập.
    </p>
  </div>
);

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const PartnerOverviewV11Page: React.FC = () => {
  const { db, profile, accessibleWorkOrders, activeRole } = useActivePartnerProfile();
  const setReferralCode = useNexoStore((s) => s.setReferralCode);
  const addToast = useNexoStore((s) => s.addToast);
  const [viewMode, setViewMode] = useState<'sales' | 'service' | 'agency' | 'reseller'>('sales');

  if (!profile) {
    return (
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-8 text-center space-y-3">
        <ShieldAlert className="w-8 h-8 text-[#DC2626] mx-auto" />
        <h1 className="text-lg font-bold text-[#081B33] dark:text-white">Chưa xác định hồ sơ đối tác hợp lệ</h1>
        <p className="text-xs text-[#667085]">
          Hệ thống không tự động chọn hồ sơ đối tác mặc định để đảm bảo bảo mật dữ liệu. Hãy chuyển sang vai trò Partner/Admin và chọn hồ sơ hợp lệ.
        </p>
      </div>
    );
  }

  const refUrl = buildOfficialUrl(`/r/${encodeURIComponent(profile.referralCode)}`);
  const myStore = db.v11.partnerStores.find((s) => s.partnerId === profile.id);
  const myLeads = db.v11.partnerLeadRegistrations.filter((l) => l.partnerId === profile.id);
  const myWorkOrders = accessibleWorkOrders;
  const myLedger = db.v11.partnerLedger.filter((e) => e.partnerId === profile.id);

  const lvlMeta = PARTNER_LEVEL_META[profile.level] || PARTNER_LEVEL_META.Registered;
  const nextLvlKey = (['Registered', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Strategic'] as const)[
    Math.min(6, ['Registered', 'Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Strategic'].indexOf(profile.level) + 1)
  ];
  const nextMeta = PARTNER_LEVEL_META[nextLvlKey];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-[#081B33] text-white rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#00B8A9]">{profile.code} · {profile.entityType} · Hạng {lvlMeta.label}</p>
          <h1 className="text-2xl font-bold mt-1">Xin chào, {profile.displayName}</h1>
          <p className="text-xs text-slate-300 mt-1">
            Mốc hạng tiếp theo: <strong>{nextMeta.label}</strong> ({formatMoney(nextMeta.minRevenue)} doanh thu đủ điều kiện · +{nextMeta.bonusPct}% thưởng cấp độ).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(CLIENT_ENV.isDemo || activeRole === 'admin' || activeRole === 'super_admin') && (
            <select
              aria-label="Chọn hồ sơ đối tác Demo"
              value={profile.id}
              onChange={(e) => v11Actions.setActivePartnerProfile(e.target.value)}
              className="px-3 py-2 text-xs bg-slate-800 border border-slate-600 rounded-md text-white max-w-[220px]"
            >
              {db.v11.partnerProfiles.slice(0, 12).map((p) => (
                <option key={p.id} value={p.id}>{p.code} — {p.displayName}</option>
              ))}
            </select>
          )}
          <button
            onClick={() => {
              setReferralCode(profile.referralCode);
              addToast({ type: 'success', title: `Đã gắn mã giới thiệu ${profile.referralCode} cho phiên mua thử.` });
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Gắn mã test đơn
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E4E7EC] dark:border-slate-800 pb-3">
        {([
          ['sales', 'Sales Partner'],
          ['service', 'Service Partner'],
          ['agency', 'Agency Mode'],
          ['reseller', 'Reseller Mode'],
        ] as const).map(([k, lbl]) => (
          <button
            key={k}
            onClick={() => setViewMode(k)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md border ${
              viewMode === k ? 'bg-[#155EEF] text-white border-[#155EEF]' : 'bg-white dark:bg-[#0F172A] border-[#E4E7EC] dark:border-slate-700'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      {/* Dual Earnings KPIs (strictly separated) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          ['Số dư khả dụng', formatMoney(profile.availableBalance), 'text-[#16A34A]'],
          ['Đang tạm giữ (Payout)', formatMoney(profile.reservedBalance), 'text-[#F59E0B]'],
          ['Hoa hồng chờ duyệt', formatMoney(profile.pendingBalance), 'text-[#155EEF]'],
          ['Đã quyết toán', formatMoney(profile.paidBalance), 'text-[#081B33] dark:text-white'],
          ['Đảo / Điều chỉnh', formatMoney(profile.reversedBalance), 'text-[#DC2626]'],
        ].map(([lbl, val, cls]) => (
          <div key={lbl} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
            <p className="text-[11px] text-[#667085]">{lbl}</p>
            <p className={`text-lg font-bold font-mono tabular-nums mt-1 ${cls}`}>{val}</p>
          </div>
        ))}
      </div>

      {/* Referral Link + Real QR Code */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#101828] dark:text-white flex items-center gap-2"><QrCode className="w-4 h-4 text-[#155EEF]" /> Công cụ bán hàng &amp; Liên kết giới thiệu ({profile.referralCode})</h2>
          <div className="flex flex-col sm:flex-row gap-2">
            <input readOnly value={refUrl} className="flex-1 px-3 py-2 text-xs font-mono bg-[#F7F9FC] dark:bg-slate-800 border border-[#E4E7EC] dark:border-slate-700 rounded-md" />
            <button onClick={() => { navigator.clipboard?.writeText(refUrl).catch(() => {}); addToast({ type: 'success', title: 'Đã sao chép link giới thiệu.' }); }} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#081B33] rounded-md">
              <Copy className="w-3.5 h-3.5" /> Sao chép
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
            <Link to="/partner/leads" className="p-3 bg-[#F7F9FC] dark:bg-slate-800 rounded-md hover:border-[#155EEF] border border-transparent font-medium">Đăng ký Lead ({myLeads.length}) →</Link>
            <Link to="/partner/jobs" className="p-3 bg-[#F7F9FC] dark:bg-slate-800 rounded-md hover:border-[#155EEF] border border-transparent font-medium">Tìm Job triển khai →</Link>
            <Link to="/partner/work-orders" className="p-3 bg-[#F7F9FC] dark:bg-slate-800 rounded-md hover:border-[#155EEF] border border-transparent font-medium">Work Orders ({myWorkOrders.length}) →</Link>
            <Link to={myStore ? `/p/${myStore.slug}` : '/partner/store'} className="p-3 bg-[#F7F9FC] dark:bg-slate-800 rounded-md hover:border-[#155EEF] border border-transparent font-medium">Mini Store →</Link>
          </div>
        </div>
        <div className="lg:col-span-4 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 flex items-center justify-center">
          <QrCodeDisplay value={refUrl} size={140} label={`QR giới thiệu chuẩn ISO (${profile.referralCode})`} />
        </div>
      </div>

      {/* Mode-specific highlight */}
      {viewMode === 'reseller' && (
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5">
          <h3 className="text-sm font-bold mb-2">Bảng giá Đại lý / Reseller (Mô hình chiết khấu bán buôn Demo)</h3>
          <p className="text-xs text-[#667085] mb-3">Không đồng thời áp dụng hoa hồng giới thiệu và chiết khấu bán buôn cho cùng một giao dịch.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {db.products.slice(0, 6).map((p) => {
              const buyPrice = Math.round(p.basePrice * 0.8);
              return (
                <div key={p.id} className="p-3 border border-[#E4E7EC] dark:border-slate-800 rounded-md">
                  <p className="font-semibold text-[#101828] dark:text-white truncate">{p.name}</p>
                  <p className="text-[#667085] mt-1">Giá bán lẻ: {formatMoney(p.basePrice)}</p>
                  <p className="font-mono font-semibold text-[#155EEF]">Giá đại lý (-20%): {formatMoney(buyPrice)}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Ledger Entries */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800 flex items-center justify-between">
          <span className="font-bold text-sm">Biến động sổ cái gần đây ({myLedger.length})</span>
          <Link to="/partner/wallet" className="text-xs text-[#155EEF] font-semibold">Xem toàn bộ Ví &amp; Đối soát →</Link>
        </div>
        <table className="w-full text-xs text-left min-w-[600px]">
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {myLedger.slice(0, 8).map((e) => (
              <tr key={e.id}>
                <td className="p-3 font-mono">{e.transactionCode}</td>
                <td className="p-3">{e.reference}</td>
                <td className="p-3 font-mono">{e.entryType}</td>
                <td className={`p-3 text-right font-mono font-semibold ${e.amount >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>
                  {e.amount >= 0 ? '+' : ''}{formatMoney(e.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const PartnerLeadsPage: React.FC = () => {
  const { db, profile } = useActivePartnerProfile();
  const [form, setForm] = useState({
    customerName: '',
    companyName: '',
    contactPerson: '',
    email: '',
    phone: '',
    taxId: '',
    website: '',
    estimatedBudget: 15000000,
    protectionDays: 60,
    salesModel: 'referral_nexo_closes' as 'referral_nexo_closes' | 'direct_sales',
    notes: '',
  });
  const myLeads = profile ? db.v11.partnerLeadRegistrations.filter((l) => l.partnerId === profile.id) : [];

  if (!profile) return <PartnerAccessDeniedCard />;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim() || !form.email.trim()) return;
    v11Actions.registerPartnerLead({
      partnerId: profile.id,
      partnerName: profile.displayName,
      salesModel: form.salesModel,
      customerType: 'business',
      customerName: form.customerName,
      companyName: form.companyName || form.customerName,
      contactPerson: form.contactPerson || form.customerName,
      email: form.email,
      phone: form.phone,
      taxId: form.taxId,
      website: form.website,
      interestedServices: ['Website', 'Hosting'],
      estimatedBudget: form.estimatedBudget,
      expectedCloseDate: new Date(Date.now() + 30 * 86400000).toISOString(),
      customerConsent: true,
      protectionDays: form.protectionDays,
      notes: form.notes,
    });
    setForm({ ...form, customerName: '', companyName: '', contactPerson: '', email: '', phone: '', taxId: '', website: '', notes: '' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Đăng ký bảo vệ khách hàng (Lead Registration)</h1>
        <p className="text-xs text-[#667085] mt-1 inline-flex items-center gap-1"><ShieldAlert className="w-3.5 h-3.5 text-[#155EEF]" /> Kiểm tra trùng tự động theo Email, SĐT, MST, Tên công ty và Website mà không lộ dữ liệu đối tác khác.</p>
      </div>
      <form onSubmit={handleSubmit} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="Tên khách hàng *" className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
        <input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="Tên công ty" className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
        <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email *" className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
        <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Số điện thoại" className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
        <input value={form.taxId} onChange={(e) => setForm({ ...form, taxId: e.target.value })} placeholder="Mã số thuế (tùy chọn)" className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
        <select value={form.protectionDays} onChange={(e) => setForm({ ...form, protectionDays: Number(e.target.value) })} className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900">
          {[30, 60, 90, 180].map((d) => <option key={d} value={d}>Bảo vệ {d} ngày</option>)}
        </select>
        <select value={form.salesModel} onChange={(e) => setForm({ ...form, salesModel: e.target.value as 'referral_nexo_closes' | 'direct_sales' })} className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900 md:col-span-2">
          <option value="referral_nexo_closes">Model A: CTV giới thiệu — NEXO ONE tư vấn &amp; chốt đơn</option>
          <option value="direct_sales">Model B: CTV trực tiếp tư vấn &amp; bán hàng</option>
        </select>
        <button type="submit" className="px-4 py-2 font-semibold text-white bg-[#155EEF] rounded-md">Đăng ký &amp; Kiểm tra trùng</button>
      </form>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[680px]">
          <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC]">
            <tr>
              <th className="p-3 font-semibold">Mã Lead</th>
              <th className="p-3 font-semibold">Khách hàng / Công ty</th>
              <th className="p-3 font-semibold">Mô hình</th>
              <th className="p-3 font-semibold">Bảo vệ đến</th>
              <th className="p-3 font-semibold">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {myLeads.map((l) => (
              <tr key={l.id}>
                <td className="p-3 font-mono font-semibold text-[#155EEF]">{l.code}</td>
                <td className="p-3">{l.customerName} · {l.companyName}</td>
                <td className="p-3">{l.salesModel === 'direct_sales' ? 'Trực tiếp bán' : 'Giới thiệu'}</td>
                <td className="p-3 font-mono">{formatDate(l.protectionUntil)}</td>
                <td className="p-3"><StatusText status={l.registrationStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const PartnerWalletV11Page: React.FC = () => {
  const { db, profile } = useActivePartnerProfile();
  const [amount, setAmount] = useState(2000000);
  const [bankInfo, setBankInfo] = useState('Ngân hàng Demo - ****1234');
  const myLedger = useMemo(
    () => (profile ? db.v11.partnerLedger.filter((e) => e.partnerId === profile.id) : []),
    [db.v11.partnerLedger, profile]
  );
  const myPayouts = useMemo(
    () => (profile ? db.payoutRequests.filter((p) => p.partnerId === profile.id || p.partnerId === profile.linkedPartnerId) : []),
    [db.payoutRequests, profile]
  );

  if (!profile) return <PartnerAccessDeniedCard />;

  const exportCsv = () => {
    downloadCsv(`nexo-settlement-${profile.code}.csv`, [
      ['Transaction Code', 'Entry Type', 'Reference', 'Amount (VND)', 'Date'],
      ...myLedger.map((e) => [e.transactionCode, e.entryType, e.reference, String(e.amount), e.createdAt]),
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white flex items-center gap-2"><Wallet className="w-6 h-6 text-[#155EEF]" /> Ví Đối tác &amp; Sổ cái Đối soát</h1>
          <p className="text-xs text-[#667085] mt-1">Sổ theo dõi thu nhập và công nợ nội bộ (không phải ví điện tử lưu giữ tiền khách hàng). Giao dịch đã ghi sổ là bất biến.</p>
        </div>
        <button onClick={exportCsv} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#E4E7EC] rounded-md bg-white dark:bg-[#0F172A]">
          <Download className="w-3.5 h-3.5" /> Xuất bảng đối soát CSV
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        {[
          ['Pending', profile.pendingBalance],
          ['Available', profile.availableBalance],
          ['Reserved', profile.reservedBalance],
          ['Paid', profile.paidBalance],
          ['Reversed', profile.reversedBalance],
          ['Adjustment', profile.adjustmentBalance],
        ].map(([lbl, val]) => (
          <div key={String(lbl)} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-3.5">
            <p className="text-[11px] text-[#667085]">{lbl}</p>
            <p className="text-sm font-bold font-mono tabular-nums mt-1">{formatMoney(Number(val))}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            v11Actions.requestProfilePayout(profile.id, amount, bankInfo);
          }}
          className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3 text-xs"
        >
          <h2 className="text-sm font-bold">Yêu cầu thanh toán (Tạm giữ số dư nguyên tử)</h2>
          <input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value) || 0)} className="w-full px-3 py-2 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
          <input value={bankInfo} onChange={(e) => setBankInfo(e.target.value)} className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
          <button type="submit" className="px-4 py-2 bg-[#155EEF] text-white font-semibold rounded-md">Gửi yêu cầu &amp; Tạm giữ số dư</button>
        </form>

        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-2 text-xs">
          <h2 className="text-sm font-bold">Yêu cầu thanh toán ({myPayouts.length})</h2>
          {myPayouts.map((p) => (
            <div key={p.id} className="flex items-center justify-between py-2 border-b border-[#E4E7EC] dark:border-slate-800 last:border-0">
              <div><p className="font-mono font-semibold">{p.code}</p><p className="text-[#667085]">{p.bankInfo}</p></div>
              <div className="text-right space-y-1">
                <p className="font-mono font-semibold">{formatMoney(p.amount)}</p>
                <StatusText status={p.payoutStatus} />
                {p.payoutStatus === 'pending' && (
                  <button onClick={() => v11Actions.settleProfilePayout(p.id, 'rejected')} className="block text-[11px] text-[#DC2626] hover:underline">
                    Hủy yêu cầu (hoàn về Available)
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800 font-bold text-sm">Sổ cái bất biến ({myLedger.length})</div>
        <table className="w-full text-xs text-left min-w-[680px]">
          <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC]">
            <tr><th className="p-3">Mã GD</th><th className="p-3">Loại</th><th className="p-3">Diễn giải</th><th className="p-3 text-right">Số tiền</th><th className="p-3">Ngày</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {myLedger.map((e) => (
              <tr key={e.id}>
                <td className="p-3 font-mono">{e.transactionCode}</td>
                <td className="p-3 font-mono">{e.entryType}</td>
                <td className="p-3">{e.reference}</td>
                <td className={`p-3 text-right font-mono font-semibold ${e.amount >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'}`}>{e.amount >= 0 ? '+' : ''}{formatMoney(e.amount)}</td>
                <td className="p-3 font-mono">{formatDate(e.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const PartnerJobsAndWorkOrdersPage: React.FC<{ tab?: 'jobs' | 'work-orders' }> = ({ tab = 'jobs' }) => {
  const { db, profile } = useActivePartnerProfile();
  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const [propPrice, setPropPrice] = useState(5000000);
  const [propDays, setPropDays] = useState(10);
  const [propNote, setPropNote] = useState('Cam kết bàn giao đúng hạn theo phạm vi công việc.');
  const [dlvTitle, setDlvTitle] = useState('Bản bàn giao demo v1');
  const [dlvUrl, setDlvUrl] = useState('https://preview.example.com/demo');

  if (!profile) return <PartnerAccessDeniedCard />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Briefcase className="w-6 h-6 text-[#155EEF]" />
        <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">
          {tab === 'jobs' ? 'Bảng Công việc Dịch vụ (Job Board)' : 'Work Orders & Bàn giao Nghiệm thu'}
        </h1>
      </div>

      {tab === 'jobs' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {db.v11.serviceJobs.map((j) => (
            <div key={j.id} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <p className="font-mono text-[#155EEF]">{j.code} · {j.serviceCategory} · {j.workMode}</p>
                <StatusText status={j.jobStatus} />
              </div>
              <h2 className="text-sm font-bold text-[#081B33] dark:text-white">{j.title}</h2>
              <p className="text-[#667085]">{j.requiredSkills.join(' · ')}</p>
              <p className="font-mono font-semibold text-[#081B33] dark:text-white">Ngân sách: {formatMoney(j.budgetMin)} – {formatMoney(j.budgetMax)}</p>
              {j.jobStatus === 'open' && (
                selectedJobId === j.id ? (
                  <div className="pt-2 space-y-2 border-t border-[#E4E7EC]">
                    <div className="grid grid-cols-2 gap-2">
                      <input type="number" value={propPrice} onChange={(e) => setPropPrice(Number(e.target.value) || 0)} className="px-2.5 py-1.5 font-mono border border-[#E4E7EC] rounded" placeholder="Báo giá (VND)" />
                      <input type="number" value={propDays} onChange={(e) => setPropDays(Number(e.target.value) || 1)} className="px-2.5 py-1.5 font-mono border border-[#E4E7EC] rounded" placeholder="Số ngày" />
                    </div>
                    <input value={propNote} onChange={(e) => setPropNote(e.target.value)} className="w-full px-2.5 py-1.5 border border-[#E4E7EC] rounded" />
                    <button
                      onClick={() => {
                        v11Actions.submitJobProposal({
                          jobId: j.id,
                          jobTitle: j.title,
                          partnerId: profile.id,
                          partnerName: profile.displayName,
                          proposedPrice: propPrice,
                          proposedDays: propDays,
                          coverNote: propNote,
                        });
                        setSelectedJobId('');
                      }}
                      className="px-3 py-1.5 bg-[#155EEF] text-white font-semibold rounded"
                    >
                      Gửi đề xuất
                    </button>
                  </div>
                ) : (
                  <button onClick={() => { setSelectedJobId(j.id); setPropPrice(Math.round((j.budgetMin + j.budgetMax) / 2)); }} className="px-3 py-1.5 bg-[#081B33] text-white font-semibold rounded">
                    Gửi đề xuất nhận việc
                  </button>
                )
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {getAccessibleWorkOrders(db, {
            activeRole: useNexoStore.getState().activeRole,
            activePartnerProfileId: profile?.id || null,
            activeOrgId: useNexoStore.getState().activeOrgId,
          }).length === 0 ? (
            <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-8 text-center text-xs text-[#667085]">
              Không có Work Order nào thuộc phạm vi quyền của hồ sơ hiện tại.
            </div>
          ) : (
            getAccessibleWorkOrders(db, {
              activeRole: useNexoStore.getState().activeRole,
              activePartnerProfileId: profile?.id || null,
              activeOrgId: useNexoStore.getState().activeOrgId,
            }).map((wo) => (
            <div key={wo.id} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-[#155EEF]">{wo.code} · {wo.partnerName}</p>
                  <h2 className="text-sm font-bold text-[#081B33] dark:text-white mt-0.5">{wo.title}</h2>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-[#081B33] dark:text-white">{formatMoney(wo.agreedCost)}</p>
                  <StatusText status={wo.workOrderStatus} />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <input value={dlvTitle} onChange={(e) => setDlvTitle(e.target.value)} className="px-2.5 py-1.5 border border-[#E4E7EC] dark:border-slate-700 rounded bg-transparent" placeholder="Tiêu đề bàn giao" />
                <input value={dlvUrl} onChange={(e) => setDlvUrl(e.target.value)} className="px-2.5 py-1.5 border border-[#E4E7EC] dark:border-slate-700 rounded bg-transparent" placeholder="Link preview mẫu" />
                <button onClick={() => v11Actions.submitDeliverable(wo.id, dlvTitle, dlvUrl, 'Gửi bàn giao từ Partner Portal')} className="px-3 py-1.5 bg-[#155EEF] text-white font-semibold rounded">
                  Nộp sản phẩm bàn giao
                </button>
                {wo.workOrderStatus === 'Offered' && (
                  <button onClick={() => v11Actions.updateWorkOrderStatus(wo.id, 'Accepted')} className="px-3 py-1.5 bg-[#16A34A] text-white font-semibold rounded">Nhận việc</button>
                )}
              </div>
              {wo.deliverables.length > 0 && (
                <div className="border-t border-[#E4E7EC] dark:border-slate-800 pt-2 space-y-1.5">
                  {wo.deliverables.map((d) => (
                    <div key={d.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span>v{d.version}: <strong>{d.title}</strong> ({d.previewUrl})</span>
                      <span className="font-mono text-[#667085]">Nội bộ: {d.internalStatus} · KH: {d.customerStatus}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
          )}
        </div>
      )}
    </div>
  );
};

export const PartnerStoreAndTeamPage: React.FC<{ section: 'store' | 'team' | 'academy' | 'sales-kit' }> = ({ section }) => {
  const { db, profile } = useActivePartnerProfile();
  const existingStore = profile ? db.v11.partnerStores.find((s) => s.partnerId === profile.id) : undefined;
  const [storeTitle, setStoreTitle] = useState(existingStore?.title || (profile ? `Cửa hàng ${profile.displayName}` : 'Partner Mini Store'));
  const [storeTagline, setStoreTagline] = useState(existingStore?.tagline || 'Tư vấn giải pháp số SME cùng NEXO ONE.');
  const [storeColor, setStoreColor] = useState(existingStore?.brandColor || '#155EEF');
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});

  if (!profile) return <PartnerAccessDeniedCard />;

  if (section === 'store') {
    const slug = existingStore?.slug || `store-${profile.code.toLowerCase()}`;
    return (
      <div className="space-y-5 max-w-2xl">
        <h1 className="text-2xl font-bold text-[#081B33] dark:text-white flex items-center gap-2"><Store className="w-6 h-6 text-[#155EEF]" /> Cấu hình Partner Mini Store</h1>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-6 space-y-4 text-sm">
          <div><label className="text-xs font-semibold">Tên gian hàng</label><input value={storeTitle} onChange={(e) => setStoreTitle(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md bg-transparent" /></div>
          <div><label className="text-xs font-semibold">Khẩu hiệu</label><input value={storeTagline} onChange={(e) => setStoreTagline(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md bg-transparent" /></div>
          <div className="flex items-center gap-3"><label className="text-xs font-semibold">Màu thương hiệu (White Label preview)</label><input type="color" value={storeColor} onChange={(e) => setStoreColor(e.target.value)} className="h-9 w-12" /></div>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() =>
                v11Actions.savePartnerStore({
                  id: existingStore?.id || `PST-${profile.id}`,
                  code: existingStore?.code || `STORE-${profile.code}`,
                  partnerId: profile.id,
                  slug,
                  title: storeTitle,
                  tagline: storeTagline,
                  about: profile.intro,
                  brandColor: storeColor,
                  contactEmail: profile.email,
                  contactPhone: profile.phone,
                  featuredProductIds: existingStore?.featuredProductIds || db.products.slice(0, 6).map((p) => p.id),
                  allowedCategoryIds: existingStore?.allowedCategoryIds || ['CAT-01', 'CAT-02'],
                  published: true,
                  visits: existingStore?.visits || 0,
                  leadsCount: existingStore?.leadsCount || 0,
                  ordersCount: existingStore?.ordersCount || 0,
                  revenue: existingStore?.revenue || 0,
                  status: 'active',
                  createdAt: existingStore?.createdAt || new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                  isDemo: true,
                })
              }
              className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md"
            >
              Lưu &amp; Xuất bản Mini Store
            </button>
            <Link to={`/p/${slug}`} className="px-4 py-2 text-xs font-semibold border border-[#E4E7EC] rounded-md">Xem trang /p/{slug}</Link>
          </div>
        </div>
      </div>
    );
  }

  if (section === 'team') {
    return (
      <div className="space-y-5">
        <h1 className="text-2xl font-bold text-[#081B33] dark:text-white flex items-center gap-2"><Users className="w-6 h-6 text-[#155EEF]" /> Đội ngũ Agency</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!memberName.trim() || !memberEmail.trim()) return;
            v11Actions.addAgencyMember({ partnerId: profile.id, fullName: memberName, email: memberEmail, agencyRole: 'Developer', activeTasks: 0, capacityPercent: 20 });
            setMemberName(''); setMemberEmail('');
          }}
          className="flex flex-wrap gap-2 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 text-xs"
        >
          <input value={memberName} onChange={(e) => setMemberName(e.target.value)} placeholder="Họ tên thành viên" className="px-3 py-2 border border-[#E4E7EC] rounded-md bg-transparent" />
          <input value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} placeholder="Email" className="px-3 py-2 border border-[#E4E7EC] rounded-md bg-transparent" />
          <button type="submit" className="px-4 py-2 bg-[#155EEF] text-white font-semibold rounded-md">Mời thành viên (Demo)</button>
        </form>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC]"><tr><th className="p-3">Họ tên</th><th className="p-3">Email</th><th className="p-3">Vai trò Agency</th><th className="p-3 text-right">Tải công việc</th></tr></thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {db.v11.agencyTeamMembers.filter((m) => m.partnerId === profile.id).length === 0 ? (
                <tr><td colSpan={4} className="p-6 text-center text-[#667085]">Chưa có thành viên thuộc Agency này.</td></tr>
              ) : (
                db.v11.agencyTeamMembers
                  .filter((m) => m.partnerId === profile.id)
                  .map((m) => (
                    <tr key={m.id}><td className="p-3 font-semibold">{m.fullName}</td><td className="p-3">{m.email}</td><td className="p-3">{m.agencyRole}</td><td className="p-3 text-right font-mono">{m.activeTasks} task · {m.capacityPercent}%</td></tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'academy') {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white flex items-center gap-2"><GraduationCap className="w-6 h-6 text-[#155EEF]" /> Học viện Đối tác (Partner Academy)</h1>
          <p className="text-xs text-[#667085] mt-1">Chứng nhận cấp sau bài kiểm tra là chứng nhận đào tạo nội bộ mô phỏng (Demo).</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {db.v11.partnerCourses.map((c) => {
            const enr = db.v11.partnerEnrollments.find((e) => e.partnerId === profile.id && e.courseId === c.id);
            return (
              <div key={c.id} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="font-mono text-[#155EEF]">{c.code} · {c.category} · {c.durationMinutes} phút</span>
                  {enr?.completed && <span className="font-semibold text-[#16A34A]">Đã hoàn thành ({enr.demoCertificateCode})</span>}
                </div>
                <h2 className="text-sm font-bold text-[#081B33] dark:text-white">{c.title}</h2>
                <p className="text-[#667085]">{c.summary}</p>
                <div className="pt-2 border-t border-[#E4E7EC] dark:border-slate-800 space-y-1.5">
                  <p className="font-semibold">Quiz: {c.quizQuestion}</p>
                  {c.quizOptions.map((opt, idx) => (
                    <label key={opt} className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name={`q-${c.id}`} checked={(selectedAnswers[c.id] ?? -1) === idx} onChange={() => setSelectedAnswers({ ...selectedAnswers, [c.id]: idx })} className="accent-[#155EEF]" />
                      <span>{opt}</span>
                    </label>
                  ))}
                  <button onClick={() => v11Actions.completeCourseQuiz(profile.id, c.id, selectedAnswers[c.id] ?? 0)} className="mt-2 px-3 py-1.5 bg-[#155EEF] text-white font-semibold rounded">
                    Nộp bài &amp; Cấp chứng nhận Demo
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#081B33] dark:text-white flex items-center gap-2"><FileText className="w-6 h-6 text-[#155EEF]" /> Partner Sales Kit ({db.v11.salesMaterials.length} tài liệu)</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {db.v11.salesMaterials.map((m) => (
          <div key={m.id} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-2 text-xs">
            <p className="font-mono text-[#155EEF]">{m.code} · {m.materialType} · {m.version}</p>
            <h2 className="text-sm font-bold text-[#081B33] dark:text-white">{m.title}</h2>
            <p className="text-[#667085] whitespace-pre-line line-clamp-3">{m.sampleContent}</p>
            <button
              onClick={() => downloadCsv(`${m.code}.txt`, [[m.sampleContent]])}
              className="inline-flex items-center gap-1 text-[#155EEF] font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> Tải mẫu (Demo)
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
