import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Globe,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingCart,
  Star,
} from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { v12Actions } from '../../stores/useV12Store';
import {
  DOMAIN_BUNDLES,
  buildDomainCartItem,
  calculateDomainTermPrice,
  getDomainExtensionMaster,
} from '../../services/domainPricingService';
import { checkDomainLive, normalizeDomainInput, type DomainLookupResult } from '../../services/domainLookupService';
import { formatMoney } from '../../utils/format';
import { SmartInterlinkSection } from '../../components/common/SmartInterlinkSection';

const SUBNAV = [
  { to: '/domains', label: 'Tổng quan' },
  { to: '/domain-search', label: 'Tra cứu trực tiếp' },
  { to: '/domains/pricing', label: 'Bảng giá' },
  { to: '/domains/transfer', label: 'Chuyển tên miền' },
  { to: '/domains/renewal', label: 'Gia hạn' },
  { to: '/domains/bulk-search', label: 'Tra cứu hàng loạt' },
  { to: '/domains/extensions', label: 'Danh mục đuôi' },
];

const DomainSubNav: React.FC<{ active: string }> = ({ active }) => (
  <div className="bg-white border-b border-[#E4E7EC]">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto">
      {SUBNAV.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          className={`px-3.5 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
            active === item.to
              ? 'border-[#155EEF] text-[#155EEF]'
              : 'border-transparent text-[#475467] hover:text-[#081B33]'
          }`}
        >
          {item.label}
        </Link>
      ))}
    </div>
  </div>
);

