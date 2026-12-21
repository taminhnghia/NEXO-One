import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, ShoppingCart, Save, Printer } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { calculateSolutionTco } from '../../services/unifiedPricingClient';
import { formatMoney, genId } from '../../utils/format';
import type { BillingCycle } from '../../types';
import { A4DocumentModal, type A4DocumentData } from '../../components/common/A4DocumentModal';

const STEPS = [
  'Ngành nghề',
  'Quy mô',
  'Mục tiêu',
  'Chọn dịch vụ',
  'Thời hạn',
  'Xem dự toán',
];

const SOLUTION_PRESETS = [
  {
    id: 'startup',
    label: 'Khởi nghiệp',
    desc: 'Website + Domain + Email cơ bản',
    scale: 'Startup (1–10 nhân sự)',
    goals: ['Xây dựng thương hiệu số'],
    productIds: ['PRD-005', 'PRD-021'],
  },
  {
    id: 'sme',
    label: 'SME',
    desc: 'Vận hành & tăng trưởng số toàn diện',
    scale: 'SME (10–50 nhân sự)',
    goals: ['Tối ưu vận hành', 'Tăng trưởng doanh thu'],
    productIds: ['PRD-005', 'PRD-021', 'PRD-031'],
  },
  {
    id: 'retail_chain',
    label: 'Chuỗi cửa hàng',
    desc: 'Đa chi nhánh, nhận diện & marketing',
    scale: 'Doanh nghiệp vừa (50–200 nhân sự)',
    goals: ['Xây dựng thương hiệu số', 'Tối ưu vận hành', 'Tăng trưởng doanh thu'],
    productIds: ['PRD-005', 'PRD-021', 'PRD-031'],
  },
  {
    id: 'ecommerce',
    label: 'Thương mại điện tử',
    desc: 'Kênh bán hàng online & chuyển đổi số',
    scale: 'SME (10–50 nhân sự)',
    goals: ['Bán hàng online & sàn TMĐT', 'Tăng trưởng doanh thu'],
    productIds: ['PRD-005', 'PRD-021', 'PRD-031'],
  },
  {
    id: 'ai_business',
    label: 'AI Business',
    desc: 'Tự động hóa quy trình AI & n8n',
    scale: 'SME (10–50 nhân sự)',
    goals: ['Tự động hóa AI & n8n', 'Tối ưu vận hành'],
    productIds: ['PRD-005', 'PRD-031'],
  },
];

