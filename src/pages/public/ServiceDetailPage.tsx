import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, Heart, Share2, ShoppingCart, ArrowRight, FileText, ShieldCheck, Zap } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { v11Actions } from '../../stores/useV11Store';
import { calculateConfiguredUnitPrice } from '../../utils/pricing';
import { formatMoney, genId } from '../../utils/format';
import { INDUSTRY_SOLUTIONS_25, INTEGRATION_REGISTRY } from '../../data/ecosystemV2';
import type { BillingCycle, CartItem } from '../../types';

export const ServiceDetailPage: React.FC = () => {
  const { slug } = useParams();
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const addToCart = useNexoStore((s) => s.addToCart);
  const toggleWishlist = useNexoStore((s) => s.toggleWishlist);
  const recordRecentlyViewed = useNexoStore((s) => s.recordRecentlyViewed);
  const addToast = useNexoStore((s) => s.addToast);
  const navigate = useNavigate();

  const product = useMemo(
    () => (slug ? db.products.find((p) => p.slug === slug) : undefined),
    [db.products, slug]
  );

  const category = db.categories.find((c) => c.id === product?.categoryId);

  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [config, setConfig] = useState<Record<string, string | number | boolean>>({});
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (!product) return;
    recordRecentlyViewed(product.id);
    const defaultPlan = product.plans.find((pl) => pl.isRecommended) || product.plans[0];
    setSelectedPlanId(defaultPlan?.id || '');
    const defaultCycle: BillingCycle =
      defaultPlan?.billingCycle ||
      (product.serviceType === 'DIGITAL_DOWNLOAD'
        ? 'one_time'
        : product.serviceType === 'PROJECT'
        ? 'project'
        : product.pricingModel === 'annually'
        ? 'annually'
        : 'monthly');
    setBillingCycle(defaultCycle);
    const initConfig: Record<string, string | number | boolean> = {};
    for (const a of product.attributes) {
      initConfig[a.key] = a.defaultValue;
    }
    setConfig(initConfig);
    setSelectedAddonIds([]);
    setQty(1);
  }, [product?.id]);

  if (!product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-16 text-center">
        <p className="text-sm text-[#667085]">Không tìm thấy dịch vụ.</p>
        <Link to="/services" className="text-sm text-[#155EEF] font-semibold mt-3 inline-block">Quay lại danh mục</Link>
      </div>
    );
  }

  const activePlan = product.plans.find((p) => p.id === selectedPlanId);
  const pricing = calculateConfiguredUnitPrice(product, activePlan, config, billingCycle);
  const chosenAddons = product.addons.filter((a) => selectedAddonIds.includes(a.id));
  const addonSum = chosenAddons.reduce((s, a) => s + a.price, 0);
  const adBudgetSeparate = product.serviceType === 'MARKETING_RETAINER' ? Number(config.adBudget || 0) : 0;
  const firstPaymentExclTax = (pricing.unitPrice + pricing.setupFee + addonSum) * qty;
  const taxRate = db.taxSettings.enabled ? db.taxSettings.defaultVatRate : 0;
  const taxAmt = Math.round((firstPaymentExclTax * taxRate) / 100);
  const totalInclTax = firstPaymentExclTax + taxAmt;
  const wished = db.wishlistIds.includes(product.id);

  const buildCartItem = (): CartItem => ({
    id: genId('CI'),
    productId: product.id,
    productCode: product.code,
    productName: product.name,
    serviceType: product.serviceType,
    planId: activePlan?.id,
    planName: activePlan?.name,
    billingCycle,
    quantity: qty,
    selectedConfig: config,
    selectedAddonIds,
    selectedAddons: chosenAddons.map((a) => ({ id: a.id, name: a.name, price: a.price, billingCycle: a.billingCycle })),
    unitPrice: pricing.unitPrice,
    setupFee: pricing.setupFee,
    recurringUnitPrice: pricing.recurringUnitPrice,
    renewalPrice: pricing.renewalPrice,
    requiresQuote: product.requiresQuote,
    adBudgetSeparate,
  });

  const handleAddToCart = () => {
    addToCart(buildCartItem());
  };

  const handleBuyNow = () => {
    addToCart(buildCartItem());
    navigate(product.requiresQuote ? '/quote' : '/checkout');
  };

  const handleQuickRegister = () => {
    const reg = v11Actions.createQuickRegistration({
      productId: product.id,
      productCode: product.code,
      productName: product.name,
      serviceType: product.serviceType,
      planId: activePlan?.id,
      planName: activePlan?.name,
      billingCycle,
      quantity: qty,
      selectedConfig: config,
      unitPrice: pricing.unitPrice,
      setupFee: pricing.setupFee,
      renewalPrice: pricing.renewalPrice,
      requiresQuote: product.requiresQuote,
    });
    navigate(`/quick-register/${reg.id}`);
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    addToast({ type: 'success', title: 'Đã sao chép liên kết dịch vụ.' });
  };

  const related = db.products
    .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, 3);

  const crossCategoryMap: Record<string, string[]> = {
    'CAT-01': ['CAT-02', 'CAT-03', 'CAT-04'],
    'CAT-02': ['CAT-01', 'CAT-03', 'CAT-04'],
    'CAT-03': ['CAT-01', 'CAT-04', 'CAT-06'],
    'CAT-04': ['CAT-02', 'CAT-08', 'CAT-07'],
    'CAT-05': ['CAT-06', 'CAT-07', 'CAT-02'],
    'CAT-06': ['CAT-07', 'CAT-08', 'CAT-03'],
    'CAT-07': ['CAT-06', 'CAT-08', 'CAT-04'],
    'CAT-08': ['CAT-04', 'CAT-09', 'CAT-07'],
    'CAT-09': ['CAT-04', 'CAT-08', 'CAT-10'],
    'CAT-10': ['CAT-08', 'CAT-06', 'CAT-07'],
    'CAT-11': ['CAT-02', 'CAT-06', 'CAT-07'],
    'CAT-12': ['CAT-04', 'CAT-08', 'CAT-09'],
  };
  const complementaryCats = crossCategoryMap[product.categoryId] || ['CAT-01', 'CAT-04', 'CAT-07'];
  const crossServices = complementaryCats
    .map((catId) => db.products.find((p) => p.categoryId === catId && p.isPublished && p.id !== product.id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 3);
  const matchedIndustries = INDUSTRY_SOLUTIONS_25.filter((ind) =>
    ind.recommendedProductIds.includes(product.id)
  ).slice(0, 4);
  const featuredEcoLinks = INTEGRATION_REGISTRY.filter((e) => e.publicWebsiteUrl).slice(0, 3);

  const canSwitchCycle =
    product.serviceType !== 'PROJECT' &&
    product.serviceType !== 'DIGITAL_DOWNLOAD' &&
    product.serviceType !== 'CUSTOM_QUOTE';

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
      <nav className="text-xs text-[#667085] mb-5 flex flex-wrap items-center gap-2">
        <Link to="/" className="hover:text-[#155EEF]">Trang chủ</Link>
        <span>/</span>
        <Link to="/services" className="hover:text-[#155EEF]">Dịch vụ</Link>
        {category && (
          <>
            <span>/</span>
            <Link to={`/services/${category.slug}`} className="hover:text-[#155EEF]">{category.name}</Link>
          </>
        )}
        <span>/</span>
        <span className="text-[#101828] font-medium">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Configurator */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-mono text-[#155EEF]">
                {product.code} · {product.serviceType} · {product.subcategory}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleWishlist(product.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#E4E7EC] rounded-md hover:border-[#155EEF]"
                >
                  <Heart className="w-3.5 h-3.5" fill={wished ? '#DC2626' : 'none'} stroke={wished ? '#DC2626' : 'currentColor'} />
                  {wished ? 'Đã lưu' : 'Yêu thích'}
                </button>
                <button
                  onClick={handleShare}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border border-[#E4E7EC] rounded-md hover:border-[#155EEF]"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Chia sẻ
                </button>
              </div>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#081B33] mt-3">{product.name}</h1>
            <p className="text-sm text-[#344054] mt-2 leading-relaxed">{product.fullDescription}</p>

            {product.digitalMeta && (
              <div className="mt-5 pt-4 border-t border-[#E4E7EC] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div><span className="text-[#667085]">Định dạng</span><p className="font-semibold text-[#101828] mt-0.5">{product.digitalMeta.fileFormat}</p></div>
                <div><span className="text-[#667085]">Dung lượng</span><p className="font-semibold text-[#101828] mt-0.5">{product.digitalMeta.fileSize}</p></div>
                <div><span className="text-[#667085]">Phiên bản</span><p className="font-semibold text-[#101828] mt-0.5 font-mono">{product.digitalMeta.version}</p></div>
                <div><span className="text-[#667085]">Lượt tải</span><p className="font-semibold text-[#101828] mt-0.5 font-mono">{product.digitalMeta.downloadLimit} lượt</p></div>
              </div>
            )}
          </div>

          {/* Plans Selection */}
          {product.plans.length > 0 && (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="text-base font-bold text-[#101828]">1. Chọn gói dịch vụ</h2>
                {canSwitchCycle && (
                  <div className="inline-flex p-1 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md text-xs">
                    {([['monthly', 'Tháng'], ['quarterly', 'Quý (-5%)'], ['annually', 'Năm (-15%)']] as const).map(([c, lbl]) => (
                      <button
                        key={c}
                        onClick={() => setBillingCycle(c)}
                        className={`px-3 py-1 rounded font-medium ${billingCycle === c ? 'bg-[#155EEF] text-white' : 'text-[#344054]'}`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {product.plans.map((pl) => {
                  const selected = pl.id === selectedPlanId;
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => setSelectedPlanId(pl.id)}
                      className={`text-left p-4 rounded-lg border transition-colors ${
                        selected ? 'border-[#155EEF] bg-[#EFF5FF]/50' : 'border-[#E4E7EC] hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#081B33]">{pl.name}</span>
                        {pl.isRecommended && <span className="text-[11px] font-semibold text-[#155EEF]">Đề xuất</span>}
                      </div>
                      <p className="text-lg font-bold font-mono tabular-nums text-[#101828] mt-2">
                        {formatMoney(pl.salePrice, currency, db.currencies)}
                      </p>
                      <p className="text-xs text-[#667085] mt-1">{pl.description}</p>
                      <ul className="mt-3 space-y-1.5 text-xs text-[#344054]">
                        {pl.features.map((f) => (
                          <li key={f} className="flex items-start gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dynamic Attributes */}
          {product.attributes.length > 0 && (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
              <h2 className="text-base font-bold text-[#101828]">
                {product.plans.length > 0 ? '2. Cấu hình thông số chi tiết' : 'Cấu hình yêu cầu'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {product.attributes.map((attr) => (
                  <div key={attr.key} className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#344054]">{attr.label}</label>
                    {attr.type === 'select' && attr.options && (
                      <select
                        value={String(config[attr.key] ?? attr.defaultValue)}
                        onChange={(e) => setConfig((prev) => ({ ...prev, [attr.key]: e.target.value }))}
                        className="w-full px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md outline-none focus:border-[#155EEF]"
                      >
                        {attr.options.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label} {opt.priceDelta > 0 ? `(+${formatMoney(opt.priceDelta, currency, db.currencies)})` : ''}
                          </option>
                        ))}
                      </select>
                    )}
                    {attr.type === 'number' && (
                      <input
                        type="number"
                        min={attr.min}
                        max={attr.max}
                        step={attr.step || 1}
                        value={Number(config[attr.key] ?? attr.defaultValue)}
                        onChange={(e) => setConfig((prev) => ({ ...prev, [attr.key]: Number(e.target.value) }))}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#E4E7EC] rounded-md outline-none focus:border-[#155EEF]"
                      />
                    )}
                    {attr.type === 'boolean' && (
                      <label className="flex items-center gap-2.5 p-2.5 border border-[#E4E7EC] rounded-md cursor-pointer hover:bg-[#F7F9FC]">
                        <input
                          type="checkbox"
                          checked={Boolean(config[attr.key])}
                          onChange={(e) => setConfig((prev) => ({ ...prev, [attr.key]: e.target.checked }))}
                          className="w-4 h-4 accent-[#155EEF]"
                        />
                        <span className="text-xs text-[#344054]">
                          Bật tùy chọn {attr.pricePerUnit ? `(+${formatMoney(attr.pricePerUnit, currency, db.currencies)})` : ''}
                        </span>
                      </label>
                    )}
                  </div>
                ))}
              </div>
              {product.marketingMeta?.adBudgetSeparated && (
                <p className="text-xs text-[#D97706] pt-2">
                  Lưu ý: Ngân sách quảng cáo (Media Spend) được tách riêng khỏi phí dịch vụ quản lý và thuế VAT.
                </p>
              )}
            </div>
          )}

          {/* Addons */}
          {product.addons.length > 0 && !product.requiresQuote && (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
              <h2 className="text-base font-bold text-[#101828] mb-3">Tùy chọn bổ sung (Add-ons)</h2>
              <div className="space-y-2.5">
                {product.addons.map((addon) => {
                  const checked = selectedAddonIds.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={`flex items-start justify-between gap-4 p-3.5 rounded-lg border cursor-pointer ${
                        checked ? 'border-[#155EEF] bg-[#EFF5FF]/40' : 'border-[#E4E7EC]'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedAddonIds((prev) =>
                              checked ? prev.filter((id) => id !== addon.id) : [...prev, addon.id]
                            )
                          }
                          className="mt-0.5 w-4 h-4 accent-[#155EEF]"
                        />
                        <div>
                          <p className="text-sm font-semibold text-[#101828]">{addon.name}</p>
                          <p className="text-xs text-[#667085] mt-0.5">{addon.description}</p>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-semibold text-[#101828] whitespace-nowrap">
                        +{formatMoney(addon.price, currency, db.currencies)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Deliverables & FAQ */}
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-bold text-[#101828] mb-3">Phạm vi bàn giao</h3>
              <ul className="space-y-2 text-xs text-[#344054]">
                {product.deliverables.map((d) => (
                  <li key={d} className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#00B8A9] shrink-0" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#101828] mb-3">Câu hỏi thường gặp</h3>
              <div className="space-y-3 text-xs">
                {product.faqs.map((f) => (
                  <div key={f.q}>
                    <p className="font-semibold text-[#101828]">{f.q}</p>
                    <p className="text-[#667085] mt-0.5">{f.a}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Summary Sidebar */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
          <h2 className="text-base font-bold text-[#081B33]">Dự toán cấu hình (Demo)</h2>

          {product.requiresQuote ? (
            <div className="space-y-3">
              <p className="text-sm text-[#344054]">
                Dịch vụ này yêu cầu khảo sát phạm vi cụ thể trước khi phát hành báo giá chính thức.
              </p>
              <button
                type="button"
                onClick={handleQuickRegister}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
              >
                <Zap className="w-4 h-4" />
                Đăng ký 1 chạm
              </button>
              <Link
                to={`/quote?product=${product.slug}`}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#081B33] bg-[#F7F9FC] hover:bg-[#EFF5FF] border border-[#E4E7EC] rounded-md"
              >
                <FileText className="w-4 h-4" />
                Gửi yêu cầu báo giá
              </Link>
              <Link
                to="/ai-advisor"
                className="w-full inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-[#155EEF] hover:underline"
              >
                Tư vấn qua AI Advisor
              </Link>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#667085]">Số lượng</span>
                <div className="flex items-center border border-[#E4E7EC] rounded-md">
                  <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} className="px-2.5 py-1 text-sm hover:bg-[#F7F9FC]">-</button>
                  <span className="px-3 py-1 font-mono text-sm tabular-nums">{qty}</span>
                  <button type="button" onClick={() => setQty(qty + 1)} className="px-2.5 py-1 text-sm hover:bg-[#F7F9FC]">+</button>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-[#E4E7EC] text-xs">
                <div className="flex justify-between">
                  <span className="text-[#667085]">Gói đã chọn</span>
                  <span className="font-semibold text-[#101828]">{activePlan?.name || 'Mặc định'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#667085]">Đơn giá kỳ đầu ({billingCycle})</span>
                  <span className="font-mono tabular-nums text-[#101828]">{formatMoney(pricing.unitPrice * qty, currency, db.currencies)}</span>
                </div>
                {pricing.setupFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#667085]">Phí khởi tạo (1 lần)</span>
                    <span className="font-mono tabular-nums text-[#101828]">{formatMoney(pricing.setupFee * qty, currency, db.currencies)}</span>
                  </div>
                )}
                {addonSum > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#667085]">Tùy chọn bổ sung</span>
                    <span className="font-mono tabular-nums text-[#101828]">{formatMoney(addonSum * qty, currency, db.currencies)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#667085]">Thuế VAT ({taxRate}%)</span>
                  <span className="font-mono tabular-nums text-[#101828]">{formatMoney(taxAmt, currency, db.currencies)}</span>
                </div>
                {pricing.renewalPrice > 0 && (
                  <div className="flex justify-between pt-2 border-t border-dashed border-[#E4E7EC]">
                    <span className="text-[#667085]">Chi phí gia hạn dự kiến</span>
                    <span className="font-mono tabular-nums text-[#344054]">{formatMoney(pricing.renewalPrice * qty, currency, db.currencies)}</span>
                  </div>
                )}
                {adBudgetSeparate > 0 && (
                  <div className="flex justify-between text-[#D97706]">
                    <span>Ngân sách Ads (tách riêng)</span>
                    <span className="font-mono tabular-nums">{formatMoney(adBudgetSeparate, currency, db.currencies)}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#E4E7EC] flex items-baseline justify-between">
                <span className="text-sm font-semibold text-[#101828]">Tổng thanh toán lần đầu</span>
                <span className="text-xl font-bold font-mono tabular-nums text-[#155EEF]">
                  {formatMoney(totalInclTax, currency, db.currencies)}
                </span>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={handleQuickRegister}
                  className="w-full py-3 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md transition-colors"
                >
                  <Zap className="w-4 h-4" />
                  Đăng ký 1 chạm
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="w-full py-2.5 text-sm font-semibold text-[#081B33] bg-[#F7F9FC] hover:bg-[#EFF5FF] border border-[#E4E7EC] rounded-md transition-colors"
                >
                  Mua ngay (Checkout Demo)
                </button>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="w-full py-2 inline-flex items-center justify-center gap-2 text-xs font-semibold text-[#475467] hover:text-[#081B33] transition-colors"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  Thêm vào giỏ hàng
                </button>
                <Link
                  to={`/quote?product=${product.slug}`}
                  className="w-full py-2 block text-center text-xs font-medium text-[#155EEF] hover:underline"
                >
                  Chuyển thành yêu cầu báo giá A4
                </Link>
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-10 pt-6 border-t border-[#E4E7EC]">
          <h2 className="text-lg font-bold text-[#101828] mb-3">Dịch vụ cùng nhóm</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {related.map((r) => (
              <Link
                key={r.id}
                to={`/services/${category?.slug || 'all'}/${r.slug}`}
                className="nexo-card-lift bg-white border border-[#E4E7EC] rounded-lg p-4 hover:border-[#155EEF] flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs text-[#667085]">{r.subcategory}</p>
                  <h3 className="text-sm font-bold text-[#101828] mt-1">{r.name}</h3>
                </div>
                <p className="text-xs font-semibold text-[#155EEF] mt-2.5 inline-flex items-center gap-1">
                  Xem chi tiết <ArrowRight className="w-3.5 h-3.5" />
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Cross-service & ecosystem interlinking */}
      <section className="mt-8 pt-6 border-t border-[#E4E7EC] grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#101828]">Thường kết hợp cùng (Cross-sell)</h2>
            <Link to="/solution-builder" className="text-xs font-semibold text-[#155EEF] hover:underline">
              Ghép combo →
            </Link>
          </div>
          <div className="space-y-2.5">
            {crossServices.map((cs) => {
              const csCat = db.categories.find((c) => c.id === cs.categoryId);
              return (
                <Link
                  key={cs.id}
                  to={`/services/${csCat?.slug || 'all'}/${cs.slug}`}
                  className="nexo-card-lift bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#155EEF] font-medium truncate">{csCat?.name || cs.subcategory}</p>
                    <p className="text-sm font-semibold text-[#081B33] truncate">{cs.name}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#155EEF] shrink-0" />
                </Link>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#101828]">Hệ sinh thái &amp; Ngành nghề ứng dụng</h2>
            <Link to="/ecosystem" className="text-xs font-semibold text-[#155EEF] hover:underline">
              Xem tất cả →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {featuredEcoLinks.map((eco) => (
              <Link
                key={eco.id}
                to={`/ecosystem/${eco.slug}`}
                className="nexo-card-lift bg-[#F7F9FC] border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3"
              >
                <p className="text-xs font-bold text-[#081B33]">{eco.name}</p>
                <p className="text-[11px] font-mono text-[#667085] mt-0.5 truncate">
                  {eco.publicWebsiteUrl?.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                </p>
              </Link>
            ))}
          </div>
          {matchedIndustries.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {matchedIndustries.map((ind) => (
                <Link
                  key={ind.id}
                  to={`/industries/${ind.slug}`}
                  className="px-2.5 py-1 text-xs font-medium text-[#081B33] bg-white border border-[#E4E7EC] hover:border-[#155EEF] hover:text-[#155EEF] rounded-md transition-colors"
                >
                  Ngành {ind.name} →
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
