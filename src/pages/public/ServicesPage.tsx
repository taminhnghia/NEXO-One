import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Search, Heart, GitCompareArrows, ArrowRight, Zap, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { v11Actions } from '../../stores/useV11Store';
import { formatMoney, matchesSearch } from '../../utils/format';
import { useDict } from '../../data/translations';
import type { Locale } from '../../types';

const PAGE_COPY: Record<
  Locale,
  {
    breadcrumbHome: string;
    breadcrumbServices: string;
    titleAll: string;
    subtitleAll: string;
    compareBtn: string;
    groupsTitle: string;
    allServices: string;
    searchPlaceholder: string;
    allTypes: string;
    sortFeatured: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    sortName: string;
    showingPrefix: string;
    showingSuffix: string;
    emptyText: string;
    resetBtn: string;
    quoteLabel: string;
    customProject: string;
    perYear: string;
    oneTime: string;
    perMonth: string;
    quickBtn: string;
    detailBtn: string;
    loadMore: string;
    filtersAria: string;
    sortAria: string;
    wishAria: string;
    compareAria: string;
    chooseGroup: string;
  }
> = {
  vi: {
    breadcrumbHome: 'Trang chủ',
    breadcrumbServices: 'Dịch vụ',
    titleAll: 'Danh mục Dịch vụ & Sản phẩm',
    subtitleAll: '{n} giải pháp trên 12 nhóm ngành hàng.',
    compareBtn: 'So sánh',
    groupsTitle: '12 Nhóm dịch vụ',
    allServices: 'Tất cả dịch vụ',
    searchPlaceholder: 'Tìm dịch vụ, mã, từ khóa...',
    allTypes: 'Mọi loại',
    sortFeatured: 'Nổi bật',
    sortPriceAsc: 'Giá tăng dần',
    sortPriceDesc: 'Giá giảm dần',
    sortName: 'Tên A–Z',
    showingPrefix: 'Hiển thị',
    showingSuffix: 'dịch vụ (giá tham khảo, chưa VAT).',
    emptyText: 'Không tìm thấy dịch vụ phù hợp.',
    resetBtn: 'Đặt lại bộ lọc',
    quoteLabel: 'Liên hệ báo giá',
    customProject: 'Dự án tùy chỉnh',
    perYear: '/ năm',
    oneTime: 'một lần / dự án',
    perMonth: '/ tháng',
    quickBtn: '1 chạm',
    detailBtn: 'Chi tiết',
    loadMore: 'Xem thêm ({n} còn lại)',
    filtersAria: 'Lọc theo loại dịch vụ',
    sortAria: 'Sắp xếp',
    wishAria: 'Lưu yêu thích',
    compareAria: 'Thêm vào so sánh',
    chooseGroup: 'Chọn nhóm',
  },
  en: {
    breadcrumbHome: 'Home',
    breadcrumbServices: 'Services',
    titleAll: 'Services & Products Catalog',
    subtitleAll: '{n} solutions across 12 categories.',
    compareBtn: 'Compare',
    groupsTitle: '12 Service Categories',
    allServices: 'All services',
    searchPlaceholder: 'Search service, code, keyword...',
    allTypes: 'All types',
    sortFeatured: 'Featured',
    sortPriceAsc: 'Price: Low–High',
    sortPriceDesc: 'Price: High–Low',
    sortName: 'Name A–Z',
    showingPrefix: 'Showing',
    showingSuffix: 'services (reference pricing, excl. VAT).',
    emptyText: 'No matching services found.',
    resetBtn: 'Reset filters',
    quoteLabel: 'Contact for quote',
    customProject: 'Custom project',
    perYear: '/ year',
    oneTime: 'one-time / project',
    perMonth: '/ month',
    quickBtn: 'Quick',
    detailBtn: 'Details',
    loadMore: 'Show more ({n} left)',
    filtersAria: 'Filter by service type',
    sortAria: 'Sort by',
    wishAria: 'Save to wishlist',
    compareAria: 'Add to compare',
    chooseGroup: 'Category',
  },
  zh: {
    breadcrumbHome: '首页',
    breadcrumbServices: '服务目录',
    titleAll: '服务与产品目录',
    subtitleAll: '涵盖12大分类的 {n} 项解决方案。',
    compareBtn: '对比',
    groupsTitle: '12大服务分类',
    allServices: '全部服务',
    searchPlaceholder: '搜索服务名称、编号或关键词...',
    allTypes: '全部类型',
    sortFeatured: '推荐优先',
    sortPriceAsc: '价格从低到高',
    sortPriceDesc: '价格从高到低',
    sortName: '名称排序',
    showingPrefix: '当前显示',
    showingSuffix: '项服务（参考报价，不含税）。',
    emptyText: '未找到匹配的服务。',
    resetBtn: '重置筛选',
    quoteLabel: '联系报价',
    customProject: '定制项目',
    perYear: '/ 年',
    oneTime: '一次性 / 项目',
    perMonth: '/ 月',
    quickBtn: '一键申请',
    detailBtn: '详情',
    loadMore: '加载更多（剩余 {n} 项）',
    filtersAria: '按服务类型筛选',
    sortAria: '排序方式',
    wishAria: '收藏',
    compareAria: '加入对比',
    chooseGroup: '选择分类',
  },
  ja: {
    breadcrumbHome: 'ホーム',
    breadcrumbServices: 'サービス',
    titleAll: 'サービス・製品一覧',
    subtitleAll: '12カテゴリの全 {n} ソリューション。',
    compareBtn: '比較',
    groupsTitle: '12のサービスカテゴリ',
    allServices: 'すべてのサービス',
    searchPlaceholder: 'サービス名・コード・キーワード...',
    allTypes: 'すべての種別',
    sortFeatured: 'おすすめ順',
    sortPriceAsc: '価格の安い順',
    sortPriceDesc: '価格の高い順',
    sortName: '名前順',
    showingPrefix: '表示中：',
    showingSuffix: '件（参考価格・税別）。',
    emptyText: '該当するサービスが見つかりません。',
    resetBtn: '条件をリセット',
    quoteLabel: 'お見積り',
    customProject: '個別案件',
    perYear: '/ 年',
    oneTime: '一回払い / 案件',
    perMonth: '/ 月',
    quickBtn: '即申込',
    detailBtn: '詳細',
    loadMore: 'さらに表示（残り {n} 件）',
    filtersAria: 'サービス種別で絞り込み',
    sortAria: '並び替え',
    wishAria: 'お気に入り',
    compareAria: '比較に追加',
    chooseGroup: 'カテゴリ',
  },
};