export const SolutionBuilderPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const addToCart = useNexoStore((s) => s.addToCart);
  const saveSolutionConfig = useNexoStore((s) => s.saveSolutionConfig);
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [industry, setIndustry] = useState(db.industries[1]?.name || 'Coffee & Beverage');
  const [scale, setScale] = useState('SME (10–50 nhân sự)');
  const [goals, setGoals] = useState<string[]>(['Tối ưu vận hành', 'Tăng trưởng doanh thu']);
  const [selectedIds, setSelectedIds] = useState<string[]>(['PRD-005', 'PRD-021', 'PRD-031']);
  const [cycle, setCycle] = useState<BillingCycle>('annually');
  const [planName, setPlanName] = useState(`Phương án ${industry}`);
  const [doc, setDoc] = useState<A4DocumentData | null>(null);

  const selectableProducts = db.products.filter((p) => !p.requiresQuote).slice(0, 36);
  const chosen = selectableProducts.filter((p) => selectedIds.includes(p.id));

  const tco = calculateSolutionTco(
    chosen.map((p) => ({
      id: p.id,
      name: p.name,
      currency: 'VND',
      isOneTime: p.serviceType === 'PROJECT' || p.serviceType === 'DIGITAL_DOWNLOAD',
      setupFee: p.setupFee,
      baseMonthlyOrUnitPrice: p.basePrice,
      renewalMonthlyOrAnnualPrice: p.renewalPrice > 0 ? p.renewalPrice : undefined,
      renewalBillingCycle: p.serviceType === 'DOMAIN' ? 'annually' : 'monthly',
      taxRatePct: db.taxSettings.defaultVatRate,
      priceApproved: !p.requiresQuote,
    })),
    {
      billingCycle: cycle === 'annually' || cycle === 'quarterly' || cycle === 'monthly' ? cycle : 'annually',
      defaultTaxRatePct: db.taxSettings.defaultVatRate,
    }
  );
  const setupTotal = tco.yearlyBreakdown[0].setupAndOneTime;
  const recurringMonthly = chosen.reduce((s, p) => s + (p.serviceType === 'PROJECT' || p.serviceType === 'DIGITAL_DOWNLOAD' ? 0 : p.basePrice), 0);
  const periodMonths = cycle === 'annually' ? 12 : cycle === 'quarterly' ? 3 : 1;
  const recurringPeriodTotal = recurringMonthly * periodMonths;
  const subtotal = tco.firstPaymentExclTax;
  const vat = tco.firstPaymentTax;
  const grandTotal = tco.firstPaymentTotal;
  const tco12Months = tco.tco12MonthsExclTax;
  const tco36Months = tco.tco36MonthsExclTax;
  const hasWebOrMail = chosen.some((p) => p.serviceType === 'HOSTING' || p.serviceType === 'EMAIL_LICENSE' || p.serviceType === 'PROJECT');
  const hasDomain = chosen.some((p) => p.serviceType === 'DOMAIN');

  const toggleProduct = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleSave = () => {
    saveSolutionConfig({
      name: planName || `Phương án ${industry}`,
      industry,
      scale,
      goals,
      selectedProductIds: selectedIds,
      billingCycle: cycle,
      estimatedSetup: setupTotal,
      estimatedRecurring: recurringMonthly,
      status: 'active',
    });
  };

  const handleConvertToCart = () => {
    chosen.forEach((p) => {
      addToCart({
        id: genId('CI'),
        productId: p.id,
        productCode: p.code,
        productName: p.name,
        serviceType: p.serviceType,
        planName: p.plans[0]?.name || 'Standard',
        billingCycle: p.serviceType === 'PROJECT' || p.serviceType === 'DIGITAL_DOWNLOAD' ? 'project' : cycle,
        quantity: 1,
        selectedConfig: {},
        selectedAddonIds: [],
        selectedAddons: [],
        unitPrice: p.serviceType === 'PROJECT' || p.serviceType === 'DIGITAL_DOWNLOAD' ? p.basePrice : p.basePrice * periodMonths,
        setupFee: p.setupFee,
        recurringUnitPrice: p.serviceType === 'PROJECT' || p.serviceType === 'DIGITAL_DOWNLOAD' ? 0 : p.basePrice * periodMonths,
        renewalPrice: p.renewalPrice,
        requiresQuote: false,
      });
    });
    navigate('/cart');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-3xl font-bold text-[#081B33]">Solution Builder V2 — Tự cấu hình giải pháp</h1>
      <p className="text-sm text-[#667085] mt-1.5">Xây dựng cấu hình nhiều dịch vụ, xem dự toán TCO 12/36 tháng theo thời gian thực và chuyển thành giỏ hàng hoặc PDF A4.</p>

      {/* Industry / Scenario Presets */}
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {SOLUTION_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => {
              setScale(preset.scale);
              setGoals(preset.goals);
              const validIds = preset.productIds.filter((id) => selectableProducts.some((p) => p.id === id));
              if (validIds.length > 0) setSelectedIds(validIds);
              setPlanName(`Gói đề xuất ${preset.label}`);
            }}
            className="text-left p-3 rounded-md border border-[#E4E7EC] bg-white hover:border-[#155EEF] transition-colors"
          >
            <p className="text-xs font-bold text-[#081B33]">{preset.label}</p>
            <p className="text-[11px] text-[#667085] mt-0.5 line-clamp-2">{preset.desc}</p>
          </button>
        ))}
      </div>

      {/* Stepper */}
      <div className="mt-6 flex flex-wrap gap-2">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            onClick={() => setStep(idx)}
            className={`px-3 py-2 text-xs font-semibold rounded-md border transition-colors ${
              step === idx ? 'bg-[#155EEF] text-white border-[#155EEF]' : idx < step ? 'bg-[#EFF5FF] text-[#155EEF] border-blue-200' : 'bg-white text-[#667085] border-[#E4E7EC]'
            }`}
          >
            0{idx + 1}. {label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-[#E4E7EC] rounded-lg p-6 min-h-[340px] flex flex-col justify-between">
          <div>
            {step === 0 && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-[#101828]">Bước 1: Chọn ngành nghề</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {db.industries.map((ind) => (
                    <button
                      key={ind.id}
                      onClick={() => setIndustry(ind.name)}
                      className={`p-3 text-left text-xs font-semibold rounded-md border ${industry === ind.name ? 'border-[#155EEF] bg-[#EFF5FF] text-[#155EEF]' : 'border-[#E4E7EC] text-[#344054]'}`}
                    >
                      {ind.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-[#101828]">Bước 2: Chọn quy mô doanh nghiệp</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {['Cá nhân / Hộ kinh doanh', 'Startup (1–10 nhân sự)', 'SME (10–50 nhân sự)', 'Doanh nghiệp vừa (50–200 nhân sự)', 'Tập đoàn / Đa chi nhánh'].map((s) => (
                    <button
                      key={s}
                      onClick={() => setScale(s)}
                      className={`p-4 text-left text-sm font-medium rounded-md border ${scale === s ? 'border-[#155EEF] bg-[#EFF5FF] text-[#155EEF]' : 'border-[#E4E7EC]'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-[#101828]">Bước 3: Mục tiêu ưu tiên</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {['Xây dựng thương hiệu số', 'Bán hàng online & sàn TMĐT', 'Tối ưu vận hành', 'Tăng trưởng doanh thu', 'Tự động hóa AI & n8n', 'An toàn dữ liệu & IT'].map((g) => {
                    const active = goals.includes(g);
                    return (
                      <button
                        key={g}
                        onClick={() => setGoals((prev) => active ? prev.filter((x) => x !== g) : [...prev, g])}
                        className={`p-3.5 text-left text-sm rounded-md border flex items-center gap-2 ${active ? 'border-[#155EEF] bg-[#EFF5FF] text-[#155EEF] font-semibold' : 'border-[#E4E7EC]'}`}
                      >
                        <Check className={`w-4 h-4 ${active ? 'opacity-100' : 'opacity-20'}`} />
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-[#101828]">Bước 4: Chọn sản phẩm & dịch vụ ({selectedIds.length} đã chọn)</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {selectableProducts.map((p) => {
                    const checked = selectedIds.includes(p.id);
                    return (
                      <label key={p.id} className={`flex items-start gap-2.5 p-3 rounded-md border cursor-pointer ${checked ? 'border-[#155EEF] bg-[#EFF5FF]/40' : 'border-[#E4E7EC]'}`}>
                        <input type="checkbox" checked={checked} onChange={() => toggleProduct(p.id)} className="mt-1 accent-[#155EEF]" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#101828]">{p.name}</p>
                          <p className="text-[11px] text-[#667085] font-mono tabular-nums">{formatMoney(p.basePrice, currency, db.currencies)}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-[#101828]">Bước 5: Chọn chu kỳ thanh toán</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {([
                    ['monthly', 'Theo tháng', 'Thanh toán theo giá niêm yết từng tháng'],
                    ['quarterly', 'Theo quý (3 tháng)', 'Không tự động giảm giá nếu chưa duyệt chính sách'],
                    ['annually', 'Theo năm (12 tháng)', 'Áp dụng ưu đãi từ Pricing Engine khi được duyệt'],
                  ] as const).map(([k, title, sub]) => (
                    <button
                      key={k}
                      onClick={() => setCycle(k)}
                      className={`p-4 text-left rounded-md border ${cycle === k ? 'border-[#155EEF] bg-[#EFF5FF]' : 'border-[#E4E7EC]'}`}
                    >
                      <p className="text-sm font-bold text-[#081B33]">{title}</p>
                      <p className="text-xs text-[#667085] mt-1">{sub}</p>
                    </button>
                  ))}
                </div>
                <div className="pt-3">
                  <label className="text-xs font-semibold text-[#344054]">Đặt tên phương án để lưu trữ</label>
                  <input value={planName} onChange={(e) => setPlanName(e.target.value)} className="mt-1 w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md" />
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-[#101828]">Bước 6: Tổng kết phương án & Xuất chứng từ</h2>
                <div className="text-sm text-[#344054] space-y-1">
                  <p><strong>Phương án:</strong> {planName}</p>
                  <p><strong>Ngành nghề:</strong> {industry} · <strong>Quy mô:</strong> {scale}</p>
                  <p><strong>Mục tiêu:</strong> {goals.join(', ')}</p>
                </div>
                <div className="border-t border-[#E4E7EC] pt-3 divide-y divide-[#E4E7EC]">
                  {chosen.map((p) => (
                    <div key={p.id} className="py-2 flex justify-between text-xs">
                      <span>{p.name}</span>
                      <span className="font-mono tabular-nums">{formatMoney(p.basePrice + p.setupFee, currency, db.currencies)}</span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button onClick={handleConvertToCart} className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#155EEF] rounded-md">
                    <ShoppingCart className="w-4 h-4" /> Chuyển sang Giỏ hàng
                  </button>
                  <button onClick={handleSave} className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border border-[#E4E7EC] rounded-md">
                    <Save className="w-4 h-4" /> Lưu phương án
                  </button>
                  <button
                    onClick={() =>
                      setDoc({
                        docType: 'DỰ TOÁN GIẢI PHÁP (DEMO)',
                        docNumber: `SB-${Date.now().toString().slice(-4)}`,
                        date: new Date().toISOString(),
                        title: planName,
                        customerName: `Khách hàng (${industry})`,
                        items: chosen.map((p) => ({ name: p.name, qty: 1, unitPrice: p.basePrice, setupFee: p.setupFee, total: p.basePrice + p.setupFee })),
                        subtotal,
                        discount: 0,
                        taxRate: db.taxSettings.defaultVatRate,
                        taxAmount: vat,
                        total: grandTotal,
                      })
                    }
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-[#E4E7EC] rounded-md"
                  >
                    <Printer className="w-4 h-4" /> Xuất PDF A4
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-6 mt-6 border-t border-[#E4E7EC]">
            <button
              disabled={step === 0}
              onClick={() => setStep(Math.max(0, step - 1))}
              className="inline-flex items-center gap-1 px-4 py-2 text-sm font-medium border border-[#E4E7EC] rounded-md disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> Quay lại
            </button>
            <button
              disabled={step === STEPS.length - 1}
              onClick={() => setStep(Math.min(STEPS.length - 1, step + 1))}
              className="inline-flex items-center gap-1 px-4 py-2 text-sm font-semibold text-white bg-[#155EEF] rounded-md disabled:opacity-40"
            >
              Tiếp theo <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Pricing Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-3">
          <h2 className="text-base font-bold text-[#081B33]">Dự toán trực tiếp (Demo)</h2>
          <p className="text-xs text-[#667085]">{chosen.length} dịch vụ đã chọn · Chu kỳ: {cycle}</p>
          <div className="pt-3 border-t border-[#E4E7EC] space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#667085]">Phí khởi tạo / dự án</span>
              <span className="font-mono tabular-nums">{formatMoney(setupTotal, currency, db.currencies)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#667085]">Phí định kỳ ({cycle})</span>
              <span className="font-mono tabular-nums">{formatMoney(recurringPeriodTotal, currency, db.currencies)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#667085]">VAT ({db.taxSettings.defaultVatRate}%)</span>
              <span className="font-mono tabular-nums">{formatMoney(vat, currency, db.currencies)}</span>
            </div>
          </div>
          <div className="pt-3 border-t border-[#E4E7EC] flex justify-between items-baseline">
            <span className="text-sm font-semibold text-[#101828]">Tổng dự toán kỳ đầu</span>
            <span className="text-xl font-bold font-mono tabular-nums text-[#155EEF]">{formatMoney(grandTotal, currency, db.currencies)}</span>
          </div>
          <div className="pt-3 border-t border-[#E4E7EC] space-y-2 text-[11px] bg-[#F7F9FC] p-3 rounded-md">
            <p className="font-semibold text-[#081B33]">Ước tính TCO theo năm (chưa gồm VAT)</p>
            <div className="grid grid-cols-3 gap-1 text-[10px] font-mono text-[#667085] border-b border-[#E4E7EC] pb-1">
              <span>Năm</span>
              <span className="text-right">Setup/1 lần</span>
              <span className="text-right">Tổng năm</span>
            </div>
            {tco.yearlyBreakdown.map((yr) => (
              <div key={yr.year} className="grid grid-cols-3 gap-1 font-mono tabular-nums">
                <span className="text-[#344054]">Năm {yr.year}</span>
                <span className="text-right text-[#667085]">{formatMoney(yr.setupAndOneTime + yr.implementation, currency, db.currencies)}</span>
                <span className="text-right font-semibold text-[#101828]">{formatMoney(yr.subtotalExclTax, currency, db.currencies)}</span>
              </div>
            ))}
            <div className="flex justify-between pt-1.5 border-t border-[#E4E7EC]">
              <span className="text-[#667085]">TCO 12 tháng</span>
              <span className="font-mono font-semibold text-[#101828]">{formatMoney(tco12Months, currency, db.currencies)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#667085]">TCO 36 tháng</span>
              <span className="font-mono font-semibold text-[#155EEF]">{formatMoney(tco36Months, currency, db.currencies)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#667085]">Gia hạn dự kiến/năm</span>
              <span className="font-mono font-semibold text-[#344054]">{formatMoney(tco.renewalYearlyExclTax, currency, db.currencies)}</span>
            </div>
            {hasWebOrMail && !hasDomain && (
              <p className="text-[#D97706] pt-1">
                Lưu ý phụ thuộc: Cấu hình có Website/Hosting/Email nhưng chưa kèm Tên miền riêng.
              </p>
            )}
          </div>
          {db.savedSolutions.length > 0 && (
            <div className="pt-4 border-t border-[#E4E7EC]">
              <p className="text-xs font-semibold text-[#667085] mb-2">Phương án đã lưu ({db.savedSolutions.length})</p>
              <div className="space-y-1.5 text-xs">
                {db.savedSolutions.slice(0, 3).map((s) => (
                  <button
                    key={s.id}
                    onClick={() => { setSelectedIds(s.selectedProductIds); setPlanName(s.name); setCycle(s.billingCycle); }}
                    className="w-full text-left px-2.5 py-1.5 rounded bg-[#F7F9FC] hover:bg-[#EFF5FF]"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
      <A4DocumentModal doc={doc} onClose={() => setDoc(null)} />
    </div>
  );
};
