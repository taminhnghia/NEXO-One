import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Plus, Search, Tag, FileText, BookOpen, HelpCircle, Briefcase, Check } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { StatusText } from '../../components/common/StatusText';
import { formatDate, formatMoney, genId, matchesSearch } from '../../utils/format';
import type { Coupon, Organization } from '../../types';

export const AdminCustomersPage: React.FC = () => {
  const customers = useNexoStore((s) => s.db.customers);
  const organizations = useNexoStore((s) => s.db.organizations);
  const upsertOrganization = useNexoStore((s) => s.upsertOrganization);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);

  const [tab, setTab] = useState<'customers' | 'organizations'>('customers');
  const [query, setQuery] = useState('');
  const [segment, setSegment] = useState<string>('ALL');
  const [showOrgForm, setShowOrgForm] = useState(false);
  const [orgForm, setOrgForm] = useState({
    name: '',
    taxCode: '',
    industry: 'F&B & Chuỗi bán lẻ',
    size: 'sme' as Organization['size'],
    employeeCount: 25,
    branchCount: 2,
    email: '',
    phone: '',
    address: '',
  });

  const filteredCustomers = useMemo(
    () =>
      customers.filter((c) => {
        if (segment !== 'ALL' && c.segment !== segment) return false;
        if (!query.trim()) return true;
        return matchesSearch(c.fullName, query) || matchesSearch(c.companyName, query) || matchesSearch(c.email, query);
      }),
    [customers, query, segment]
  );

  const filteredOrgs = useMemo(
    () =>
      organizations.filter((o) => {
        if (!query.trim()) return true;
        return matchesSearch(o.name, query) || matchesSearch(o.taxCode, query) || matchesSearch(o.industry, query);
      }),
    [organizations, query]
  );

  const handleAddOrg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgForm.name.trim() || !orgForm.email.trim()) return;
    const now = new Date().toISOString();
    upsertOrganization({
      id: genId('ORG'),
      code: `ORG-${String(organizations.length + 1).padStart(3, '0')}`,
      name: orgForm.name.trim(),
      taxCode: orgForm.taxCode.trim() || '0310000000',
      industry: orgForm.industry,
      size: orgForm.size,
      employeeCount: Number(orgForm.employeeCount) || 10,
      branchCount: Number(orgForm.branchCount) || 1,
      email: orgForm.email.trim(),
      phone: orgForm.phone.trim() || '0900000000',
      address: orgForm.address.trim() || 'TP. Hồ Chí Minh',
      ownerUserId: 'USR-OWNER',
      status: 'active',
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    });
    setOrgForm({
      name: '',
      taxCode: '',
      industry: 'F&B & Chuỗi bán lẻ',
      size: 'sme',
      employeeCount: 25,
      branchCount: 2,
      email: '',
      phone: '',
      address: '',
    });
    setShowOrgForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101828] dark:text-white tracking-tight">Khách hàng & Doanh nghiệp</h1>
          <p className="text-sm text-[#667085] dark:text-slate-400 mt-1">
            {customers.length} hồ sơ khách hàng · {organizations.length} tổ chức đa tenant (dữ liệu Demo)
          </p>
        </div>
        <button
          onClick={() => {
            setTab('organizations');
            setShowOrgForm((v) => !v);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
        >
          <Plus className="w-4 h-4" />
          Thêm doanh nghiệp
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E7EC] dark:border-slate-800 pb-3">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setTab('customers')}
            className={`text-sm font-medium pb-2 border-b-2 transition-colors ${
              tab === 'customers'
                ? 'border-[#155EEF] text-[#155EEF] dark:text-[#60A5FA]'
                : 'border-transparent text-[#667085] hover:text-[#101828] dark:hover:text-white'
            }`}
          >
            Khách hàng ({customers.length})
          </button>
          <button
            onClick={() => setTab('organizations')}
            className={`text-sm font-medium pb-2 border-b-2 transition-colors ${
              tab === 'organizations'
                ? 'border-[#155EEF] text-[#155EEF] dark:text-[#60A5FA]'
                : 'border-transparent text-[#667085] hover:text-[#101828] dark:hover:text-white'
            }`}
          >
            Tổ chức / Tenant ({organizations.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {tab === 'customers' && (
            <select
              aria-label="Lọc phân khúc"
              value={segment}
              onChange={(e) => setSegment(e.target.value)}
              className="px-3 py-1.5 text-sm bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-700 rounded-md text-[#101828] dark:text-white"
            >
              <option value="ALL">Mọi phân khúc</option>
              <option value="Personal">Personal</option>
              <option value="Startup">Startup</option>
              <option value="SME">SME</option>
              <option value="Enterprise">Enterprise</option>
            </select>
          )}
          <div className="relative">
            <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên, email, MST..."
              className="pl-9 pr-3 py-1.5 text-sm bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-700 rounded-md text-[#101828] dark:text-white w-56"
            />
          </div>
        </div>
      </div>

      {showOrgForm && (
        <form
          onSubmit={handleAddOrg}
          className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#101828] dark:text-white">Tạo tổ chức doanh nghiệp mới</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#344054] dark:text-slate-300 mb-1">Tên doanh nghiệp *</label>
              <input
                required
                value={orgForm.name}
                onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
                placeholder="VD: Công ty TNHH Sao Việt"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#344054] dark:text-slate-300 mb-1">Mã số thuế</label>
              <input
                value={orgForm.taxCode}
                onChange={(e) => setOrgForm({ ...orgForm, taxCode: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
                placeholder="0316xxxxxx"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#344054] dark:text-slate-300 mb-1">Email quản trị *</label>
              <input
                required
                type="email"
                value={orgForm.email}
                onChange={(e) => setOrgForm({ ...orgForm, email: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
                placeholder="ops@company.example"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#344054] dark:text-slate-300 mb-1">Ngành nghề</label>
              <input
                value={orgForm.industry}
                onChange={(e) => setOrgForm({ ...orgForm, industry: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#344054] dark:text-slate-300 mb-1">Quy mô</label>
              <select
                value={orgForm.size}
                onChange={(e) => setOrgForm({ ...orgForm, size: e.target.value as Organization['size'] })}
                className="w-full px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
              >
                <option value="individual">Individual</option>
                <option value="startup">Startup</option>
                <option value="sme">SME</option>
                <option value="enterprise">Enterprise</option>
                <option value="group">Group</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#344054] dark:text-slate-300 mb-1">Số chi nhánh</label>
              <input
                type="number"
                min={1}
                value={orgForm.branchCount}
                onChange={(e) => setOrgForm({ ...orgForm, branchCount: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowOrgForm(false)}
              className="px-4 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md"
            >
              Hủy
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md">
              Lưu doanh nghiệp
            </button>
          </div>
        </form>
      )}

      {tab === 'customers' ? (
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 text-xs text-[#667085] dark:text-slate-400 border-b border-[#E4E7EC] dark:border-slate-800">
              <tr>
                <th className="px-4 py-3 font-medium">Khách hàng</th>
                <th className="px-4 py-3 font-medium">Doanh nghiệp</th>
                <th className="px-4 py-3 font-medium">Phân khúc</th>
                <th className="px-4 py-3 font-medium text-right">Dịch vụ đang dùng</th>
                <th className="px-4 py-3 font-medium text-right">Tổng chi tiêu</th>
                <th className="px-4 py-3 font-medium">Phụ trách</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {filteredCustomers.map((c) => (
                <tr key={c.id} className="hover:bg-[#F7F9FC]/60 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <Link to={`/admin/customers/${encodeURIComponent(c.id)}`} className="font-medium text-[#155EEF] hover:underline">
                      {c.fullName}
                    </Link>
                    <div className="text-xs text-[#667085]">{c.email}</div>
                  </td>
                  <td className="px-4 py-3 text-[#344054] dark:text-slate-300">{c.companyName}</td>
                  <td className="px-4 py-3 text-xs font-medium text-[#344054] dark:text-slate-300">{c.segment}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{c.activeServicesCount}</td>
                  <td className="px-4 py-3 text-right font-medium tabular-nums text-[#101828] dark:text-white">
                    {formatMoney(c.totalSpent, currency, currencies)}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#667085]">{c.accountOwner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 text-xs text-[#667085] dark:text-slate-400 border-b border-[#E4E7EC] dark:border-slate-800">
              <tr>
                <th className="px-4 py-3 font-medium">Mã / Tổ chức</th>
                <th className="px-4 py-3 font-medium">MST</th>
                <th className="px-4 py-3 font-medium">Ngành nghề</th>
                <th className="px-4 py-3 font-medium">Quy mô</th>
                <th className="px-4 py-3 font-medium text-right">Nhân sự / Chi nhánh</th>
                <th className="px-4 py-3 font-medium">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {filteredOrgs.map((o) => (
                <tr key={o.id} className="hover:bg-[#F7F9FC]/60 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#101828] dark:text-white">{o.name}</div>
                    <div className="text-xs font-mono text-[#667085]">{o.code} · {o.email}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{o.taxCode}</td>
                  <td className="px-4 py-3 text-xs">{o.industry}</td>
                  <td className="px-4 py-3 text-xs uppercase">{o.size}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-xs">
                    {o.employeeCount} NS / {o.branchCount} CN
                  </td>
                  <td className="px-4 py-3">
                    <StatusText status={o.status} />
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

export const AdminCouponsPage: React.FC = () => {
  const coupons = useNexoStore((s) => s.db.coupons);
  const toggleCouponStatus = useNexoStore((s) => s.toggleCouponStatus);
  const upsertCoupon = useNexoStore((s) => s.upsertCoupon);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    code: '',
    name: '',
    discountType: 'percent' as Coupon['discountType'],
    value: 10,
    minOrderValue: 1000000,
    usageLimit: 100,
    validUntil: '2027-06-30',
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = form.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleanCode || !form.name.trim()) return;
    const now = new Date().toISOString();
    upsertCoupon({
      id: genId('CPN'),
      code: cleanCode,
      name: form.name.trim(),
      discountType: form.discountType,
      value: Number(form.value) || 0,
      minOrderValue: Number(form.minOrderValue) || 0,
      maxDiscount: form.discountType === 'percent' ? 5000000 : undefined,
      usageLimit: Number(form.usageLimit) || 100,
      usedCount: 0,
      validUntil: form.validUntil,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    });
    setForm({
      code: '',
      name: '',
      discountType: 'percent',
      value: 10,
      minOrderValue: 1000000,
      usageLimit: 100,
      validUntil: '2027-06-30',
    });
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101828] dark:text-white tracking-tight">Mã giảm giá & Khuyến mãi</h1>
          <p className="text-sm text-[#667085] dark:text-slate-400 mt-1">
            Quản lý voucher áp dụng tại giỏ hàng và thanh toán Demo.
          </p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
        >
          <Plus className="w-4 h-4" />
          Tạo mã giảm giá
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Mã voucher *</label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="VD: NEXO2027"
                className="w-full px-3 py-2 text-sm font-mono border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Tên chương trình *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ưu đãi đầu năm"
                className="w-full px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Loại giảm</label>
              <select
                value={form.discountType}
                onChange={(e) => setForm({ ...form, discountType: e.target.value as Coupon['discountType'] })}
                className="w-full px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
              >
                <option value="percent">Theo phần trăm (%)</option>
                <option value="fixed">Số tiền cố định (VND)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Giá trị giảm</label>
              <input
                type="number"
                min={1}
                value={form.value}
                onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Đơn tối thiểu (VND)</label>
              <input
                type="number"
                min={0}
                value={form.minOrderValue}
                onChange={(e) => setForm({ ...form, minOrderValue: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Hạn sử dụng</label>
              <input
                type="date"
                value={form.validUntil}
                onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md">
              Hủy
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md">
              Lưu mã
            </button>
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 text-xs text-[#667085] dark:text-slate-400 border-b border-[#E4E7EC] dark:border-slate-800">
            <tr>
              <th className="px-4 py-3 font-medium">Mã</th>
              <th className="px-4 py-3 font-medium">Chương trình</th>
              <th className="px-4 py-3 font-medium">Mức giảm</th>
              <th className="px-4 py-3 font-medium text-right">Đơn tối thiểu</th>
              <th className="px-4 py-3 font-medium text-right">Đã dùng</th>
              <th className="px-4 py-3 font-medium">Hạn</th>
              <th className="px-4 py-3 font-medium">Trạng thái</th>
              <th className="px-4 py-3 font-medium text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {coupons.map((cp) => (
              <tr key={cp.id}>
                <td className="px-4 py-3 font-mono font-semibold text-[#155EEF] dark:text-[#60A5FA]">
                  <span className="inline-flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    {cp.code}
                  </span>
                </td>
                <td className="px-4 py-3 font-medium text-[#101828] dark:text-white">{cp.name}</td>
                <td className="px-4 py-3 tabular-nums">
                  {cp.discountType === 'percent' ? `${cp.value}%` : formatMoney(cp.value, currency, currencies)}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{formatMoney(cp.minOrderValue, currency, currencies)}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {cp.usedCount} / {cp.usageLimit}
                </td>
                <td className="px-4 py-3 text-xs text-[#667085]">{formatDate(cp.validUntil)}</td>
                <td className="px-4 py-3">
                  <StatusText status={cp.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => toggleCouponStatus(cp.id)}
                    className="text-xs font-medium text-[#155EEF] hover:underline"
                  >
                    {cp.status === 'active' ? 'Tạm dừng' : 'Kích hoạt'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminContentPage: React.FC = () => {
  const blogPosts = useNexoStore((s) => s.db.blogPosts);
  const knowledgeArticles = useNexoStore((s) => s.db.knowledgeArticles);
  const faqs = useNexoStore((s) => s.db.faqs);
  const portfolio = useNexoStore((s) => s.db.portfolioItems);
  const [tab, setTab] = useState<'blog' | 'kb' | 'faq' | 'portfolio'>('blog');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#101828] dark:text-white tracking-tight">Kho nội dung & Tri thức</h1>
        <p className="text-sm text-[#667085] dark:text-slate-400 mt-1">
          {blogPosts.length} bài blog · {knowledgeArticles.length} bài hướng dẫn · {faqs.length} FAQ · {portfolio.length} dự án mẫu
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-4 border-b border-[#E4E7EC] dark:border-slate-800">
        {[
          { id: 'blog', label: `Blog (${blogPosts.length})`, icon: FileText },
          { id: 'kb', label: `Knowledge Base (${knowledgeArticles.length})`, icon: BookOpen },
          { id: 'faq', label: `FAQ (${faqs.length})`, icon: HelpCircle },
          { id: 'portfolio', label: `Portfolio (${portfolio.length})`, icon: Briefcase },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as 'blog' | 'kb' | 'faq' | 'portfolio')}
              className={`inline-flex items-center gap-1.5 text-sm font-medium pb-3 border-b-2 transition-colors ${
                tab === item.id
                  ? 'border-[#155EEF] text-[#155EEF] dark:text-[#60A5FA]'
                  : 'border-transparent text-[#667085] hover:text-[#101828] dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        {tab === 'blog' && (
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 text-xs text-[#667085] border-b border-[#E4E7EC] dark:border-slate-800">
              <tr>
                <th className="px-4 py-3 font-medium">Tiêu đề</th>
                <th className="px-4 py-3 font-medium">Chuyên mục</th>
                <th className="px-4 py-3 font-medium">Tác giả</th>
                <th className="px-4 py-3 font-medium">Ngày đăng</th>
                <th className="px-4 py-3 font-medium">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {blogPosts.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium text-[#101828] dark:text-white">{p.title}</td>
                  <td className="px-4 py-3 text-xs text-[#667085]">{p.category}</td>
                  <td className="px-4 py-3 text-xs">{p.author}</td>
                  <td className="px-4 py-3 text-xs tabular-nums">{formatDate(p.publishedAt)}</td>
                  <td className="px-4 py-3"><StatusText status={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'kb' && (
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 text-xs text-[#667085] border-b border-[#E4E7EC] dark:border-slate-800">
              <tr>
                <th className="px-4 py-3 font-medium">Bài hướng dẫn</th>
                <th className="px-4 py-3 font-medium">Danh mục</th>
                <th className="px-4 py-3 font-medium text-right">Lượt xem (Demo)</th>
                <th className="px-4 py-3 font-medium">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {knowledgeArticles.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-medium text-[#101828] dark:text-white">{a.title}</td>
                  <td className="px-4 py-3 text-xs text-[#667085]">{a.category}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-xs">{a.views}</td>
                  <td className="px-4 py-3"><StatusText status={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {tab === 'faq' && (
          <div className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {faqs.map((f) => (
              <div key={f.id} className="p-4">
                <p className="text-xs text-[#155EEF] font-medium">{f.category}</p>
                <p className="text-sm font-semibold text-[#101828] dark:text-white mt-0.5">{f.question}</p>
                <p className="text-xs text-[#667085] dark:text-slate-400 mt-1">{f.answer}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'portfolio' && (
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 text-xs text-[#667085] border-b border-[#E4E7EC] dark:border-slate-800">
              <tr>
                <th className="px-4 py-3 font-medium">Dự án (Kịch bản Demo)</th>
                <th className="px-4 py-3 font-medium">Khách hàng</th>
                <th className="px-4 py-3 font-medium">Ngành</th>
                <th className="px-4 py-3 font-medium">Năm</th>
                <th className="px-4 py-3 font-medium">Kết quả mô phỏng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {portfolio.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3 font-medium text-[#101828] dark:text-white">{item.title}</td>
                  <td className="px-4 py-3 text-xs">{item.client}</td>
                  <td className="px-4 py-3 text-xs text-[#667085]">{item.industry}</td>
                  <td className="px-4 py-3 text-xs tabular-nums">{item.year}</td>
                  <td className="px-4 py-3 text-xs">{item.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export const CustomerOrganizationPage: React.FC = () => {
  const organizations = useNexoStore((s) => s.db.organizations);
  const users = useNexoStore((s) => s.db.users);
  const activeOrgId = useNexoStore((s) => s.activeOrgId);
  const setActiveOrgId = useNexoStore((s) => s.setActiveOrgId);
  const upsertOrganization = useNexoStore((s) => s.upsertOrganization);

  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [taxCode, setTaxCode] = useState('');
  const [email, setEmail] = useState('');
  const [industry, setIndustry] = useState('Bán lẻ & F&B');

  const activeOrg = organizations.find((o) => o.id === activeOrgId) || organizations[0];

  const handleCreateOrg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const now = new Date().toISOString();
    const newOrg: Organization = {
      id: genId('ORG'),
      code: `ORG-${String(organizations.length + 1).padStart(3, '0')}`,
      name: name.trim(),
      taxCode: taxCode.trim() || '0319999888',
      industry,
      size: 'sme',
      employeeCount: 15,
      branchCount: 1,
      email: email.trim(),
      phone: '0901234567',
      address: 'TP. Hồ Chí Minh',
      ownerUserId: 'USR-OWNER',
      status: 'active',
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    };
    upsertOrganization(newOrg);
    setActiveOrgId(newOrg.id);
    setName('');
    setTaxCode('');
    setEmail('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101828] dark:text-white tracking-tight">Tổ chức & Thành viên</h1>
          <p className="text-sm text-[#667085] dark:text-slate-400 mt-1">
            Chuyển đổi giữa các doanh nghiệp / chi nhánh dưới cùng một tài khoản NEXO ONE.
          </p>
        </div>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
        >
          <Plus className="w-4 h-4" />
          Tạo tổ chức mới
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleCreateOrg} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên doanh nghiệp *"
            className="px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
          />
          <input
            value={taxCode}
            onChange={(e) => setTaxCode(e.target.value)}
            placeholder="Mã số thuế"
            className="px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
          />
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email liên hệ *"
            className="px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
          />
          <input
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="Ngành nghề"
            className="px-3 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
          />
          <div className="md:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 text-sm border border-[#E4E7EC] dark:border-slate-700 rounded-md">
              Hủy
            </button>
            <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md">
              Tạo & chuyển sang tổ chức
            </button>
          </div>
        </form>
      )}

      {activeOrg && (
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <Building2 className="w-6 h-6 text-[#155EEF] shrink-0 mt-0.5" />
              <div>
                <h2 className="text-lg font-bold text-[#101828] dark:text-white">{activeOrg.name}</h2>
                <p className="text-xs text-[#667085] mt-1">
                  MST: <span className="font-mono">{activeOrg.taxCode}</span> · {activeOrg.industry} · {activeOrg.branchCount} chi nhánh · {activeOrg.employeeCount} nhân sự
                </p>
                <p className="text-xs text-[#667085] mt-1">{activeOrg.address} · {activeOrg.email} · {activeOrg.phone}</p>
              </div>
            </div>
            <StatusText status={activeOrg.status} />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {organizations.map((org) => {
          const isSelected = org.id === activeOrgId;
          return (
            <button
              key={org.id}
              onClick={() => setActiveOrgId(org.id)}
              className={`text-left p-4 rounded-lg border transition-colors ${
                isSelected
                  ? 'border-[#155EEF] bg-[#EFF5FF]/60 dark:bg-slate-800'
                  : 'border-[#E4E7EC] dark:border-slate-800 bg-white dark:bg-[#0F172A] hover:border-[#2970FF]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#101828] dark:text-white truncate">{org.name}</span>
                {isSelected && <Check className="w-4 h-4 text-[#155EEF] shrink-0" />}
              </div>
              <p className="text-xs text-[#667085] mt-1">{org.industry} · {org.branchCount} chi nhánh</p>
              <p className="text-[11px] font-mono text-[#667085] mt-2">{org.code}</p>
            </button>
          );
        })}
      </div>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="px-4 py-3 border-b border-[#E4E7EC] dark:border-slate-800">
          <h3 className="text-sm font-semibold text-[#101828] dark:text-white">Thành viên & Phân quyền (Demo RBAC)</h3>
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 text-xs text-[#667085]">
            <tr>
              <th className="px-4 py-2.5 font-medium">Họ tên</th>
              <th className="px-4 py-2.5 font-medium">Email</th>
              <th className="px-4 py-2.5 font-medium">Vai trò hệ thống</th>
              <th className="px-4 py-2.5 font-medium">Vai trò tổ chức</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {users.filter((u) => u.organizationIds.includes(activeOrgId) || u.role === 'org_owner').map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-2.5 font-medium text-[#101828] dark:text-white">{u.fullName}</td>
                <td className="px-4 py-2.5 text-xs text-[#667085]">{u.email}</td>
                <td className="px-4 py-2.5 text-xs font-mono">{u.role}</td>
                <td className="px-4 py-2.5 text-xs">{u.orgRoles[activeOrgId] || 'member'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