const SERVICE_TYPES = [
  'ALL',
  'DOMAIN',
  'HOSTING',
  'CLOUD_SERVER',
  'EMAIL_LICENSE',
  'SAAS',
  'PROJECT',
  'MARKETING_RETAINER',
  'CREATIVE_SERVICE',
  'MANAGED_SERVICE',
  'DIGITAL_DOWNLOAD',
  'CONSULTING',
  'CUSTOM_QUOTE',
] as const;

const PAGE_SIZE = 12;

export const ServicesPage: React.FC = () => {
  const { category: catSlug } = useParams();
  const db = useNexoStore((s) => s.db);
  const locale = useNexoStore((s) => s.locale);
  const currency = useNexoStore((s) => s.currency);
  const toggleWishlist = useNexoStore((s) => s.toggleWishlist);
  const toggleCompare = useNexoStore((s) => s.toggleCompare);
  const dict = useDict(locale);
  const t = PAGE_COPY[locale] || PAGE_COPY.vi;
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'name'>('featured');
  const [mobileCatOpen, setMobileCatOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    setMobileCatOpen(false);
  }, [catSlug, selectedType, query, sortBy]);

  const visibleCategories = useMemo(
    () => db.categories.filter((c) => c.isVisible),
    [db.categories]
  );

  const activeCategory = useMemo(
    () => visibleCategories.find((c) => c.slug === catSlug),
    [visibleCategories, catSlug]
  );

  const publishedCount = useMemo(
    () => db.products.filter((p) => p.isPublished).length,
    [db.products]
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
      list = list.filter((p) =>
        matchesSearch(`${p.name} ${p.nameEn} ${p.subcategory} ${p.code} ${p.shortDescription}`, query)
      );
    }
    if (sortBy === 'price_asc') list = [...list].sort((a, b) => a.basePrice - b.basePrice);
    else if (sortBy === 'price_desc') list = [...list].sort((a, b) => b.basePrice - a.basePrice);
    else if (sortBy === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name, locale === 'vi' ? 'vi' : 'en'));
    else list = [...list].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    return list;
  }, [db.products, activeCategory, selectedType, query, sortBy, locale]);

  const shownItems = filtered.slice(0, visibleCount);
  const remaining = Math.max(0, filtered.length - shownItems.length);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 sm:py-7">
      {/* Compact Breadcrumb */}
      <nav className="text-[11px] text-[#667085] mb-2 flex items-center gap-1.5">
        <Link to="/" className="hover:text-[#155EEF]">{t.breadcrumbHome}</Link>
        <span>/</span>
        <Link to="/services" className="hover:text-[#155EEF]">{t.breadcrumbServices}</Link>
        {activeCategory && (
          <>
            <span>/</span>
            <span className="text-[#101828] font-medium truncate">
              {locale === 'vi' ? activeCategory.name : activeCategory.nameEn || activeCategory.name}
            </span>
          </>
        )}
      </nav>

      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3.5 border-b border-[#E4E7EC]">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-[#081B33] tracking-tight truncate">
            {activeCategory
              ? locale === 'vi'
                ? activeCategory.name
                : activeCategory.nameEn || activeCategory.name
              : t.titleAll}
          </h1>
          <p className="text-xs sm:text-sm text-[#667085] mt-0.5 line-clamp-1">
            {activeCategory
              ? activeCategory.description
              : t.subtitleAll.replace('{n}', String(filtered.length))}
          </p>
        </div>
        {db.compareIds.length > 0 && (
          <Link
            to="/compare"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#155EEF] rounded-md whitespace-nowrap self-start sm:self-auto"
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
            {t.compareBtn} ({db.compareIds.length}/4)
          </Link>
        )}
      </div>

      {/* Mobile Compact Category Bar (replaces tall stacked list) */}
      <div className="lg:hidden mt-3 space-y-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileCatOpen((v) => !v)}
            aria-expanded={mobileCatOpen}
            className="flex-1 flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold bg-white border border-[#E4E7EC] rounded-lg text-[#081B33]"
          >
            <span className="inline-flex items-center gap-2 min-w-0 truncate">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#155EEF] shrink-0" />
              <span className="truncate">
                {activeCategory
                  ? locale === 'vi'
                    ? activeCategory.name
                    : activeCategory.nameEn || activeCategory.name
                  : `${t.allServices} (${publishedCount})`}
              </span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-[#667085] shrink-0 transition-transform duration-200 ${
                mobileCatOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>

        {/* Horizontal single-row quick chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-none">
          <Link
            to="/services"
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors ${
              !activeCategory
                ? 'bg-[#081B33] text-white border-[#081B33]'
                : 'bg-white text-[#344054] border-[#E4E7EC]'
            }`}
          >
            {dict.home.allFilter} ({publishedCount})
          </Link>
          {visibleCategories.map((c) => {
            const count = db.products.filter((p) => p.categoryId === c.id && p.isPublished).length;
            const active = activeCategory?.id === c.id;
            return (
              <Link
                key={c.id}
                to={`/services/${c.slug}`}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#155EEF] text-white border-[#155EEF]'
                    : 'bg-white text-[#344054] border-[#E4E7EC]'
                }`}
              >
                {locale === 'vi' ? c.name : c.nameEn || c.name} ({count})
              </Link>
            );
          })}
        </div>

        {/* Optional expandable 2-column grid for quick jump */}
        {mobileCatOpen && (
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-2.5 grid grid-cols-2 gap-1.5 text-xs">
            <Link
              to="/services"
              onClick={() => setMobileCatOpen(false)}
              className={`col-span-2 flex items-center justify-between px-2.5 py-1.5 rounded-md ${
                !activeCategory ? 'bg-[#EFF5FF] text-[#155EEF] font-semibold' : 'text-[#344054] bg-[#F7F9FC]'
              }`}
            >
              <span>{t.allServices}</span>
              <span className="font-mono text-[11px]">{publishedCount}</span>
            </Link>
            {visibleCategories.map((c) => {
              const count = db.products.filter((p) => p.categoryId === c.id && p.isPublished).length;
              const active = activeCategory?.id === c.id;
              return (
                <Link
                  key={c.id}
                  to={`/services/${c.slug}`}
                  onClick={() => setMobileCatOpen(false)}
                  className={`flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-md ${
                    active ? 'bg-[#EFF5FF] text-[#155EEF] font-semibold' : 'text-[#344054] hover:bg-[#F7F9FC]'
                  }`}
                >
                  <span className="truncate">{locale === 'vi' ? c.name : c.nameEn || c.name}</span>
                  <span className="font-mono text-[10px] text-[#667085] shrink-0">{count}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-3 lg:mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Desktop Sidebar Category Filter */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-[76px] bg-white border border-[#E4E7EC] rounded-lg p-3.5">
            <p className="text-xs font-semibold text-[#101828] mb-2 px-1">{t.groupsTitle}</p>
            <div className="space-y-0.5 text-[13px]">
              <Link
                to="/services"
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-md ${
                  !activeCategory ? 'bg-[#EFF5FF] text-[#155EEF] font-medium' : 'text-[#344054] hover:bg-[#F7F9FC]'
                }`}
              >
                <span>{t.allServices}</span>
                <span className="text-xs font-mono text-[#667085]">{publishedCount}</span>
              </Link>
              {visibleCategories.map((c) => {
                const count = db.products.filter((p) => p.categoryId === c.id && p.isPublished).length;
                const active = activeCategory?.id === c.id;
                return (
                  <Link
                    key={c.id}
                    to={`/services/${c.slug}`}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-md ${
                      active ? 'bg-[#EFF5FF] text-[#155EEF] font-medium' : 'text-[#344054] hover:bg-[#F7F9FC]'
                    }`}
                  >
                    <span className="truncate pr-2">{locale === 'vi' ? c.name : c.nameEn || c.name}</span>
                    <span className="text-xs font-mono text-[#667085]">{count}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Results */}
        <div className="lg:col-span-9 space-y-3.5">
          {/* Compact Search & Side-by-Side Filters on Mobile */}
          <div className="grid grid-cols-2 sm:flex gap-2">
            <div className="relative col-span-2 sm:flex-1">
              <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-[#E4E7EC] rounded-md outline-none focus:border-[#155EEF]"
              />
            </div>
            <select
              aria-label={t.filtersAria}
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-2.5 py-2 text-xs sm:text-sm bg-white border border-[#E4E7EC] rounded-md outline-none"
            >
              {SERVICE_TYPES.map((st) => (
                <option key={st} value={st}>
                  {st === 'ALL' ? t.allTypes : st}
                </option>
              ))}
            </select>
            <select
              aria-label={t.sortAria}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-2.5 py-2 text-xs sm:text-sm bg-white border border-[#E4E7EC] rounded-md outline-none"
            >
              <option value="featured">{t.sortFeatured}</option>
              <option value="price_asc">{t.sortPriceAsc}</option>
              <option value="price_desc">{t.sortPriceDesc}</option>
              <option value="name">{t.sortName}</option>
            </select>
          </div>

          <p className="text-[11px] sm:text-xs text-[#667085]">
            {t.showingPrefix} <strong className="text-[#101828] font-mono">{filtered.length}</strong> {t.showingSuffix}
          </p>

          {filtered.length === 0 ? (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-center">
              <p className="text-sm text-[#667085]">{t.emptyText}</p>
              <button
                onClick={() => {
                  setQuery('');
                  setSelectedType('ALL');
                }}
                className="mt-3 px-4 py-2 text-xs font-semibold text-[#155EEF] border border-[#155EEF] rounded-md"
              >
                {t.resetBtn}
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {shownItems.map((p) => {
                  const cat = db.categories.find((c) => c.id === p.categoryId);
                  const wished = db.wishlistIds.includes(p.id);
                  const compared = db.compareIds.includes(p.id);
                  const displayName = locale === 'vi' ? p.name : p.nameEn || p.name;
                  return (
                    <div
                      key={p.id}
                      className="bg-white border border-[#E4E7EC] rounded-lg p-3.5 sm:p-4 flex flex-col justify-between hover:border-[#155EEF] transition-colors"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[10px] sm:text-[11px] text-[#667085] truncate">
                            {p.subcategory} · {p.serviceType}
                          </p>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              onClick={() => toggleWishlist(p.id)}
                              className={`p-1 rounded hover:bg-[#F7F9FC] ${wished ? 'text-[#DC2626]' : 'text-[#667085]'}`}
                              aria-label={t.wishAria}
                            >
                              <Heart className="w-3.5 h-3.5" fill={wished ? 'currentColor' : 'none'} />
                            </button>
                            <button
                              onClick={() => toggleCompare(p.id)}
                              className={`p-1 rounded hover:bg-[#F7F9FC] ${compared ? 'text-[#155EEF]' : 'text-[#667085]'}`}
                              aria-label={t.compareAria}
                            >
                              <GitCompareArrows className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <Link to={`/services/${cat?.slug || 'all'}/${p.slug}`}>
                          <h2 className="text-sm font-bold text-[#101828] mt-1 hover:text-[#155EEF] leading-snug line-clamp-2">
                            {displayName}
                          </h2>
                        </Link>
                        <p className="text-xs text-[#667085] mt-1 line-clamp-2">{p.shortDescription}</p>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-[#E4E7EC] flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold font-mono tabular-nums text-[#081B33] truncate">
                            {p.requiresQuote ? t.quoteLabel : formatMoney(p.basePrice, currency, db.currencies)}
                          </p>
                          <p className="text-[10px] sm:text-[11px] text-[#667085]">
                            {p.requiresQuote
                              ? t.customProject
                              : p.pricingModel === 'annually'
                                ? t.perYear
                                : p.pricingModel === 'one_time' || p.pricingModel === 'per_project'
                                  ? t.oneTime
                                  : t.perMonth}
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
                            {t.quickBtn}
                          </button>
                          <Link
                            to={`/services/${cat?.slug || 'all'}/${p.slug}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#155EEF] bg-[#EFF5FF] hover:bg-blue-100 rounded-md whitespace-nowrap"
                          >
                            {t.detailBtn} <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {remaining > 0 && (
                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-[#081B33] bg-white border border-[#E4E7EC] hover:border-[#155EEF] hover:text-[#155EEF] rounded-md transition-colors"
                  >
                    {t.loadMore.replace('{n}', String(remaining))}
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
