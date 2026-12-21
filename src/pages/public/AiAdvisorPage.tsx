import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Cpu, Printer, ShoppingCart, FileText, Trash2, Info } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { formatMoney, genId } from '../../utils/format';
import { calculateSolutionTco } from '../../services/unifiedPricingClient';
import { A4DocumentModal, type A4DocumentData } from '../../components/common/A4DocumentModal';

export const AiAdvisorPage: React.FC = () => {
  const [params] = useSearchParams();
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const addToCart = useNexoStore((s) => s.addToCart);
  const createQuotation = useNexoStore((s) => s.createQuotation);
  const addToast = useNexoStore((s) => s.addToast);
  const navigate = useNavigate();

  const [industry, setIndustry] = useState('Coffee & Beverage');
  const [scale, setScale] = useState('sme');
  const [employees, setEmployees] = useState(20);
  const [budget, setBudget] = useState('medium');
  const [goals, setGoals] = useState<string[]>(['website', 'marketing']);
  const [freeText, setFreeText] = useState(params.get('q') || '');
  const [generated, setGenerated] = useState(Boolean(params.get('q')));
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [doc, setDoc] = useState<A4DocumentData | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMode, setAiMode] = useState<'rule_based' | 'rule_based_fallback' | 'gemini_live'>('rule_based');
  const [aiSummary, setAiSummary] = useState('');
  const [serverIds, setServerIds] = useState<string[] | null>(null);

  const toggleGoal = (g: string) =>
    setGoals((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]));

  const runAnalysis = async () => {
    setRemovedIds([]);
    setGenerated(true);
    setAiLoading(true);
    try {
      const resp = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ industry, scale, employees, budget, goals, freeText }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          mode?: 'rule_based' | 'rule_based_fallback' | 'gemini_live';
          recommendedIds?: string[];
          summary?: string;
        };
        if (Array.isArray(data.recommendedIds) && data.recommendedIds.length > 0) {
          setServerIds(data.recommendedIds);
        }
        setAiMode(data.mode || 'rule_based');
        setAiSummary(data.summary || '');
      } else {
        setServerIds(null);
        setAiMode('rule_based');
      }
    } catch {
      setServerIds(null);
      setAiMode('rule_based_fallback');
    } finally {
      setAiLoading(false);
    }
  };

  const recommendations = useMemo(() => {
    const ids = new Set<string>();
    if (serverIds && serverIds.length > 0) {
      serverIds.forEach((id) => ids.add(id));
    } else {
      const text = freeText.toLowerCase();
      ids.add('PRD-005'); // Business Hosting
      ids.add('PRD-021'); // Business Email
      if (goals.includes('website') || text.includes('web') || text.includes('cà phê')) ids.add('PRD-031');
      if (goals.includes('erp') || scale === 'enterprise' || employees >= 25 || text.includes('erp')) ids.add('PRD-051');
      if (goals.includes('marketing') || text.includes('marketing') || text.includes('ads')) ids.add('PRD-071');
      if (goals.includes('ai') || text.includes('ai') || text.includes('chatbot') || text.includes('n8n')) {
        ids.add('PRD-061');
        ids.add('PRD-067');
      }
      if (goals.includes('ecommerce') || text.includes('sàn') || text.includes('shopee') || text.includes('bán hàng')) {
        ids.add('PRD-032');
        ids.add('PRD-093');
      }
      if (budget === 'high' || scale === 'enterprise') ids.add('PRD-101');
    }

    return Array.from(ids)
      .filter((id) => !removedIds.includes(id))
      .map((id) => db.products.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((p, idx) => ({
        product: p,
        phase: idx < 3 ? 'Triển khai ngay (Giai đoạn 1)' : 'Mở rộng sau (Giai đoạn 2)',
        reason: `Phù hợp với ngành ${industry} (${employees} nhân sự) và mục tiêu bạn đã chọn.`,
      }));
  }, [serverIds, goals, scale, employees, budget, freeText, industry, removedIds, db.products]);

  const tcoLinesFor = (list: typeof recommendations) =>
    list.map((r) => ({
      id: r.product.id,
      name: r.product.name,
      currency: 'VND',
      isOneTime: r.product.serviceType === 'PROJECT',
      setupFee: r.product.setupFee,
      baseMonthlyOrUnitPrice: r.product.basePrice,
      renewalMonthlyOrAnnualPrice:
        r.product.serviceType === 'PROJECT' ? undefined : r.product.renewalPrice || r.product.basePrice,
      renewalBillingCycle: 'monthly' as const,
    }));

  const fullTco = useMemo(() => calculateSolutionTco(tcoLinesFor(recommendations)), [recommendations]);
  const totalSetup = fullTco.yearlyBreakdown[0].setupAndOneTime;
  const totalMonthly = recommendations.reduce((s, r) => s + (r.product.serviceType === 'PROJECT' ? 0 : r.product.basePrice), 0);

  const proposals = useMemo(() => {
    const essentialList = recommendations.slice(0, Math.min(2, recommendations.length));
    const growthList = recommendations.slice(0, Math.min(4, recommendations.length));
    const advancedList = recommendations;
    return [
      {
        tier: 'ESSENTIAL' as const,
        title: 'Gói ESSENTIAL (Khởi động)',
        scope: 'Tập trung nền tảng cốt lõi, triển khai nhanh gọn.',
        unmetNeeds: recommendations.length > essentialList.length
          ? `Chưa bao gồm ${recommendations.length - essentialList.length} hạng mục mở rộng.`
          : 'Đáp ứng toàn bộ mục tiêu hiện tại.',
        items: essentialList,
        tco: calculateSolutionTco(tcoLinesFor(essentialList)),
      },
      {
        tier: 'GROWTH' as const,
        title: 'Gói GROWTH (Tăng trưởng)',
        scope: 'Đồng bộ vận hành & kênh thu hút khách hàng.',
        unmetNeeds: recommendations.length > growthList.length
          ? `Chưa bao gồm ${recommendations.length - growthList.length} hạng mục nâng cao.`
          : 'Đáp ứng đầy đủ mục tiêu đã chọn.',
        items: growthList,
        tco: calculateSolutionTco(tcoLinesFor(growthList)),
      },
      {
        tier: 'ADVANCED' as const,
        title: 'Gói ADVANCED (Toàn diện)',
        scope: 'Triển khai trọn bộ đề xuất phân kỳ Giai đoạn 1 & 2.',
        unmetNeeds: 'Cần xác nhận báo giá thương mại & khảo sát SLA.',
        items: advancedList,
        tco: fullTco,
      },
    ];
  }, [recommendations, fullTco]);

  const handleConvertCart = () => {
    for (const r of recommendations) {
      if (r.product.requiresQuote) continue;
      addToCart({
        id: genId('CI'),
        productId: r.product.id,
        productCode: r.product.code,
        productName: r.product.name,
        serviceType: r.product.serviceType,
        planName: r.product.plans[0]?.name || 'Standard',
        billingCycle: r.product.serviceType === 'PROJECT' ? 'project' : 'monthly',
        quantity: 1,
        selectedConfig: {},
        selectedAddonIds: [],
        selectedAddons: [],
        unitPrice: r.product.basePrice,
        setupFee: r.product.setupFee,
        recurringUnitPrice: r.product.serviceType === 'PROJECT' ? 0 : r.product.basePrice,
        renewalPrice: r.product.renewalPrice,
        requiresQuote: false,
      });
    }
    navigate('/cart');
  };

  const handleCreateQuote = () => {
    const q = createQuotation({
      title: `Đề xuất giải pháp cho ngành ${industry}`,
      customerName: `Khách hàng tư vấn (${industry})`,
      customerEmail: 'customer@example.com',
      items: recommendations.map((r) => ({
        id: genId('QI'),
        productId: r.product.id,
        name: r.product.name,
        description: r.phase,
        quantity: 1,
        unitPrice: r.product.basePrice,
        setupFee: r.product.setupFee,
        billingCycle: r.product.serviceType === 'PROJECT' ? 'project' : 'monthly',
        discount: 0,
      })),
      notes: freeText || `Tạo từ Rule-based AI Solution Advisor (Demo Mode).`,
    });
    addToast({ type: 'success', title: `Đã chuyển thành báo giá ${q.code}` });
    navigate('/account/quotations');
  };

  const openPdf = () => {
    const subtotal = totalSetup + totalMonthly;
    const taxAmount = Math.round(subtotal * 0.08);
    setDoc({
      docType: 'ĐỀ XUẤT GIẢI PHÁP (DEMO)',
      docNumber: `DX-AI-${Date.now().toString().slice(-4)}`,
      date: new Date().toISOString(),
      title: `Lộ trình công nghệ ngành ${industry} (${employees} nhân sự)`,
      customerName: `Khách hàng tư vấn — ${industry}`,
      items: recommendations.map((r) => ({
        name: r.product.name,
        detail: r.phase,
        qty: 1,
        unitPrice: r.product.basePrice,
        setupFee: r.product.setupFee,
        total: r.product.basePrice + r.product.setupFee,
      })),
      subtotal,
      discount: 0,
      taxRate: 8,
      taxAmount,
      total: subtotal + taxAmount,
      notes: 'Tạo bởi Rule-based Recommendation Engine (Demo Mode — chưa dùng AI API thật).',
    });
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <Cpu className="w-4 h-4" />{' '}
            {aiMode === 'gemini_live'
              ? 'Gemini AI Server Proxy (Đang hoạt động)'
              : 'Rule-based Recommendation Engine (Không yêu cầu API trả phí)'}
          </p>
          <h1 className="text-3xl font-bold text-[#081B33] mt-1">AI Solution Advisor</h1>
          <p className="text-sm text-[#667085] mt-1">
            Phân tích nhu cầu trực tiếp từ danh mục dịch vụ của NEXO ONE. Tự động sử dụng Gemini server-side khi được cấu hình hoặc fallback sang Rule-based Engine.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-2.5 p-3.5 bg-[#EFF5FF] border border-blue-200 rounded-lg text-xs text-[#1E3A8A]">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p>Giá, thuế và chiết khấu luôn do Pricing Engine tính toán chính xác, không do AI tự suy đoán.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <div className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
          <h2 className="text-base font-bold text-[#101828]">Mô tả nhu cầu của doanh nghiệp</h2>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#344054]">Ngành nghề</label>
            <select value={industry} onChange={(e) => setIndustry(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md bg-white">
              {db.industries.map((ind) => <option key={ind.id} value={ind.name}>{ind.name}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#344054]">Quy mô</label>
              <select value={scale} onChange={(e) => setScale(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md bg-white">
                <option value="startup">Startup / Cá nhân</option>
                <option value="sme">Doanh nghiệp SME</option>
                <option value="enterprise">Doanh nghiệp lớn</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#344054]">Số nhân sự</label>
              <input type="number" min={1} value={employees} onChange={(e) => setEmployees(Number(e.target.value) || 1)} className="w-full px-3 py-2 text-sm font-mono border border-[#E4E7EC] rounded-md" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#344054]">Mức ngân sách dự kiến</label>
            <select value={budget} onChange={(e) => setBudget(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md bg-white">
              <option value="low">Tiết kiệm (khởi đầu nhanh)</option>
              <option value="medium">Trung bình (đồng bộ nền tảng)</option>
              <option value="high">Cao (ERP + IT quản trị + tự động hóa)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-[#344054]">Mục tiêu ưu tiên</label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                ['website', 'Xây dựng Website'],
                ['ecommerce', 'Bán hàng Online / Sàn'],
                ['erp', 'Quản trị ERP / CRM'],
                ['marketing', 'Tăng trưởng Marketing'],
                ['ai', 'AI & Tự động hóa n8n'],
              ].map(([k, l]) => (
                <label key={k} className={`flex items-center gap-2 p-2.5 border rounded-md cursor-pointer ${goals.includes(k) ? 'border-[#155EEF] bg-[#EFF5FF]/50' : 'border-[#E4E7EC]'}`}>
                  <input type="checkbox" checked={goals.includes(k)} onChange={() => toggleGoal(k)} className="accent-[#155EEF]" />
                  <span>{l}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#344054]">Yêu cầu chi tiết (tùy chọn)</label>
            <textarea
              rows={3}
              value={freeText}
              onChange={(e) => setFreeText(e.target.value)}
              placeholder="Ví dụ: Cần chatbot trả lời khách buổi tối và đồng bộ đơn hàng Shopee..."
              className="w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md"
            />
          </div>

          <button
            onClick={() => { void runAnalysis(); }}
            disabled={aiLoading}
            className="w-full py-3 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md disabled:opacity-60"
          >
            {aiLoading ? 'Đang phân tích nhu cầu...' : 'Phân tích & Đề xuất giải pháp'}
          </button>
        </div>

        {/* Recommendations */}
        <div className="lg:col-span-7 space-y-4">
          {!generated ? (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-12 text-center">
              <Cpu className="w-10 h-10 text-[#667085] mx-auto" />
              <p className="text-sm text-[#344054] font-medium mt-3">Nhập nhu cầu và nhấn &ldquo;Phân tích & Đề xuất giải pháp&rdquo;.</p>
              <p className="text-xs text-[#667085] mt-1">Hệ thống sẽ phân giai đoạn triển khai, dự toán chi phí và cho phép xuất báo giá A4.</p>
            </div>
          ) : (
            <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E4E7EC]">
                <div>
                  <h2 className="text-lg font-bold text-[#081B33]">Lộ trình đề xuất cho ngành {industry}</h2>
                  <p className="text-xs text-[#667085] mt-0.5">Quy mô {employees} nhân sự · {recommendations.length} hạng mục được chọn</p>
                  {aiSummary && <p className="text-xs text-[#344054] mt-1.5">{aiSummary}</p>}
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#667085]">Dự toán khởi tạo (Year 1 Setup)</p>
                  <p className="text-lg font-bold font-mono tabular-nums text-[#081B33]">{formatMoney(totalSetup, currency, db.currencies)}</p>
                  <p className="text-xs text-[#155EEF] font-mono tabular-nums">Định kỳ: {formatMoney(totalMonthly, currency, db.currencies)}/tháng · TCO 12T: {formatMoney(fullTco.tco12MonthsInclTax, currency, db.currencies)}</p>
                </div>
              </div>

              {/* V2: 3 Structured Proposals */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {proposals.map((prop) => (
                  <div
                    key={prop.tier}
                    className={`rounded-lg border p-3.5 text-xs space-y-2 ${
                      prop.tier === 'GROWTH' ? 'border-[#155EEF] bg-[#EFF5FF]/40' : 'border-[#E4E7EC] bg-[#F7F9FC]'
                    }`}
                  >
                    <p className="font-mono font-bold text-[#155EEF]">{prop.tier}</p>
                    <p className="font-bold text-[#081B33]">{prop.title}</p>
                    <p className="text-[#344054]">{prop.scope}</p>
                    <div className="pt-2 border-t border-[#E4E7EC] font-mono tabular-nums space-y-0.5">
                      <p>Hạng mục: <strong>{prop.items.length}</strong></p>
                      <p>Setup: <strong>{formatMoney(prop.tco.yearlyBreakdown[0].setupAndOneTime, currency, db.currencies)}</strong></p>
                      <p>TCO 12 tháng: <strong>{formatMoney(prop.tco.tco12MonthsInclTax, currency, db.currencies)}</strong></p>
                      <p>TCO 36 tháng: <strong>{formatMoney(prop.tco.tco36MonthsInclTax, currency, db.currencies)}</strong></p>
                    </div>
                    <p className="text-[11px] text-[#667085]">{prop.unmetNeeds}</p>
                  </div>
                ))}
              </div>

              <div className="divide-y divide-[#E4E7EC]">
                {recommendations.map((r) => (
                  <div key={r.product.id} className="py-3.5 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-semibold text-[#155EEF]">{r.phase}</p>
                      <p className="text-sm font-bold text-[#101828] mt-0.5">{r.product.name}</p>
                      <p className="text-xs text-[#667085] mt-0.5">{r.reason}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right text-xs font-mono tabular-nums">
                        <p className="font-semibold text-[#101828]">{formatMoney(r.product.basePrice, currency, db.currencies)}</p>
                        {r.product.setupFee > 0 && <p className="text-[#667085]">+{formatMoney(r.product.setupFee, currency, db.currencies)} setup</p>}
                      </div>
                      <button
                        onClick={() => setRemovedIds((prev) => [...prev, r.product.id])}
                        className="p-1.5 text-[#667085] hover:text-[#DC2626]"
                        aria-label="Loại bỏ hạng mục"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#E4E7EC] flex flex-wrap gap-2.5">
                <button
                  onClick={handleConvertCart}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
                >
                  <ShoppingCart className="w-4 h-4" /> Thêm vào giỏ hàng
                </button>
                <button
                  onClick={handleCreateQuote}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#081B33] bg-[#F7F9FC] border border-[#E4E7EC] hover:border-[#155EEF] rounded-md"
                >
                  <FileText className="w-4 h-4" /> Chuyển thành báo giá
                </button>
                <button
                  onClick={openPdf}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#E4E7EC] hover:border-[#155EEF] rounded-md"
                >
                  <Printer className="w-4 h-4" /> Xuất PDF A4
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <A4DocumentModal doc={doc} onClose={() => setDoc(null)} />
    </div>
  );
};