export const DomainLandingPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const featuredExts = useMemo(
    () => db.v12.domainExtensions.filter((e) => e.status === 'active').slice(0, 8),
    [db.v12.domainExtensions]
  );

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.trim() || 'nexoone';
    navigate(`/domain-search?q=${encodeURIComponent(clean)}`);
  };

  const handleAddBundle = (bundleName: string, extraPrice: number) => {
    const baseDomain = (query.trim() || 'doanhnghiep.vn').includes('.')
      ? query.trim().toLowerCase()
      : `${query.trim().toLowerCase() || 'doanhnghiep'}.vn`;
    const built = buildDomainCartItem(db, {
      domain: baseDomain,
      years: 1,
      actionType: 'register',
      note: `Combo: ${bundleName}`,
    });
    addToCart(built.item);
    addToCart({
      id: `BND-${Date.now()}`,
      productId: db.products.find((p) => p.serviceType === 'HOSTING')?.id || '',
      productCode: 'COMBO-BND',
      productName: `${bundleName} (${baseDomain})`,
      serviceType: 'HOSTING',
      planName: 'Combo năm đầu (Demo)',
      billingCycle: 'annually',
      quantity: 1,
      selectedConfig: { domain: baseDomain, bundle: bundleName },
      selectedAddonIds: [],
      selectedAddons: [],
      unitPrice: extraPrice,
      setupFee: 0,
      recurringUnitPrice: extraPrice,
      renewalPrice: extraPrice,
      requiresQuote: !db.products.some((p) => p.serviceType === 'HOSTING'),
      configHash: `BUNDLE:${bundleName}:${baseDomain}`,
    });
    navigate('/cart');
  };

  return (
    <div className="bg-[#F7F9FC] min-h-screen">
      <DomainSubNav active="/domains" />
      <section className="bg-[#081B33] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-mono text-[#00B8A9] uppercase tracking-wider">Trung tâm Tên miền · RDAP &amp; DNS Live</p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Đăng ký, chuyển đổi và quản lý tên miền minh bạch</h1>
            <p className="text-sm text-slate-300">
              Tra cứu trực tiếp qua RDAP / DNS-over-HTTPS và lấy giá đăng ký, gia hạn, chuyển đổi, khôi phục trực tiếp từ bảng Domain Extension Master. Mọi trạng thái đều hiển thị trung thực.
            </p>
          </div>
          <form onSubmit={handleQuickSearch} className="max-w-2xl flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Nhập tên thương hiệu hoặc tên miền (VD: tencongty.vn)"
                className="w-full pl-10 pr-4 py-3 text-sm bg-white text-[#101828] rounded-md outline-none focus:ring-2 focus:ring-[#155EEF]"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 text-sm font-semibold bg-[#155EEF] hover:bg-[#2970FF] text-white rounded-md whitespace-nowrap"
            >
              Kiểm tra trực tiếp
            </button>
          </form>
          {db.v12.domainSearchHistory.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
              <span>Tra cứu gần đây:</span>
              {db.v12.domainSearchHistory.slice(0, 5).map((h) => (
                <Link key={h.query} to={`/domain-search?q=${encodeURIComponent(h.query)}`} className="font-mono text-[#00B8A9] hover:underline">
                  {h.query}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#081B33]">Các đuôi tên miền phổ biến</h2>
            <p className="text-xs text-[#667085] mt-1">Hiển thị đồng bộ từ bảng giá Domain Extension Master ({db.v12.domainExtensions.length} đuôi).</p>
          </div>
          <Link to="/domains/pricing" className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1 hover:underline">
            Xem toàn bộ bảng giá <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {featuredExts.map((ext) => (
            <div key={ext.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Link to={`/domains/extensions/${encodeURIComponent(ext.extension.replace('.', ''))}`} className="text-xl font-bold font-mono text-[#081B33] hover:text-[#155EEF]">
                    {ext.extension}
                  </Link>
                  <span className="text-[11px] font-medium text-[#667085]">{ext.category}</span>
                </div>
                <p className="text-xs text-[#667085]">{ext.registry}</p>
              </div>
              <div className="space-y-1 border-t border-[#E4E7EC] pt-3">
                <p className="text-lg font-bold font-mono tabular-nums text-[#155EEF]">
                  {formatMoney(ext.registrationPrice, currency, currencies)}
                  <span className="text-xs font-normal text-[#667085]"> / năm đầu</span>
                </p>
                <p className="text-[11px] text-[#667085] font-mono tabular-nums">
                  Gia hạn: {formatMoney(ext.renewalPrice, currency, currencies)} · Transfer: {formatMoney(ext.transferPrice, currency, currencies)}
                </p>
              </div>
              <Link
                to={`/domain-search?ext=${encodeURIComponent(ext.extension)}`}
                className="text-xs font-semibold text-[#081B33] border border-[#D0D5DD] hover:bg-[#F7F9FC] rounded-md py-2 text-center"
              >
                Tìm đuôi {ext.extension}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14 space-y-5">
        <div>
          <h2 className="text-xl font-bold text-[#081B33]">Combo tiết kiệm (Domain Bundles)</h2>
          <p className="text-xs text-[#667085] mt-1">Kết hợp tên miền cùng Hosting, Email doanh nghiệp hoặc Website trọn gói (giá tham khảo Demo).</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DOMAIN_BUNDLES.map((b) => (
            <div key={b.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-mono text-[#00B8A9] font-semibold">Ưu đãi combo -{b.discountPct}%</p>
                <h3 className="text-base font-bold text-[#081B33]">{b.name}</h3>
                <p className="text-xs text-[#475467]">{b.summary}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[#E4E7EC]">
                <span className="text-sm font-bold font-mono tabular-nums text-[#081B33]">
                  +{formatMoney(b.extraPriceAnnual, currency, currencies)}/năm
                </span>
                <button
                  onClick={() => handleAddBundle(b.name, b.extraPriceAnnual)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
                >
                  <ShoppingCart className="w-3.5 h-3.5" /> Chọn combo
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export const DomainPricingPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const [cat, setCat] = useState('all');
  const [search, setSearch] = useState('');

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(db.v12.domainExtensions.map((e) => e.category)))],
    [db.v12.domainExtensions]
  );

  const filtered = useMemo(() => {
    return db.v12.domainExtensions.filter((e) => {
      if (e.status === 'archived') return false;
      if (cat !== 'all' && e.category !== cat) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return e.extension.toLowerCase().includes(q) || e.registry.toLowerCase().includes(q);
      }
      return true;
    });
  }, [db.v12.domainExtensions, cat, search]);

  return (
    <div className="bg-[#F7F9FC] min-h-screen">
      <DomainSubNav active="/domains/pricing" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#081B33]">Bảng giá Tên miền chính thức (Demo Master)</h1>
            <p className="text-xs text-[#667085] mt-1">
              Mọi thay đổi tại Admin Master Data áp dụng ngay cho giao dịch mới. Đơn hàng đã tạo luôn giữ nguyên snapshot giá cũ.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Lọc đuôi (.vn, .ai, .com...)"
              className="px-3 py-2 text-xs border border-[#E4E7EC] rounded-md bg-white"
            />
            <select
              value={cat}
              onChange={(e) => setCat(e.target.value)}
              className="px-3 py-2 text-xs border border-[#E4E7EC] rounded-md bg-white"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'all' ? 'Tất cả nhóm' : c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[900px]">
            <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC] text-[#344054]">
              <tr>
                <th className="p-3.5 font-semibold">Đuôi</th>
                <th className="p-3.5 font-semibold">Nhóm · Registry</th>
                <th className="p-3.5 font-semibold text-right">Đăng ký mới</th>
                <th className="p-3.5 font-semibold text-right">Gia hạn / năm</th>
                <th className="p-3.5 font-semibold text-right">Transfer</th>
                <th className="p-3.5 font-semibold text-right">Khôi phục (Restore)</th>
                <th className="p-3.5 font-semibold text-center">Thuế VAT</th>
                <th className="p-3.5 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {filtered.map((ext) => (
                <tr key={ext.id} className="hover:bg-[#F8FAFF]">
                  <td className="p-3.5">
                    <Link
                      to={`/domains/extensions/${encodeURIComponent(ext.extension.replace('.', ''))}`}
                      className="font-mono text-sm font-bold text-[#155EEF] hover:underline"
                    >
                      {ext.extension}
                    </Link>
                  </td>
                  <td className="p-3.5 text-[#475467]">
                    {ext.category} · {ext.registry}
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums font-bold text-[#081B33]">
                    {formatMoney(ext.registrationPrice, currency, currencies)}
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums">
                    {formatMoney(ext.renewalPrice, currency, currencies)}
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums">
                    {formatMoney(ext.transferPrice, currency, currencies)}
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums">
                    {formatMoney(ext.restorePrice, currency, currencies)}
                  </td>
                  <td className="p-3.5 text-center font-mono tabular-nums">{ext.taxRate}%</td>
                  <td className="p-3.5 text-right">
                    <Link
                      to={`/domain-search?ext=${encodeURIComponent(ext.extension)}`}
                      className="px-3 py-1.5 text-xs font-semibold text-[#081B33] border border-[#D0D5DD] rounded hover:bg-[#F2F4F7]"
                    >
                      Tra cứu
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const DomainTransferPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();
  const [domain, setDomain] = useState('');
  const [authCode, setAuthCode] = useState('');
  const [years, setYears] = useState(1);
  const [error, setError] = useState('');

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = domain.trim().toLowerCase();
    if (!clean.includes('.')) {
      setError('Vui lòng nhập đầy đủ tên miền (VD: tencongty.com).');
      return;
    }
    setError('');
    const built = buildDomainCartItem(db, {
      domain: clean,
      years,
      actionType: 'transfer',
      note: authCode ? `Yêu cầu chuyển đổi kèm EPP/Auth Code (mô phỏng Demo)` : 'Chờ cung cấp EPP/Auth Code',
    });
    addToCart(built.item);
    navigate('/cart');
  };

  return (
    <div className="bg-[#F7F9FC] min-h-screen">
      <DomainSubNav active="/domains/transfer" />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-[#081B33]">Chuyển tên miền về NEXO ONE (Domain Transfer)</h1>
          <p className="text-sm text-[#475467]">
            Hỗ trợ tiếp nhận yêu cầu chuyển đổi nhà đăng ký (Demo Mode). Giá Transfer lấy trực tiếp từ bảng Domain Extension Master.
          </p>
        </div>
        <form onSubmit={handleTransfer} className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4 text-sm">
          {error && <p className="text-xs text-[#DC2626] font-medium">{error}</p>}
          <div>
            <label className="block text-xs font-semibold text-[#344054] mb-1">Tên miền cần chuyển *</label>
            <input
              required
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="VD: company-example.com"
              className="w-full px-3 py-2.5 font-mono border border-[#D0D5DD] rounded-md"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#344054] mb-1">Mã EPP / Auth Code (Demo)</label>
              <input
                value={authCode}
                onChange={(e) => setAuthCode(e.target.value)}
                placeholder="Không nhập mật khẩu thật"
                className="w-full px-3 py-2.5 font-mono border border-[#D0D5DD] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#344054] mb-1">Gia hạn kèm theo</label>
              <select value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full px-3 py-2.5 border border-[#D0D5DD] rounded-md bg-white">
                <option value={1}>1 năm (mặc định)</option>
                <option value={2}>2 năm</option>
                <option value={3}>3 năm</option>
              </select>
            </div>
          </div>
          <div className="bg-[#F7F9FC] border border-[#E4E7EC] rounded-md p-4 text-xs text-[#475467] space-y-1">
            <p className="font-semibold text-[#081B33]">Lưu ý trước khi chuyển tên miền:</p>
            <p>· Đảm bảo tên miền đã mở khóa Transfer (Unlocked) tại nhà đăng ký cũ.</p>
            <p>· Không chuyển tên miền trong vòng 60 ngày kể từ lần đăng ký/chuyển gần nhất (quy định ICANN).</p>
            <p>· Thao tác này chỉ tạo đơn hàng/báo giá Demo, không gửi yêu cầu transfer thật.</p>
          </div>
          <button type="submit" className="w-full py-2.5 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md">
            Thêm yêu cầu Transfer vào giỏ hàng
          </button>
        </form>
      </div>
    </div>
  );
};

export const DomainRenewalInfoPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();
  const [domain, setDomain] = useState('');
  const [years, setYears] = useState(1);

  const handleRenewOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = domain.trim().toLowerCase();
    if (!clean.includes('.')) return;
    const built = buildDomainCartItem(db, {
      domain: clean,
      years,
      actionType: 'renewal',
    });
    addToCart(built.item);
    navigate('/cart');
  };

  return (
    <div className="bg-[#F7F9FC] min-h-screen">
      <DomainSubNav active="/domains/renewal" />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h1 className="text-2xl font-bold text-[#081B33]">Gia hạn &amp; Khôi phục tên miền</h1>
            <p className="text-sm text-[#475467]">
              Khách hàng hiện hữu nên gia hạn qua <Link to="/account/renewals" className="text-[#155EEF] font-semibold hover:underline">Trung tâm Gia hạn (Renewal Center)</Link> để liên kết đúng thuê bao và lịch sử hóa đơn.
            </p>
          </div>
          <Link to="/account/renewals" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
            <RefreshCw className="w-3.5 h-3.5" /> Mở Renewal Center
          </Link>
        </div>

        <form onSubmit={handleRenewOrder} className="bg-white border border-[#E4E7EC] rounded-lg p-6 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1">Tên miền cần gia hạn (tạo đơn lẻ)</label>
            <input required value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="VD: roarcoffee.vn" className="w-full px-3 py-2 text-sm font-mono border border-[#D0D5DD] rounded-md" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Số năm</label>
            <select value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-[#D0D5DD] rounded-md bg-white">
              {[1, 2, 3, 5].map((y) => <option key={y} value={y}>{y} năm</option>)}
            </select>
          </div>
          <button type="submit" className="py-2.5 text-sm font-semibold text-white bg-[#081B33] hover:bg-[#155EEF] rounded-md">
            Tạo đơn gia hạn
          </button>
        </form>

        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[680px]">
            <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
              <tr>
                <th className="p-3 font-semibold">Đuôi</th>
                <th className="p-3 font-semibold text-right">Giá gia hạn / năm</th>
                <th className="p-3 font-semibold text-right">Giá khôi phục (Redemption/Restore)</th>
                <th className="p-3 font-semibold">Ghi chú chính sách</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {db.v12.domainExtensions.slice(0, 12).map((e) => (
                <tr key={e.id}>
                  <td className="p-3 font-mono font-bold text-[#155EEF]">{e.extension}</td>
                  <td className="p-3 text-right font-mono tabular-nums">{formatMoney(e.renewalPrice, currency, currencies)}</td>
                  <td className="p-3 text-right font-mono tabular-nums">{formatMoney(e.restorePrice, currency, currencies)}</td>
                  <td className="p-3 text-[#667085]">{e.eligibilityRequirements}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const DomainBulkSearchPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const [rawInput, setRawInput] = useState('roarcoffee.vn\nroarcoffee.com\nnexostore.asia');
  const [results, setResults] = useState<{ domain: string; loading: boolean; result?: DomainLookupResult }[]>([]);
  const [running, setRunning] = useState(false);

  const handleBulkCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = Array.from(
      new Set(
        rawInput
          .split(/[\n,;]+/)
          .map((s) => normalizeDomainInput(s))
          .map((p) => p.exactCustomDomain || (p.baseLabel ? `${p.baseLabel}${p.detectedExt || '.com'}` : ''))
          .filter(Boolean)
      )
    ).slice(0, 15);
    if (lines.length === 0) return;

    setRunning(true);
    setResults(lines.map((domain) => ({ domain, loading: true })));
    await Promise.all(
      lines.map(async (domain) => {
        const res = await checkDomainLive(domain);
        setResults((prev) => prev.map((r) => (r.domain === domain ? { domain, loading: false, result: res } : r)));
      })
    );
    setRunning(false);
  };

  return (
    <div className="bg-[#F7F9FC] min-h-screen">
      <DomainSubNav active="/domains/bulk-search" />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33]">Tra cứu tên miền hàng loạt (tối đa 15 tên miền / lượt)</h1>
          <p className="text-xs text-[#667085] mt-1">Nhập mỗi tên miền trên 1 dòng. Sử dụng API RDAP / DNS trực tiếp.</p>
        </div>

        <form onSubmit={handleBulkCheck} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3">
          <textarea
            rows={5}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            className="w-full p-3 text-sm font-mono border border-[#D0D5DD] rounded-md"
            placeholder="tencongty.vn&#10;tencongty.com&#10;thuonghieu.ai"
          />
          <button
            type="submit"
            disabled={running}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] disabled:opacity-60 rounded-md"
          >
            {running ? 'Đang tra cứu...' : 'Kiểm tra danh sách'}
          </button>
        </form>

        {results.length > 0 && (
          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[680px]">
              <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
                <tr>
                  <th className="p-3 font-semibold">Tên miền</th>
                  <th className="p-3 font-semibold">Trạng thái</th>
                  <th className="p-3 font-semibold">Nguồn</th>
                  <th className="p-3 font-semibold text-right">Giá năm đầu</th>
                  <th className="p-3 font-semibold text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {results.map((r) => {
                  const ext = r.domain.includes('.') ? `.${r.domain.split('.').slice(1).join('.')}` : '';
                  const extM = getDomainExtensionMaster(db.v12.domainExtensions, ext);
                  const fav = db.v12.favoriteDomains.includes(r.domain);
                  return (
                    <tr key={r.domain}>
                      <td className="p-3 font-mono font-bold text-[#081B33]">{r.domain}</td>
                      <td className="p-3">
                        {r.loading ? 'Đang kiểm tra...' : r.result?.message || r.result?.status}
                      </td>
                      <td className="p-3 text-[#667085]">{r.result?.source || '—'}</td>
                      <td className="p-3 text-right font-mono tabular-nums">
                        {extM ? formatMoney(extM.registrationPrice, currency, currencies) : 'Báo giá'}
                      </td>
                      <td className="p-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => v12Actions.toggleFavoriteDomain(r.domain)}
                          className={`p-1.5 border rounded ${fav ? 'border-amber-400 text-amber-500' : 'border-[#E4E7EC] text-[#667085]'}`}
                          aria-label="Lưu yêu thích"
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                        {!r.loading && r.result?.status !== 'registered' && (
                          <button
                            onClick={() => {
                              const built = buildDomainCartItem(db, {
                                domain: r.domain,
                                extension: ext,
                                years: 1,
                                actionType: 'register',
                                lookupStatus: r.result?.status,
                              });
                              addToCart(built.item);
                              navigate('/cart');
                            }}
                            className="px-2.5 py-1.5 bg-[#155EEF] text-white font-semibold rounded"
                          >
                            {extM ? 'Thêm giỏ' : 'Báo giá'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export const DomainExtensionsDirectoryPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);

  return (
    <div className="bg-[#F7F9FC] min-h-screen">
      <DomainSubNav active="/domains/extensions" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33]">Danh mục tất cả đuôi tên miền ({db.v12.domainExtensions.length})</h1>
          <p className="text-xs text-[#667085] mt-1">Xem chi tiết điều kiện đăng ký, nhà đăng ký, thời hạn tối thiểu/tối đa và biểu phí gia hạn.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {db.v12.domainExtensions.map((e) => (
            <Link
              key={e.id}
              to={`/domains/extensions/${encodeURIComponent(e.extension.replace('.', ''))}`}
              className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-5 space-y-2 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xl font-bold font-mono text-[#155EEF]">{e.extension}</span>
                <span className="text-[11px] text-[#667085]">{e.category}</span>
              </div>
              <p className="text-xs text-[#475467]">{e.registry} · {e.country}</p>
              <p className="text-xs font-mono tabular-nums text-[#081B33]">
                ĐK: <strong>{formatMoney(e.registrationPrice, currency, currencies)}</strong> · GH: {formatMoney(e.renewalPrice, currency, currencies)}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export const DomainExtensionDetailPage: React.FC = () => {
  const { extension = 'com' } = useParams();
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const normalized = extension.startsWith('.') ? extension : `.${extension}`;
  const ext = getDomainExtensionMaster(db.v12.domainExtensions, normalized);
  const [label, setLabel] = useState('tencongty');
  const [years, setYears] = useState(1);

  if (!ext) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#081B33]">Chưa có bảng giá cho đuôi {normalized}</h1>
        <Link to="/domains/extensions" className="text-sm font-semibold text-[#155EEF] hover:underline">
          ← Quay lại danh mục đuôi tên miền
        </Link>
      </div>
    );
  }

  const term = calculateDomainTermPrice(ext, years);
  const fullDomain = `${label.trim().toLowerCase().replace(/[^a-z0-9-]/g, '') || 'tencongty'}${ext.extension}`;

  return (
    <div className="bg-[#F7F9FC] min-h-screen">
      <DomainSubNav active="/domains/extensions" />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <Link to="/domains/extensions" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475467] hover:text-[#081B33]">
          <ArrowLeft className="w-3.5 h-3.5" /> Tất cả đuôi tên miền
        </Link>

        <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-7 space-y-4">
            <div className="flex items-center gap-3">
              <Globe className="w-8 h-8 text-[#155EEF]" />
              <div>
                <h1 className="text-3xl font-bold font-mono text-[#081B33]">{ext.extension}</h1>
                <p className="text-xs text-[#667085]">{ext.category} · Registry: {ext.registry} · {ext.country}</p>
              </div>
            </div>
            <p className="text-sm text-[#344054]">{ext.eligibilityRequirements}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2">
              <div className="border border-[#E4E7EC] rounded p-3">
                <p className="text-[#667085]">Đăng ký năm đầu</p>
                <p className="font-mono font-bold text-[#081B33] mt-1">{formatMoney(ext.registrationPrice, currency, currencies)}</p>
              </div>
              <div className="border border-[#E4E7EC] rounded p-3">
                <p className="text-[#667085]">Gia hạn / năm</p>
                <p className="font-mono font-bold text-[#081B33] mt-1">{formatMoney(ext.renewalPrice, currency, currencies)}</p>
              </div>
              <div className="border border-[#E4E7EC] rounded p-3">
                <p className="text-[#667085]">Transfer</p>
                <p className="font-mono font-bold text-[#081B33] mt-1">{formatMoney(ext.transferPrice, currency, currencies)}</p>
              </div>
              <div className="border border-[#E4E7EC] rounded p-3">
                <p className="text-[#667085]">Khôi phục</p>
                <p className="font-mono font-bold text-[#081B33] mt-1">{formatMoney(ext.restorePrice, currency, currencies)}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#475467]">
              <span className="inline-flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-[#00B8A9]" /> Thời hạn: {ext.minYears}–{ext.maxYears} năm</span>
              <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-[#155EEF]" /> VAT: {ext.taxRate}%</span>
              {ext.officialVerifyUrl && (
                <a href={ext.officialVerifyUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#155EEF] hover:underline">
                  Nguồn Registry <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          <div className="md:col-span-5 bg-[#F7F9FC] border border-[#E4E7EC] rounded-lg p-5 space-y-3 text-xs">
            <h2 className="text-sm font-bold text-[#081B33]">Tính giá đăng ký nhiều năm</h2>
            <div>
              <label className="block font-medium mb-1">Tên miền dự kiến</label>
              <div className="flex">
                <input value={label} onChange={(e) => setLabel(e.target.value)} className="flex-1 px-3 py-2 font-mono border border-[#D0D5DD] rounded-l-md bg-white" />
                <span className="px-3 py-2 font-mono bg-[#E4E7EC] text-[#081B33] font-bold rounded-r-md">{ext.extension}</span>
              </div>
            </div>
            <div>
              <label className="block font-medium mb-1">Số năm đăng ký</label>
              <select value={years} onChange={(e) => setYears(Number(e.target.value))} className="w-full px-3 py-2 border border-[#D0D5DD] rounded-md bg-white">
                {Array.from({ length: Math.min(5, ext.maxYears) }, (_, i) => ext.minYears + i)
                  .filter((y) => y <= ext.maxYears)
                  .map((y) => <option key={y} value={y}>{y} năm</option>)}
              </select>
            </div>
            <div className="space-y-1 pt-2 border-t border-[#E4E7EC]">
              <div className="flex justify-between"><span>Tạm tính ({term.years} năm)</span><span className="font-mono tabular-nums">{formatMoney(term.totalBeforeTax, currency, currencies)}</span></div>
              <div className="flex justify-between"><span>Thuế VAT ({ext.taxRate}%)</span><span className="font-mono tabular-nums">{formatMoney(term.taxAmount, currency, currencies)}</span></div>
              <div className="flex justify-between font-bold text-sm text-[#081B33] pt-1"><span>Tổng cộng</span><span className="font-mono tabular-nums text-[#155EEF]">{formatMoney(term.totalWithTax, currency, currencies)}</span></div>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={() => {
                  const built = buildDomainCartItem(db, {
                    domain: fullDomain,
                    extension: ext.extension,
                    years: term.years,
                    actionType: 'register',
                  });
                  addToCart(built.item);
                  navigate('/cart');
                }}
                className="w-full py-2.5 font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
              >
                {ext.productIdMapping ? 'Thêm vào giỏ hàng' : 'Yêu cầu báo giá'}
              </button>
              <Link to={`/domain-search?q=${encodeURIComponent(fullDomain)}`} className="w-full py-2 text-center font-semibold border border-[#D0D5DD] bg-white rounded-md">
                Kiểm tra trực tiếp trước
              </Link>
            </div>
          </div>
        </div>

        <SmartInterlinkSection
          contextText={`domain ten mien ${ext.extension} ${ext.category} hosting email ssl website`}
        />
      </div>
    </div>
  );
};
