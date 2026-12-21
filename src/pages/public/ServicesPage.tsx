import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Search, Heart, GitCompareArrows, ArrowRight, Zap } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { v11Actions } from '../../stores/useV11Store';
import { formatMoney, matchesSearch } from '../../utils/format';

export const ServicesPage: React.FC = () => {
  const { category: catSlug } = useParams();
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const toggleWishlist = useNexoStore((s) => s.toggleWishlist);
  const toggleCompare = useNexoStore((s) => s.toggleCompare);
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'name'>('featured');

  const activeCategory = useMemo(
    () => db.categories.find((c) => c.slug === catSlug),
    [db.categories, catSlug]
  );

  const filtered = useMemo(() => {
    let list = db.products.filter((p) => p.isPublished);
    if (activeCategory) {
      list = list.filter((p) => p.categoryId === activeCategory.id);
    }
    if (selectedType !== 'ALL') {
      list = list.filter((p) => p.serviceType === selectedType);
    }
    if (query.trim()) {
      list = list.filter((p) => matchesSearch(`${p.name} ${p.nameEn} ${p.subcategory} ${p.code} ${p.shortDescription}`, query));
    }
    if (sortBy === 'price_asc') list = [...list].sort((a, b) => a.basePrice - b.basePrice);
    else if (sortBy === 'price_desc') list = [...list].sort((a, b) => b.basePrice - a.basePrice);
    else if (sortBy === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    else list = [...list].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    return list;
  }, [db.products, activeCategory, selectedType, query, sortBy]);

  const serviceTypes = ['ALL', 'DOMAIN', 'HOSTING', 'CLOUD_SERVER', 'EMAIL_LICENSE', 'SAAS', 'PROJECT', 'MARKETING_RETAINER', 'CREATIVE_SERVICE', 'MANAGED_SERVICE', 'DIGITAL_DOWNLOAD', 'CONSULTING', 'CUSTOM_QUOTE'];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
      <nav className="text-xs text-[#667085] mb-4 flex items-center gap-2">
        <Link to="/" className="hover:text-[#155EEF]">Trang chủ</Link>
        <span>/</span>
        <Link to="/services" className="hover:text-[#155EEF]">Dịch vụ</Link>
        {activeCategory && (
          <>
            <span>/</span>
            <span className="text-[#101828] font-medium">{activeCategory.name}</span>
          </>
        )}
      </nav>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4E7EC]">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#081B33] tracking-tight">
            {activeCategory ? activeCategory.name : 'Danh mục Dịch vụ & Sản phẩm'}
          </h1>
          <p className="text-sm text-[#667085] mt-1.5">
            {activeCategory
              ? activeCategory.description
              : `Khám phá ${filtered.length} dịch vụ & sản phẩm mẫu (Demo Mode) trên 12 ngành hàng.`}
          </p>
        </div>
        {db.compareIds.length > 0 && (
          <Link
            to="/compare"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md whitespace-nowrap"
          >
            <GitCompareArrows className="w-4 h-4" />
            So sánh ({db.compareIds.length}/4)
          </Link>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar Category Filter */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-4">
            <p className="text-xs font-semibold text-[#101828] mb-3">12 Nhóm dịch vụ</p>
            <div className="space-y-1 text-sm">
              <Link
                to="/services"
                className={`block px-2.5 py-1.5 rounded-md ${!activeCategory ? 'bg-[#EFF5FF] text-[#155EEF] font-medium' : 'text-[#344054] hover:bg-[#F7F9FC]'}`}
              >
                Tất cả dịch vụ ({db.products.filter((p) => p.isPublished).length})
              </Link>
              {db.categories.filter((c) => c.isVisible).map((c) => {
                const count = db.products.filter((p) => p.categoryId === c.id && p.isPublished).length;
                const active = activeCategory?.id === c.id;
                return (
                  <Link
                    key={c.id}
                    to={`/services/${c.slug}`}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-md ${active ? 'bg-[#EFF5FF] text-[#155EEF] font-medium' : 'text-[#344054] hover:bg-[#F7F9FC]'}`}
                  >
                    <span className="truncate pr-2">{c.name}</span>
                    <span className="text-xs font-mono text-[#667085]">{count}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Results */}
        <div className="lg:col-span-9 space-y-5">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm theo tên dịch vụ, mã, từ khóa (không dấu OK)..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md outline-none focus:border-[#155EEF]"
              />
            </div>
            <select
              aria-label="Lọc theo loại dịch vụ"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md outline-none"
            >
              {serviceTypes.map((t) => (
                <option key={t} value={t}>{t === 'ALL' ? 'Mọi loại dịch vụ' : t}</option>
              ))}
            </select>
            <select
              aria-label="Sắp xếp"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md outline-none"
            >
              <option value="featured">Nổi bật</option>
              <option value="price_asc">Giá tăng dần</option>
              <option value="price_desc">Giá giảm dần</option>
              <option value="name">Tên A–Z</option>
            </select>
          </div>

          <p className="text-xs text-[#667085]">Hiển thị <strong className="text-[#101828] font-mono">{filtered.length}</strong> dịch vụ (giá demo chưa bao gồm VAT).</p>

          {filtered.length === 0 ? (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-10 text-center">
              <p className="text-sm text-[#667085]">Không tìm thấy dịch vụ phù hợp với bộ lọc hiện tại.</p>
              <button
                onClick={() => { setQuery(''); setSelectedType('ALL'); }}
                className="mt-4 px-4 py-2 text-xs font-semibold text-[#155EEF] border border-[#155EEF] rounded-md"
              >
                Đặt lại bộ lọc
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map((p) => {
                const cat = db.categories.find((c) => c.id === p.categoryId);
                const wished = db.wishlistIds.includes(p.id);
                const compared = db.compareIds.includes(p.id);
                return (
                  <div key={p.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 flex flex-col justify-between hover:border-[#155EEF] transition-colors">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[11px] text-[#667085]">{p.subcategory} · {p.serviceType}</p>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => toggleWishlist(p.id)}
                            className={`p-1 rounded hover:bg-[#F7F9FC] ${wished ? 'text-[#DC2626]' : 'text-[#667085]'}`}
                            aria-label="Lưu yêu thích"
                          >
                            <Heart className="w-3.5 h-3.5" fill={wished ? 'currentColor' : 'none'} />
                          </button>
                          <button
                            onClick={() => toggleCompare(p.id)}
                            className={`p-1 rounded hover:bg-[#F7F9FC] ${compared ? 'text-[#155EEF]' : 'text-[#667085]'}`}
                            aria-label="Thêm vào so sánh"
                          >
                            <GitCompareArrows className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <Link to={`/services/${cat?.slug || 'all'}/${p.slug}`}>
                        <h2 className="text-sm font-bold text-[#101828] mt-2 hover:text-[#155EEF] leading-snug">
                          {p.name}
                        </h2>
                      </Link>
                      <p className="text-xs text-[#667085] mt-1.5 line-clamp-2">{p.shortDescription}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#E4E7EC] flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold font-mono tabular-nums text-[#081B33]">
                          {p.requiresQuote ? 'Liên hệ báo giá' : formatMoney(p.basePrice, currency, db.currencies)}
                        </p>
                        <p className="text-[11px] text-[#667085]">
                          {p.requiresQuote ? 'Dự án tùy chỉnh' : p.pricingModel === 'annually' ? '/ năm' : p.pricingModel === 'one_time' || p.pricingModel === 'per_project' ? 'một lần / dự án' : '/ tháng'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const defaultPlan = p.plans.find((pl) => pl.isRecommended) || p.plans[0];
                            const reg = v11Actions.createQuickRegistration({
                              productId: p.id,
                              productCode: p.code,
                              productName: p.name,
                              serviceType: p.serviceType,
                              planId: defaultPlan?.id,
                              planName: defaultPlan?.name,
                              billingCycle:
                                defaultPlan?.billingCycle ||
                                (p.pricingModel === 'annually'
                                  ? 'annually'
                                  : p.pricingModel === 'one_time'
                                  ? 'one_time'
                                  : p.pricingModel === 'per_project'
                                  ? 'project'
                                  : 'monthly'),
                              unitPrice: defaultPlan?.salePrice ?? p.basePrice,
                              setupFee: defaultPlan?.setupFee ?? p.setupFee,
                              renewalPrice: defaultPlan?.renewalPrice ?? p.renewalPrice,
                              requiresQuote: p.requiresQuote,
                            });
                            navigate(`/quick-register/${reg.id}`);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap"
                        >
                          <Zap className="w-3 h-3" />
                          1 chạm
                        </button>
                        <Link
                          to={`/services/${cat?.slug || 'all'}/${p.slug}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#155EEF] bg-[#EFF5FF] hover:bg-blue-100 rounded-md whitespace-nowrap"
                        >
                          Chi tiết <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
