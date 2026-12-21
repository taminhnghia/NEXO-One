import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Download, Printer, Plus, Trash2, RefreshCw } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { daysUntil, formatDate, formatMoney } from '../../utils/format';
import { calculateProration } from '../../utils/pricing';
import { StatusText } from '../../components/common/StatusText';
import { A4DocumentModal, type A4DocumentData } from '../../components/common/A4DocumentModal';
import type { DigitalAssetType } from '../../types';

export const CustomerDashboardPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const activeOrgId = useNexoStore((s) => s.activeOrgId);
  const org = db.organizations.find((o) => o.id === activeOrgId) || db.organizations[0];

  const orgSubs = db.subscriptions.filter((s) => s.organizationId === activeOrgId);
  const orgAssets = db.assets.filter((a) => a.organizationId === activeOrgId);
  const orgOrders = db.orders.filter((o) => o.organizationId === activeOrgId);
  const orgProjects = db.projects.filter((p) => p.organizationId === activeOrgId);
  const orgTickets = db.tickets.filter((t) => t.organizationId === activeOrgId);

  const expiringSoon = [...orgSubs, ...orgAssets].filter((x) => {
    const dt = 'endDate' in x ? x.endDate : x.expiryDate;
    const d = daysUntil(dt);
    return d >= 0 && d <= 30;
  }).length;

  const monthlyCost = orgSubs
    .filter((s) => s.subStatus === 'Active')
    .reduce((sum, s) => sum + (s.billingCycle === 'annually' ? Math.round(s.renewalPrice / 12) : s.renewalPrice), 0);

  const chartData = [
    { name: 'Hosting/Cloud', cost: orgSubs.filter((s) => s.serviceType === 'HOSTING' || s.serviceType === 'CLOUD_SERVER').reduce((s, x) => s + x.renewalPrice, 0) },
    { name: 'Email/SaaS', cost: orgSubs.filter((s) => s.serviceType === 'EMAIL_LICENSE' || s.serviceType === 'SAAS').reduce((s, x) => s + x.renewalPrice, 0) },
    { name: 'Marketing', cost: orgSubs.filter((s) => s.serviceType === 'MARKETING_RETAINER').reduce((s, x) => s + x.renewalPrice, 0) },
    { name: 'Tài sản ngoài', cost: orgAssets.filter((a) => a.source === 'external').reduce((s, x) => s + x.renewalCost, 0) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Xin chào, {org?.name}</h1>
          <p className="text-xs text-[#667085] dark:text-slate-400 mt-1">Dữ liệu được tách biệt theo doanh nghiệp đang chọn ({org?.code} · Demo Mode).</p>
        </div>
        <div className="flex gap-2">
          <Link to="/services" className="px-3.5 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">Mua thêm dịch vụ</Link>
          <Link to="/account/assets" className="px-3.5 py-2 text-xs font-semibold border border-[#E4E7EC] dark:border-slate-700 rounded-md">Thêm tài sản số</Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Dịch vụ đang hoạt động', val: orgSubs.filter((s) => s.subStatus === 'Active').length, sub: `/ ${orgSubs.length} tổng thuê bao` },
          { label: 'Sắp hết hạn (30 ngày)', val: expiringSoon, sub: 'Tài sản & thuê bao' },
          { label: 'Chi phí định kỳ tháng', val: formatMoney(monthlyCost), sub: 'Ước tính từ dữ liệu org' },
          { label: 'Dự án / Ticket mở', val: `${orgProjects.length} / ${orgTickets.filter((t) => t.ticketStatus !== 'Closed').length}`, sub: 'Đang triển khai' },
        ].map((k) => (
          <div key={k.label} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5">
            <p className="text-xs text-[#667085] dark:text-slate-400">{k.label}</p>
            <p className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#081B33] dark:text-white mt-1.5">{k.val}</p>
            <p className="text-[11px] text-[#667085] mt-1">{k.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5">
          <h2 className="text-sm font-bold text-[#101828] dark:text-white mb-4">Cơ cấu chi phí định kỳ theo nhóm (VND)</h2>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#667085' }} />
                <YAxis tick={{ fontSize: 11, fill: '#667085' }} />
                <Tooltip formatter={(v) => formatMoney(Number(v ?? 0))} />
                <Bar dataKey="cost" fill="#155EEF" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#101828] dark:text-white">Lịch gia hạn sắp tới</h2>
          <div className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {orgAssets
              .slice()
              .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime())
              .slice(0, 5)
              .map((a) => {
                const days = daysUntil(a.expiryDate);
                return (
                  <div key={a.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#101828] dark:text-white truncate">{a.name}</p>
                      <p className="text-[#667085]">{a.provider} · {formatDate(a.expiryDate)}</p>
                    </div>
                    <span className={`font-mono font-semibold whitespace-nowrap ${days <= 7 ? 'text-[#DC2626]' : days <= 30 ? 'text-[#D97706]' : 'text-[#16A34A]'}`}>
                      {days < 0 ? 'Quá hạn' : `${days} ngày`}
                    </span>
                  </div>
                );
              })}
          </div>
          <Link to="/account/orders" className="text-xs font-semibold text-[#155EEF] hover:underline block pt-2">
            Xem {orgOrders.length} đơn hàng gần đây →
          </Link>
        </div>
      </div>
    </div>
  );
};

export const CustomerSubscriptionsPage: React.FC<{ filterType?: string; title?: string }> = ({ filterType, title = 'Thuê bao & Dịch vụ đang dùng' }) => {
  const db = useNexoStore((s) => s.db);
  const activeOrgId = useNexoStore((s) => s.activeOrgId);
  const changePlan = useNexoStore((s) => s.changeSubscriptionPlan);
  const toggleConsent = useNexoStore((s) => s.toggleAutoRenewalConsent);
  const cancelSub = useNexoStore((s) => s.requestCancelSubscription);
  const [upgradeTargetId, setUpgradeTargetId] = useState<string | null>(null);

  const list = db.subscriptions.filter(
    (s) => s.organizationId === activeOrgId && (!filterType || s.serviceType === filterType)
  );

  const targetSub = list.find((s) => s.id === upgradeTargetId);
  const proration = targetSub
    ? calculateProration(targetSub.renewalPrice, Math.round(targetSub.renewalPrice * 1.5), Math.max(1, daysUntil(targetSub.endDate)), 30)
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">{title}</h1>
          <p className="text-xs text-[#667085] mt-1">Không hiển thị điều khiển hạ tầng thật khi chưa kết nối API.</p>
        </div>
        <Link to="/services" className="px-3.5 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">Đăng ký thêm</Link>
      </div>

      {targetSub && proration && (
        <div className="p-4 bg-[#EFF5FF] dark:bg-slate-800 border border-blue-200 dark:border-slate-700 rounded-lg space-y-2 text-xs">
          <p className="font-bold text-[#081B33] dark:text-white">Xem trước nâng cấp gói: {targetSub.productName} ({targetSub.planName} → Enterprise)</p>
          <p>Khấu trừ kỳ còn lại: <strong className="font-mono">{formatMoney(proration.credit)}</strong> · Chi phí gói mới phần còn lại: <strong className="font-mono">{formatMoney(proration.newCharge)}</strong> · Chênh lệch cần thanh toán (demo): <strong className="font-mono text-[#155EEF]">{formatMoney(Math.max(0, proration.netDue))}</strong></p>
          <div className="flex gap-2 pt-1">
            <button onClick={() => { changePlan(targetSub.id, 'Enterprise', Math.round(targetSub.renewalPrice * 1.5), 'Nâng cấp có proration (Demo)'); setUpgradeTargetId(null); }} className="px-3 py-1.5 bg-[#155EEF] text-white rounded font-semibold">Xác nhận nâng cấp (Demo)</button>
            <button onClick={() => setUpgradeTargetId(null)} className="px-3 py-1.5 border border-[#E4E7EC] bg-white text-[#344054] rounded">Đóng</button>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[760px]">
          <thead>
            <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
              <th className="p-3 font-semibold">Mã / Dịch vụ</th>
              <th className="p-3 font-semibold">Gói</th>
              <th className="p-3 font-semibold">Hết hạn</th>
              <th className="p-3 font-semibold text-right">Giá gia hạn</th>
              <th className="p-3 font-semibold">Trạng thái</th>
              <th className="p-3 font-semibold">Auto-renew</th>
              <th className="p-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {list.length === 0 ? (
              <tr><td colSpan={7} className="p-8 text-center text-[#667085]">Chưa có thuê bao thuộc nhóm này.</td></tr>
            ) : (
              list.map((s) => (
                <tr key={s.id} className="hover:bg-[#F7F9FC]/60 dark:hover:bg-slate-800/40">
                  <td className="p-3">
                    <p className="font-mono text-[#667085]">{s.code}</p>
                    <p className="font-semibold text-[#101828] dark:text-white">{s.productName}</p>
                  </td>
                  <td className="p-3">{s.planName} · {s.billingCycle}</td>
                  <td className="p-3 font-mono tabular-nums">{formatDate(s.endDate)} ({daysUntil(s.endDate)}d)</td>
                  <td className="p-3 text-right font-mono tabular-nums">{formatMoney(s.renewalPrice)}</td>
                  <td className="p-3"><StatusText status={s.subStatus} /></td>
                  <td className="p-3">
                    <input type="checkbox" checked={s.autoRenewalConsent} onChange={() => toggleConsent(s.id)} className="accent-[#155EEF]" aria-label="Đồng ý tự động gia hạn" />
                  </td>
                  <td className="p-3 text-right whitespace-nowrap space-x-2">
                    <Link
                      to={`/account/renewals?subscriptionId=${encodeURIComponent(s.id)}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#155EEF] text-white rounded font-medium hover:bg-[#2970FF]"
                    >
                      <RefreshCw className="w-3 h-3" /> Gia hạn
                    </Link>
                    <button onClick={() => setUpgradeTargetId(s.id)} className="px-2.5 py-1 border border-[#E4E7EC] dark:border-slate-700 rounded">Nâng cấp</button>
                    {s.subStatus !== 'Cancelled' && (
                      <button onClick={() => cancelSub(s.id)} className="text-[#DC2626] hover:underline">Hủy</button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const CustomerAssetsPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const activeOrgId = useNexoStore((s) => s.activeOrgId);
  const upsertAsset = useNexoStore((s) => s.upsertAsset);
  const deleteAsset = useNexoStore((s) => s.deleteAsset);
  const addToast = useNexoStore((s) => s.addToast);

  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    assetType: 'Domain' as DigitalAssetType,
    provider: 'Nhà cung cấp ngoài',
    responsiblePerson: 'Lê Hoàng Nam',
    expiryDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    renewalCost: 550000,
    notes: '',
  });

  const orgAssets = useMemo(
    () => db.assets.filter((a) => a.organizationId === activeOrgId),
    [db.assets, activeOrgId]
  );

  const annualCost = orgAssets.reduce((s, a) => s + (a.billingCycle === 'monthly' ? a.renewalCost * 12 : a.renewalCost), 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    upsertAsset({
      organizationId: activeOrgId,
      name: form.name,
      assetType: form.assetType,
      provider: form.provider,
      source: 'external',
      relatedUrl: '',
      responsiblePerson: form.responsiblePerson,
      purchaseDate: new Date().toISOString(),
      expiryDate: new Date(form.expiryDate).toISOString(),
      acquisitionCost: form.renewalCost,
      renewalCost: form.renewalCost,
      billingCycle: 'annually',
      notes: form.notes || 'Không lưu mật khẩu/private key dưới dạng plaintext.',
      tags: [form.assetType, 'External'],
      reminderDays: [60, 30, 15, 7, 3, 1],
      status: daysUntil(form.expiryDate) <= 7 ? 'expiring_soon' : 'active',
    });
    setForm({ ...form, name: '', notes: '' });
    setShowAdd(false);
  };

  const handleExportCsv = () => {
    const header = 'Ma,Ten,Loai,NhaCungCap,Nguon,HetHan,ChiPhiGiaHan';
    const rows = orgAssets.map((a) => `${a.code},"${a.name}",${a.assetType},"${a.provider}",${a.source},${a.expiryDate.slice(0, 10)},${a.renewalCost}`);
    const blob = new Blob([`${header}\n${rows.join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nexo-digital-assets.csv';
    link.click();
    URL.revokeObjectURL(url);
    addToast({ type: 'success', title: 'Đã xuất file CSV tài sản số.' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Quản lý Tài sản số &amp; Lịch Gia hạn</h1>
          <p className="text-xs text-[#667085] mt-1">
            Tổng chi phí gia hạn năm ước tính: <strong className="font-mono text-[#155EEF]">{formatMoney(annualCost)}</strong> · Nhắc trước 60/30/15/7/3/1 ngày.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setView(view === 'list' ? 'calendar' : 'list')} className="px-3 py-2 text-xs font-medium border border-[#E4E7EC] dark:border-slate-700 rounded-md">
            {view === 'list' ? 'Xem Renewal Calendar' : 'Xem Danh sách'}
          </button>
          <button onClick={handleExportCsv} className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium border border-[#E4E7EC] dark:border-slate-700 rounded-md">
            <Download className="w-3.5 h-3.5" /> Xuất CSV
          </button>
          <button onClick={() => setShowAdd((o) => !o)} className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
            <Plus className="w-3.5 h-3.5" /> Thêm tài sản ngoài
          </button>
        </div>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-700 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <input required placeholder="Tên tài sản (VD: domain.com)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
          <select value={form.assetType} onChange={(e) => setForm({ ...form, assetType: e.target.value as DigitalAssetType })} className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800">
            {['Domain', 'Hosting', 'Cloud', 'SSL', 'Website', 'Email', 'Software', 'License', 'Social Page', 'Advertising Account', 'Brand Asset'].map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <input placeholder="Nhà cung cấp" value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
          <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
          <input type="number" placeholder="Chi phí gia hạn" value={form.renewalCost} onChange={(e) => setForm({ ...form, renewalCost: Number(e.target.value) || 0 })} className="px-3 py-2 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent" />
          <button type="submit" className="px-4 py-2 bg-[#155EEF] text-white font-semibold rounded-md">Lưu vào lịch gia hạn</button>
          <p className="sm:col-span-3 text-[11px] text-[#DC2626]">Lưu ý bảo mật: Tuyệt đối không nhập mật khẩu, API key hoặc private key vào ghi chú.</p>
        </form>
      )}

      {view === 'calendar' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {orgAssets
            .slice()
            .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime())
            .map((a) => {
              const d = daysUntil(a.expiryDate);
              return (
                <div key={a.id} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="font-mono text-[#667085]">{formatDate(a.expiryDate)}</span>
                    <span className={`font-semibold ${d <= 7 ? 'text-[#DC2626]' : d <= 30 ? 'text-[#D97706]' : 'text-[#16A34A]'}`}>
                      {d < 0 ? 'Quá hạn' : `Còn ${d} ngày`}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[#081B33] dark:text-white">{a.name}</p>
                  <p className="text-[#667085]">{a.assetType} · {a.provider}</p>
                  <p className="font-mono font-semibold">{formatMoney(a.renewalCost)} / kỳ</p>
                </div>
              );
            })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[740px]">
            <thead>
              <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
                <th className="p-3 font-semibold">Tài sản số</th>
                <th className="p-3 font-semibold">Loại</th>
                <th className="p-3 font-semibold">Nguồn / NCC</th>
                <th className="p-3 font-semibold">Hết hạn</th>
                <th className="p-3 font-semibold text-right">Gia hạn</th>
                <th className="p-3 font-semibold text-right">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {orgAssets.map((a) => (
                <tr key={a.id}>
                  <td className="p-3 font-semibold text-[#101828] dark:text-white">{a.name}</td>
                  <td className="p-3">{a.assetType}</td>
                  <td className="p-3">{a.source === 'external' ? 'Bên ngoài' : 'NEXO ONE'} · {a.provider}</td>
                  <td className="p-3 font-mono tabular-nums">{formatDate(a.expiryDate)} ({daysUntil(a.expiryDate)}d)</td>
                  <td className="p-3 text-right font-mono tabular-nums">{formatMoney(a.renewalCost)}</td>
                  <td className="p-3 text-right">
                    <button onClick={() => deleteAsset(a.id)} className="p-1 text-[#667085] hover:text-[#DC2626]" aria-label="Xóa tài sản"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const CustomerOrdersPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const activeOrgId = useNexoStore((s) => s.activeOrgId);
  const [doc, setDoc] = useState<A4DocumentData | null>(null);
  const orders = db.orders.filter((o) => o.organizationId === activeOrgId);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Đơn hàng ({orders.length})</h1>
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
              <th className="p-3 font-semibold">Mã đơn</th>
              <th className="p-3 font-semibold">Sản phẩm</th>
              <th className="p-3 font-semibold">Ngày tạo</th>
              <th className="p-3 font-semibold text-right">Tổng tiền</th>
              <th className="p-3 font-semibold">Trạng thái</th>
              <th className="p-3 font-semibold text-right">Chứng từ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="p-3 font-mono font-semibold text-[#155EEF]">{o.code}</td>
                <td className="p-3">{o.items.map((i) => i.productName).join(', ')}</td>
                <td className="p-3 font-mono tabular-nums">{formatDate(o.createdAt)}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold">{formatMoney(o.pricing.totalFirstPayment)}</td>
                <td className="p-3"><StatusText status={o.orderStatus} /></td>
                <td className="p-3 text-right">
                  <button
                    onClick={() =>
                      setDoc({
                        docType: 'XÁC NHẬN ĐƠN HÀNG (DEMO)',
                        docNumber: o.code,
                        date: o.createdAt,
                        title: `Đơn hàng dịch vụ ${o.code}`,
                        customerName: o.customerName,
                        customerEmail: o.customerEmail,
                        taxCode: o.taxCode,
                        address: o.billingAddress,
                        items: o.items.map((it) => ({ name: it.productName, qty: it.quantity, unitPrice: it.unitPrice, setupFee: it.setupFee, total: it.lineTotal })),
                        subtotal: o.pricing.subtotalFirstPayment + o.pricing.setupFeesTotal,
                        discount: o.pricing.discountAmount,
                        taxRate: o.pricing.taxRate,
                        taxAmount: o.pricing.taxAmount,
                        total: o.pricing.totalFirstPayment,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#E4E7EC] dark:border-slate-700 rounded hover:border-[#155EEF]"
                  >
                    <Printer className="w-3 h-3" /> In PDF A4
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <A4DocumentModal doc={doc} onClose={() => setDoc(null)} />
    </div>
  );
};

export const CustomerDownloadsPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const activeOrgId = useNexoStore((s) => s.activeOrgId);
  const incrementDownload = useNexoStore((s) => s.incrementDownload);
  const addToast = useNexoStore((s) => s.addToast);
  const list = db.downloads.filter((d) => d.organizationId === activeOrgId);

  const triggerDownload = (dl: typeof list[0]) => {
    incrementDownload(dl.id);
    const content = `NEXO ONE V1.0 — DIGITAL MARKETPLACE SAMPLE FILE (DEMO)\n\nSản phẩm: ${dl.productName}\nLicense Key (DEMO): ${dl.licenseKey}\nPhiên bản: ${dl.version}\n\nLưu ý: Đây là file mẫu minh họa hợp lệ cho luồng mua hàng & tải xuống trong Demo Mode.`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = dl.fileName;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ type: 'success', title: `Đã tải file mẫu: ${dl.fileName}` });
  };

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Tài nguyên &amp; Downloads ({list.length})</h1>
      {list.length === 0 ? (
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-10 text-center text-sm text-[#667085]">
          Chưa có sản phẩm số nào cho doanh nghiệp này. <Link to="/marketplace" className="text-[#155EEF] font-semibold">Mua thử tại Marketplace →</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {list.map((dl) => (
            <div key={dl.id} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-2.5 text-xs">
              <p className="font-mono text-[#667085]">{dl.code} · v{dl.version}</p>
              <h2 className="text-sm font-bold text-[#081B33] dark:text-white">{dl.productName}</h2>
              <p className="text-[#667085]">Định dạng: {dl.fileFormat} · {dl.fileSize}</p>
              <p className="font-mono text-[11px] bg-[#F7F9FC] dark:bg-slate-800 px-2.5 py-1.5 rounded">License: {dl.licenseKey}</p>
              <div className="flex items-center justify-between pt-2">
                <span className="text-[#667085]">Đã tải: {dl.downloadsUsed}/{dl.downloadLimit}</span>
                <button
                  disabled={dl.downloadsUsed >= dl.downloadLimit}
                  onClick={() => triggerDownload(dl)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#155EEF] text-white font-semibold rounded-md disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" /> Tải file mẫu
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
