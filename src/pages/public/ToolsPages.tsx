import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Copy, Download, AlertCircle, ArrowRight } from 'lucide-react';
import { FREE_TOOLS_CATALOG } from '../../data/seeds/contentSeed';
import { formatMoney } from '../../utils/format';
import { useNexoStore } from '../../stores/useNexoStore';
import { QrCodeDisplay } from '../../components/common/QrCodeCanvas';
import { SmartInterlinkSection } from '../../components/common/SmartInterlinkSection';

export const ToolsCenterPage: React.FC = () => {
  const [cat, setCat] = useState('ALL');
  const cats = ['ALL', ...Array.from(new Set(FREE_TOOLS_CATALOG.map((t) => t.category)))];
  const filtered = FREE_TOOLS_CATALOG.filter((t) => cat === 'ALL' || t.category === cat);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#081B33]">30 Công cụ Miễn phí cho Doanh nghiệp</h1>
        <p className="text-sm text-[#667085] mt-1.5">
          Các công cụ chạy trực tiếp trên trình duyệt hoạt động thực tế. Các công cụ cần API bên ngoài được ghi chú rõ ràng.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border ${cat === c ? 'bg-[#081B33] text-white border-[#081B33]' : 'bg-white text-[#344054] border-[#E4E7EC]'}`}
          >
            {c === 'ALL' ? `Tất cả (${FREE_TOOLS_CATALOG.length})` : c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filtered.map((t) => (
          <Link
            key={t.code}
            to={t.slug === 'domain-search' ? '/domain-search' : t.slug === 'digital-asset-manager' ? '/account/assets' : `/tools/${t.slug}`}
            className="bg-white border border-[#E4E7EC] rounded-lg p-5 hover:border-[#155EEF] transition-colors flex flex-col justify-between"
          >
            <div>
              <p className="text-[11px] font-mono text-[#667085]">{t.code} · {t.category}</p>
              <h2 className="text-sm font-bold text-[#081B33] mt-1.5">{t.name}</h2>
              <p className="text-xs text-[#667085] mt-1.5 leading-relaxed">{t.description}</p>
            </div>
            <p className="text-[11px] font-semibold mt-4 text-[#155EEF]">
              {t.isRealClientSide ? 'Hoạt động trên trình duyệt →' : 'Cần API / Chế độ Demo →'}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
};

function downloadText(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const ToolDetailPage: React.FC = () => {
  const { slug } = useParams();
  const addToast = useNexoStore((s) => s.addToast);
  const tool = FREE_TOOLS_CATALOG.find((t) => t.slug === slug) || FREE_TOOLS_CATALOG[7];

  // Shared local tool states
  const [utm, setUtm] = useState({ url: 'https://example.com', source: 'facebook', medium: 'cpc', campaign: 'tet_2027' });
  const [adBudget, setAdBudget] = useState({ budget: 15000000, cpc: 4500, cr: 3.5 });
  const [roas, setRoas] = useState({ spend: 10000000, revenue: 45000000, margin: 35 });
  const [cac, setCac] = useState({ marketingCost: 20000000, newCustomers: 25, avgOrder: 1200000, freqPerYear: 4, lifespanYears: 2 });
  const [webCost, setWebCost] = useState({ type: 'corporate', pages: 8, lang: 1, seo: true });
  const [erpCost, setErpCost] = useState({ users: 15, branches: 2, modules: 4 });
  const [brandKeyword, setBrandKeyword] = useState('Roar');
  const [seoInput, setSeoInput] = useState({ title: 'NEXO ONE — Một nền tảng. Mọi giải pháp.', desc: 'Giải pháp công nghệ toàn diện, hạ tầng số, website, ERP, AI và Marketing cho doanh nghiệp Việt Nam.' });
  const [sig, setSig] = useState({ name: 'Nguyễn Minh An', title: 'Giám đốc Vận hành', company: 'ROAR Coffee (Demo)', email: 'an@example.com', phone: '0900 000 001' });
  const [qrText, setQrText] = useState('https://example.com');
  const [qrType, setQrType] = useState<'url' | 'text' | 'phone' | 'email' | 'wifi' | 'vcard' | 'referral'>('url');
  const [qrWifi, setQrWifi] = useState({ ssid: 'NEXO-Office', password: 'password-demo' });
  const [commCalc, setCommCalc] = useState({ avgValue: 12000000, leads: 20, convPct: 25, ratePct: 15, renewalPct: 60 });
  const [profitCalc, setProfitCalc] = useState({ contract: 30000000, infra: 2000000, design: 3000000, dev: 8000000, content: 2000000, commission: 3000000, other: 1000000 });
  const [renCalc, setRenCalc] = useState({ monthly: 500000, months: 12 });
  const [freeCalc, setFreeCalc] = useState({ targetMonthly: 35000000, billableDays: 16, hoursPerDay: 6 });
  const [shortUrlInput, setShortUrlInput] = useState('https://example.com/san-pham-demo');
  const [shortCodes, setShortCodes] = useState<{ code: string; url: string }[]>([]);
  const [baseHex, setBaseHex] = useState('#155EEF');
  const [dxAnswers, setDxAnswers] = useState<boolean[]>([true, true, false, false, false, false]);
  const [compressedInfo, setCompressedInfo] = useState<string>('');
  const [calMonth, setCalMonth] = useState('2027-01');

  const copy = (txt: string) => {
    navigator.clipboard?.writeText(txt).catch(() => {});
    addToast({ type: 'success', title: 'Đã sao chép kết quả.' });
  };

  const utmResult = useMemo(() => {
    try {
      const u = new URL(utm.url.startsWith('http') ? utm.url : `https://${utm.url}`);
      if (utm.source) u.searchParams.set('utm_source', utm.source);
      if (utm.medium) u.searchParams.set('utm_medium', utm.medium);
      if (utm.campaign) u.searchParams.set('utm_campaign', utm.campaign);
      return u.toString();
    } catch {
      return 'URL chưa hợp lệ';
    }
  }, [utm]);

  const handleCompressImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const maxW = 1280;
      const scale = Math.min(1, maxW / img.width);
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return;
          setCompressedInfo(`Gốc: ${(file.size / 1024).toFixed(1)} KB → Sau nén WebP: ${(blob.size / 1024).toFixed(1)} KB`);
          const dlUrl = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = dlUrl;
          a.download = `nexo-compressed-${file.name.replace(/\.[^.]+$/, '')}.webp`;
          a.click();
          URL.revokeObjectURL(dlUrl);
        },
        'image/webp',
        0.78
      );
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const renderToolBody = () => {
    switch (tool.slug) {
      case 'utm-builder':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <input value={utm.url} onChange={(e) => setUtm({ ...utm, url: e.target.value })} placeholder="Website URL" className="px-3 py-2 border border-[#E4E7EC] rounded-md sm:col-span-2" />
              <input value={utm.source} onChange={(e) => setUtm({ ...utm, source: e.target.value })} placeholder="utm_source" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
              <input value={utm.medium} onChange={(e) => setUtm({ ...utm, medium: e.target.value })} placeholder="utm_medium" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
              <input value={utm.campaign} onChange={(e) => setUtm({ ...utm, campaign: e.target.value })} placeholder="utm_campaign" className="px-3 py-2 border border-[#E4E7EC] rounded-md sm:col-span-2" />
            </div>
            <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md font-mono text-xs break-all">{utmResult}</div>
            <button onClick={() => copy(utmResult)} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
              <Copy className="w-3.5 h-3.5" /> Sao chép link UTM
            </button>
          </div>
        );

      case 'advertising-budget-calculator': {
        const clicks = Math.round(adBudget.budget / Math.max(1, adBudget.cpc));
        const leads = Math.round((clicks * adBudget.cr) / 100);
        const cpl = leads > 0 ? Math.round(adBudget.budget / leads) : 0;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div><label className="text-xs font-semibold">Ngân sách Media (VND)</label><input type="number" value={adBudget.budget} onChange={(e) => setAdBudget({ ...adBudget, budget: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="text-xs font-semibold">CPC ước tính (VND)</label><input type="number" value={adBudget.cpc} onChange={(e) => setAdBudget({ ...adBudget, cpc: Number(e.target.value) || 1 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="text-xs font-semibold">Tỷ lệ chuyển đổi (%)</label><input type="number" step="0.1" value={adBudget.cr} onChange={(e) => setAdBudget({ ...adBudget, cr: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">Lượt click dự kiến</p><p className="text-xl font-bold font-mono tabular-nums mt-1">{clicks.toLocaleString('vi-VN')}</p></div>
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">Lead dự kiến</p><p className="text-xl font-bold font-mono tabular-nums mt-1 text-[#155EEF]">{leads.toLocaleString('vi-VN')}</p></div>
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">CPL dự kiến</p><p className="text-xl font-bold font-mono tabular-nums mt-1">{formatMoney(cpl)}</p></div>
            </div>
          </div>
        );
      }

      case 'roas-calculator': {
        const val = roas.spend > 0 ? roas.revenue / roas.spend : 0;
        const breakEven = roas.margin > 0 ? 100 / roas.margin : 0;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div><label className="text-xs font-semibold">Chi phí Ads (VND)</label><input type="number" value={roas.spend} onChange={(e) => setRoas({ ...roas, spend: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="text-xs font-semibold">Doanh thu từ Ads (VND)</label><input type="number" value={roas.revenue} onChange={(e) => setRoas({ ...roas, revenue: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="text-xs font-semibold">Biên lợi nhuận gộp (%)</label><input type="number" value={roas.margin} onChange={(e) => setRoas({ ...roas, margin: Number(e.target.value) || 1 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">ROAS thực tế</p><p className="text-2xl font-bold font-mono tabular-nums mt-1 text-[#155EEF]">{val.toFixed(2)}x</p></div>
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">ROAS hòa vốn</p><p className="text-2xl font-bold font-mono tabular-nums mt-1">{breakEven.toFixed(2)}x</p></div>
            </div>
          </div>
        );
      }

      case 'cac-ltv-calculator': {
        const cacVal = cac.newCustomers > 0 ? Math.round(cac.marketingCost / cac.newCustomers) : 0;
        const ltvVal = Math.round(cac.avgOrder * cac.freqPerYear * cac.lifespanYears);
        const ratio = cacVal > 0 ? ltvVal / cacVal : 0;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              <div><label className="text-xs font-semibold">Chi phí Marketing/Sales</label><input type="number" value={cac.marketingCost} onChange={(e) => setCac({ ...cac, marketingCost: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="text-xs font-semibold">Khách hàng mới</label><input type="number" value={cac.newCustomers} onChange={(e) => setCac({ ...cac, newCustomers: Number(e.target.value) || 1 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="text-xs font-semibold">Giá trị đơn TB</label><input type="number" value={cac.avgOrder} onChange={(e) => setCac({ ...cac, avgOrder: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">CAC</p><p className="text-lg font-bold font-mono tabular-nums mt-1">{formatMoney(cacVal)}</p></div>
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">LTV (2 năm)</p><p className="text-lg font-bold font-mono tabular-nums mt-1">{formatMoney(ltvVal)}</p></div>
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">Tỷ lệ LTV / CAC</p><p className="text-lg font-bold font-mono tabular-nums mt-1 text-[#155EEF]">{ratio.toFixed(1)}x</p></div>
            </div>
          </div>
        );
      }

      case 'website-cost-calculator': {
        const base = webCost.type === 'ecommerce' ? 18900000 : webCost.type === 'booking' ? 14900000 : 9900000;
        const total = base + Math.max(0, webCost.pages - 5) * 600000 + (webCost.lang - 1) * 2500000 + (webCost.seo ? 2000000 : 0);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <select value={webCost.type} onChange={(e) => setWebCost({ ...webCost, type: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] rounded-md bg-white">
                <option value="corporate">Website doanh nghiệp</option>
                <option value="booking">Website đặt lịch</option>
                <option value="ecommerce">Website TMĐT</option>
              </select>
              <input type="number" min={1} value={webCost.pages} onChange={(e) => setWebCost({ ...webCost, pages: Number(e.target.value) || 1 })} className="px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" placeholder="Số trang" />
              <input type="number" min={1} max={5} value={webCost.lang} onChange={(e) => setWebCost({ ...webCost, lang: Number(e.target.value) || 1 })} className="px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" placeholder="Số ngôn ngữ" />
            </div>
            <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={webCost.seo} onChange={(e) => setWebCost({ ...webCost, seo: e.target.checked })} className="accent-[#155EEF]" /> Kèm cấu hình SEO Technical & Analytics (+2.000.000 ₫)</label>
            <div className="p-4 bg-[#EFF5FF] border border-blue-200 rounded-md">
              <p className="text-xs text-[#1E3A8A]">Dự toán tham khảo (chưa VAT, Demo Mode)</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-[#081B33] mt-1">{formatMoney(total)}</p>
            </div>
          </div>
        );
      }

      case 'erp-cost-calculator': {
        const monthly = 1500000 + erpCost.users * 90000 + Math.max(0, erpCost.branches - 1) * 450000 + erpCost.modules * 300000;
        const setup = 9900000 + erpCost.modules * 2000000;
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div><label className="text-xs font-semibold">Số người dùng</label><input type="number" min={1} value={erpCost.users} onChange={(e) => setErpCost({ ...erpCost, users: Number(e.target.value) || 1 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="text-xs font-semibold">Số chi nhánh</label><input type="number" min={1} value={erpCost.branches} onChange={(e) => setErpCost({ ...erpCost, branches: Number(e.target.value) || 1 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="text-xs font-semibold">Số phân hệ</label><input type="number" min={1} max={10} value={erpCost.modules} onChange={(e) => setErpCost({ ...erpCost, modules: Number(e.target.value) || 1 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">Phí triển khai (1 lần)</p><p className="text-xl font-bold font-mono tabular-nums mt-1">{formatMoney(setup)}</p></div>
              <div className="p-4 bg-[#EFF5FF] border border-blue-200 rounded-md"><p className="text-xs text-[#1E3A8A]">Thuê bao hàng tháng</p><p className="text-xl font-bold font-mono tabular-nums mt-1 text-[#155EEF]">{formatMoney(monthly)}</p></div>
            </div>
          </div>
        );
      }

      case 'ai-brand-name-generator': {
        const base = brandKeyword.trim() || 'Nexo';
        const ideas = [`${base} Labs`, `${base} One`, `${base} Hub`, `Vina${base}`, `${base} Studio`, `${base} Cloud`, `${base} Craft`, `The ${base} Co.`];
        return (
          <div className="space-y-4">
            <input value={brandKeyword} onChange={(e) => setBrandKeyword(e.target.value)} placeholder="Nhập từ khóa thương hiệu..." className="w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {ideas.map((name) => (
                <button key={name} onClick={() => copy(name)} className="p-3 text-sm font-semibold bg-[#F7F9FC] border border-[#E4E7EC] rounded-md hover:border-[#155EEF] text-left">
                  {name}
                </button>
              ))}
            </div>
          </div>
        );
      }

      case 'basic-seo-checker': {
        const tLen = seoInput.title.length;
        const dLen = seoInput.desc.length;
        return (
          <div className="space-y-4 text-sm">
            <div>
              <label className="text-xs font-semibold">Meta Title ({tLen} ký tự — khuyến nghị 50–60)</label>
              <input value={seoInput.title} onChange={(e) => setSeoInput({ ...seoInput, title: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md" />
            </div>
            <div>
              <label className="text-xs font-semibold">Meta Description ({dLen} ký tự — khuyến nghị 120–160)</label>
              <textarea rows={3} value={seoInput.desc} onChange={(e) => setSeoInput({ ...seoInput, desc: e.target.value })} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md" />
            </div>
            <div className="p-4 bg-white border border-[#E4E7EC] rounded-md">
              <p className="text-[11px] text-[#667085] mb-1">Xem trước kết quả tìm kiếm</p>
              <p className="text-base font-medium text-[#155EEF]">{seoInput.title || 'Tiêu đề trang'}</p>
              <p className="text-xs text-[#344054] mt-0.5">{seoInput.desc || 'Mô tả trang'}</p>
            </div>
          </div>
        );
      }

      case 'email-signature-generator': {
        const html = `<div style="font-family:Arial,sans-serif;font-size:13px;color:#101828;"><strong>${sig.name}</strong> · ${sig.title}<br/><span style="color:#155EEF;font-weight:600;">${sig.company}</span><br/>Email: ${sig.email} · Tel: ${sig.phone}</div>`;
        return (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input value={sig.name} onChange={(e) => setSig({ ...sig, name: e.target.value })} placeholder="Họ tên" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
              <input value={sig.title} onChange={(e) => setSig({ ...sig, title: e.target.value })} placeholder="Chức danh" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
              <input value={sig.company} onChange={(e) => setSig({ ...sig, company: e.target.value })} placeholder="Công ty" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
              <input value={sig.email} onChange={(e) => setSig({ ...sig, email: e.target.value })} placeholder="Email" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
              <input value={sig.phone} onChange={(e) => setSig({ ...sig, phone: e.target.value })} placeholder="Điện thoại" className="px-3 py-2 border border-[#E4E7EC] rounded-md sm:col-span-2" />
            </div>
            <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md text-xs">
              <p className="font-bold text-[#101828]">{sig.name} · {sig.title}</p>
              <p className="text-[#155EEF] font-semibold">{sig.company}</p>
              <p className="text-[#344054]">Email: {sig.email} · Tel: {sig.phone}</p>
            </div>
            <button onClick={() => copy(html)} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
              <Copy className="w-3.5 h-3.5" /> Sao chép mã HTML
            </button>
          </div>
        );
      }

      case 'digital-business-card': {
        const vcf = `BEGIN:VCARD\nVERSION:3.0\nFN:${sig.name}\nORG:${sig.company}\nTITLE:${sig.title}\nTEL:${sig.phone}\nEMAIL:${sig.email}\nEND:VCARD`;
        return (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input value={sig.name} onChange={(e) => setSig({ ...sig, name: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] rounded-md" placeholder="Họ tên" />
              <input value={sig.company} onChange={(e) => setSig({ ...sig, company: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] rounded-md" placeholder="Tổ chức" />
              <input value={sig.email} onChange={(e) => setSig({ ...sig, email: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] rounded-md" placeholder="Email" />
              <input value={sig.phone} onChange={(e) => setSig({ ...sig, phone: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] rounded-md" placeholder="SĐT" />
            </div>
            <button onClick={() => downloadText(`${sig.name.replace(/\s+/g, '_')}.vcf`, vcf, 'text/vcard')} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
              <Download className="w-3.5 h-3.5" /> Tải file vCard (.vcf)
            </button>
          </div>
        );
      }

      case 'qr-code-generator': {
        const payload =
          qrType === 'phone'
            ? `tel:${qrText.trim()}`
            : qrType === 'email'
            ? `mailto:${qrText.trim()}`
            : qrType === 'wifi'
            ? `WIFI:T:WPA;S:${qrWifi.ssid};P:${qrWifi.password};;`
            : qrType === 'vcard'
            ? `BEGIN:VCARD\nVERSION:3.0\nFN:${sig.name}\nORG:${sig.company}\nTEL:${sig.phone}\nEMAIL:${sig.email}\nEND:VCARD`
            : qrType === 'referral'
            ? `${window.location.origin}/services?ref=${encodeURIComponent(qrText.trim() || 'NXO-P001')}`
            : qrText;
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['url', 'URL'],
                  ['text', 'Text'],
                  ['phone', 'Phone'],
                  ['email', 'Email'],
                  ['wifi', 'WiFi'],
                  ['vcard', 'vCard'],
                  ['referral', 'Partner Referral URL'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setQrType(k)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
                    qrType === k ? 'bg-[#081B33] text-white border-[#081B33]' : 'bg-white text-[#344054] border-[#E4E7EC]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            {qrType === 'wifi' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <input value={qrWifi.ssid} onChange={(e) => setQrWifi({ ...qrWifi, ssid: e.target.value })} placeholder="Tên WiFi (SSID)" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
                <input value={qrWifi.password} onChange={(e) => setQrWifi({ ...qrWifi, password: e.target.value })} placeholder="Mật khẩu WiFi" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
              </div>
            ) : qrType === 'vcard' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <input value={sig.name} onChange={(e) => setSig({ ...sig, name: e.target.value })} placeholder="Họ tên" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
                <input value={sig.company} onChange={(e) => setSig({ ...sig, company: e.target.value })} placeholder="Công ty" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
                <input value={sig.phone} onChange={(e) => setSig({ ...sig, phone: e.target.value })} placeholder="Điện thoại" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
                <input value={sig.email} onChange={(e) => setSig({ ...sig, email: e.target.value })} placeholder="Email" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
              </div>
            ) : (
              <input
                value={qrText}
                onChange={(e) => setQrText(e.target.value)}
                placeholder={qrType === 'referral' ? 'Nhập mã đối tác (VD: NXO-P001)' : 'Nhập nội dung cần mã hóa QR...'}
                className="w-full px-3 py-2 text-sm border border-[#E4E7EC] rounded-md"
              />
            )}
            <QrCodeDisplay value={payload} size={200} label={`Mã QR chuẩn ISO (quét được thực tế) · ${payload.slice(0, 60)}${payload.length > 60 ? '...' : ''}`} />
          </div>
        );
      }

      case 'url-shortener':
        return (
          <div className="space-y-4 text-sm">
            <div className="flex gap-2">
              <input value={shortUrlInput} onChange={(e) => setShortUrlInput(e.target.value)} className="flex-1 px-3 py-2 border border-[#E4E7EC] rounded-md" />
              <button
                onClick={() => setShortCodes((prev) => [{ code: `nxo.demo/${Math.random().toString(36).slice(2, 7)}`, url: shortUrlInput }, ...prev])}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md whitespace-nowrap"
              >
                Rút gọn
              </button>
            </div>
            <div className="divide-y divide-[#E4E7EC] border border-[#E4E7EC] rounded-md">
              {shortCodes.length === 0 ? (
                <p className="p-4 text-xs text-[#667085]">Chưa có liên kết nào được tạo trong phiên.</p>
              ) : (
                shortCodes.map((s) => (
                  <div key={s.code} className="p-3 flex justify-between items-center text-xs">
                    <div><p className="font-mono font-semibold text-[#155EEF]">{s.code}</p><p className="text-[#667085] truncate max-w-md">{s.url}</p></div>
                    <button onClick={() => copy(s.code)} className="text-[#081B33] font-medium">Copy</button>
                  </div>
                ))
              )}
            </div>
          </div>
        );

      case 'image-converter-compressor':
        return (
          <div className="space-y-4">
            <input type="file" accept="image/*" onChange={handleCompressImage} className="block w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#155EEF] file:text-white hover:file:bg-[#2970FF]" />
            {compressedInfo && <p className="text-sm font-medium text-[#16A34A]">{compressedInfo}</p>}
          </div>
        );

      case 'brand-color-palette-generator': {
        const swatches = [
          { role: '60% Canvas', hex: '#F7F9FC' },
          { role: '30% Surface / Navy', hex: '#081B33' },
          { role: '10% Primary Accent', hex: baseHex },
          { role: 'Hairline Border', hex: '#E4E7EC' },
        ];
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold">Chọn màu chủ đạo:</label>
              <input type="color" value={baseHex} onChange={(e) => setBaseHex(e.target.value)} className="h-9 w-12 rounded cursor-pointer" />
              <span className="font-mono text-xs">{baseHex}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {swatches.map((s) => (
                <button key={s.role} onClick={() => copy(s.hex)} className="border border-[#E4E7EC] rounded-md overflow-hidden text-left">
                  <div className="h-16" style={{ backgroundColor: s.hex }} />
                  <div className="p-2.5 text-xs"><p className="font-semibold">{s.role}</p><p className="font-mono text-[#667085]">{s.hex}</p></div>
                </button>
              ))}
            </div>
          </div>
        );
      }

      case 'marketing-content-calendar': {
        const rows = Array.from({ length: 12 }).map((_, i) => `${calMonth}-${String((i + 1) * 2).padStart(2, '0')},Facebook/TikTok,Bài viết #${i + 1},Chờ lên ý tưởng`);
        const csv = `Ngay,Kenh,TieuDe,TrangThai\n${rows.join('\n')}`;
        return (
          <div className="space-y-4 text-sm">
            <input type="month" value={calMonth} onChange={(e) => setCalMonth(e.target.value)} className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
            <pre className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md text-xs overflow-x-auto">{csv}</pre>
            <button onClick={() => downloadText(`nexo-content-calendar-${calMonth}.csv`, csv, 'text/csv;charset=utf-8')} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
              <Download className="w-3.5 h-3.5" /> Tải CSV lịch nội dung
            </button>
          </div>
        );
      }

      case 'digital-transformation-assessment': {
        const questions = [
          'Có tên miền, website chuẩn SEO và email theo tên miền riêng',
          'Lưu trữ tập trung danh sách tài sản số và lịch gia hạn',
          'Quản lý lead và báo giá bằng CRM thay vì file rời rạc',
          'Có quy trình duyệt nội dung Marketing minh bạch',
          'Áp dụng tự động hóa workflow (n8n / chatbot)',
          'Có báo cáo doanh thu, chi phí và lợi nhuận định kỳ tự động',
        ];
        const doneCount = dxAnswers.filter(Boolean).length;
        return (
          <div className="space-y-3">
            {questions.map((q, i) => (
              <label key={q} className="flex items-center gap-2.5 p-3 border border-[#E4E7EC] rounded-md cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={dxAnswers[i]}
                  onChange={() => setDxAnswers((prev) => prev.map((v, idx) => (idx === i ? !v : v)))}
                  className="accent-[#155EEF]"
                />
                <span>{q}</span>
              </label>
            ))}
            <div className="p-4 bg-[#EFF5FF] border border-blue-200 rounded-md text-sm">
              Bạn đã hoàn thiện <strong>{doneCount}/6</strong> tiêu chí nền tảng.
              {doneCount < 3 ? ' Nên ưu tiên Gói START / BUSINESS trước.' : doneCount < 5 ? ' Sẵn sàng nâng cấp CRM & Tự động hóa n8n.' : ' Đã sẵn sàng tích hợp ERP & AI Agent.'}
            </div>
          </div>
        );
      }

      case 'partner-commission-calculator': {
        const closedDeals = Math.round((commCalc.leads * commCalc.convPct) / 100);
        const firstComm = Math.round((closedDeals * commCalc.avgValue * commCalc.ratePct) / 100);
        const renewalComm = Math.round((closedDeals * (commCalc.renewalPct / 100) * commCalc.avgValue * (commCalc.ratePct * 0.5)) / 100);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-sm">
              <div><label className="text-xs font-semibold">Giá trị đơn TB</label><input type="number" value={commCalc.avgValue} onChange={(e) => setCommCalc({ ...commCalc, avgValue: Number(e.target.value) || 0 })} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="text-xs font-semibold">Số KH/tháng</label><input type="number" value={commCalc.leads} onChange={(e) => setCommCalc({ ...commCalc, leads: Number(e.target.value) || 0 })} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="text-xs font-semibold">Chuyển đổi (%)</label><input type="number" value={commCalc.convPct} onChange={(e) => setCommCalc({ ...commCalc, convPct: Number(e.target.value) || 0 })} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="text-xs font-semibold">Hoa hồng (%)</label><input type="number" value={commCalc.ratePct} onChange={(e) => setCommCalc({ ...commCalc, ratePct: Number(e.target.value) || 0 })} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="text-xs font-semibold">Gia hạn (%)</label><input type="number" value={commCalc.renewalPct} onChange={(e) => setCommCalc({ ...commCalc, renewalPct: Number(e.target.value) || 0 })} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">Đơn chốt ước tính</p><p className="text-xl font-bold font-mono tabular-nums mt-1">{closedDeals}</p></div>
              <div className="p-4 bg-[#EFF5FF] border border-blue-200 rounded-md"><p className="text-xs text-[#1E3A8A]">Hoa hồng mới (giả định)</p><p className="text-xl font-bold font-mono tabular-nums mt-1 text-[#155EEF]">{formatMoney(firstComm)}</p></div>
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">Hoa hồng gia hạn năm sau</p><p className="text-xl font-bold font-mono tabular-nums mt-1 text-[#00B8A9]">{formatMoney(renewalComm)}</p></div>
            </div>
            <p className="text-[11px] text-[#667085]">Giả định minh họa — không cam kết thu nhập. Thuế VAT và ngân sách quảng cáo thực chi không tính vào cơ sở hoa hồng.</p>
          </div>
        );
      }

      case 'project-profit-calculator': {
        const directTotal = profitCalc.infra + profitCalc.design + profitCalc.dev + profitCalc.content + profitCalc.commission + profitCalc.other;
        const net = profitCalc.contract - directTotal;
        const margin = profitCalc.contract > 0 ? ((net / profitCalc.contract) * 100).toFixed(2) : '0.00';
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div><label className="font-semibold">Giá trị HĐ (chưa VAT)</label><input type="number" value={profitCalc.contract} onChange={(e) => setProfitCalc({ ...profitCalc, contract: Number(e.target.value) || 0 })} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="font-semibold">Hosting &amp; Domain</label><input type="number" value={profitCalc.infra} onChange={(e) => setProfitCalc({ ...profitCalc, infra: Number(e.target.value) || 0 })} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="font-semibold">UI/UX Design</label><input type="number" value={profitCalc.design} onChange={(e) => setProfitCalc({ ...profitCalc, design: Number(e.target.value) || 0 })} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="font-semibold">Lập trình</label><input type="number" value={profitCalc.dev} onChange={(e) => setProfitCalc({ ...profitCalc, dev: Number(e.target.value) || 0 })} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="font-semibold">Content</label><input type="number" value={profitCalc.content} onChange={(e) => setProfitCalc({ ...profitCalc, content: Number(e.target.value) || 0 })} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="font-semibold">Hoa hồng bán hàng</label><input type="number" value={profitCalc.commission} onChange={(e) => setProfitCalc({ ...profitCalc, commission: Number(e.target.value) || 0 })} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div><label className="font-semibold">Chi phí trực tiếp khác</label><input type="number" value={profitCalc.other} onChange={(e) => setProfitCalc({ ...profitCalc, other: Number(e.target.value) || 0 })} className="mt-1 w-full px-2.5 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">Tổng chi phí trực tiếp</p><p className="text-xl font-bold font-mono tabular-nums mt-1">{formatMoney(directTotal)}</p></div>
              <div className="p-4 bg-[#EFF5FF] border border-blue-200 rounded-md"><p className="text-xs text-[#1E3A8A]">Phần còn lại sau chi phí &amp; HH</p><p className={`text-xl font-bold font-mono tabular-nums mt-1 ${net < 0 ? 'text-[#DC2626]' : 'text-[#155EEF]'}`}>{formatMoney(net)}</p></div>
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">Tỷ lệ đóng góp</p><p className="text-xl font-bold font-mono tabular-nums mt-1">{margin}%</p></div>
            </div>
          </div>
        );
      }

      case 'service-renewal-calculator':
      case 'website-maintenance-cost':
      case 'saas-subscription-cost':
      case 'cloud-cost-comparison':
      case 'digital-asset-cost-audit':
      case 'marketing-service-pricing':
      case 'agency-capacity-calculator':
      case 'freelancer-rate-calculator': {
        const discountPct = renCalc.months >= 60 ? 22 : renCalc.months >= 36 ? 18 : renCalc.months >= 24 ? 14 : renCalc.months >= 12 ? 10 : renCalc.months >= 6 ? 5 : renCalc.months >= 3 ? 3 : 0;
        const gross = renCalc.monthly * renCalc.months;
        const net = Math.round(gross * (1 - discountPct / 100));
        const dailyRate = Math.round(freeCalc.targetMonthly / Math.max(1, freeCalc.billableDays));
        const hourlyRate = Math.round(dailyRate / Math.max(1, freeCalc.hoursPerDay));
        if (tool.slug === 'freelancer-rate-calculator' || tool.slug === 'agency-capacity-calculator') {
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div><label className="text-xs font-semibold">Thu nhập mục tiêu / tháng</label><input type="number" value={freeCalc.targetMonthly} onChange={(e) => setFreeCalc({ ...freeCalc, targetMonthly: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
                <div><label className="text-xs font-semibold">Ngày tính công / tháng</label><input type="number" min={1} value={freeCalc.billableDays} onChange={(e) => setFreeCalc({ ...freeCalc, billableDays: Number(e.target.value) || 1 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
                <div><label className="text-xs font-semibold">Giờ làm việc / ngày</label><input type="number" min={1} value={freeCalc.hoursPerDay} onChange={(e) => setFreeCalc({ ...freeCalc, hoursPerDay: Number(e.target.value) || 1 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 bg-[#EFF5FF] border border-blue-200 rounded-md"><p className="text-xs text-[#1E3A8A]">Đơn giá ngày tối thiểu</p><p className="text-xl font-bold font-mono tabular-nums mt-1 text-[#155EEF]">{formatMoney(dailyRate)}</p></div>
                <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">Đơn giá giờ tối thiểu</p><p className="text-xl font-bold font-mono tabular-nums mt-1">{formatMoney(hourlyRate)}</p></div>
              </div>
            </div>
          );
        }
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div><label className="text-xs font-semibold">Chi phí cơ bản / tháng (VND)</label><input type="number" value={renCalc.monthly} onChange={(e) => setRenCalc({ ...renCalc, monthly: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
              <div>
                <label className="text-xs font-semibold">Chu kỳ (tháng)</label>
                <select value={renCalc.months} onChange={(e) => setRenCalc({ ...renCalc, months: Number(e.target.value) })} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md bg-white">
                  {[1, 3, 6, 12, 24, 36, 60].map((m) => (
                    <option key={m} value={m}>{m} tháng</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">Giá gốc</p><p className="text-lg font-bold font-mono tabular-nums mt-1">{formatMoney(gross)}</p></div>
              <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">Ưu đãi chu kỳ</p><p className="text-lg font-bold font-mono tabular-nums mt-1 text-[#00B8A9]">-{discountPct}%</p></div>
              <div className="p-4 bg-[#EFF5FF] border border-blue-200 rounded-md"><p className="text-xs text-[#1E3A8A]">Tổng sau ưu đãi</p><p className="text-lg font-bold font-mono tabular-nums mt-1 text-[#155EEF]">{formatMoney(net)}</p></div>
            </div>
          </div>
        );
      }

      default:
        return (
          <div className="p-5 bg-[#FFFBEB] border border-amber-200 rounded-md flex items-start gap-3 text-sm text-[#92400E]">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Cần kết nối API phía Server</p>
              <p className="text-xs mt-1">{tool.note}</p>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <Link to="/tools" className="text-xs text-[#155EEF] hover:underline">← Tất cả 20 công cụ miễn phí</Link>
      <div>
        <p className="text-xs font-mono text-[#667085]">{tool.code} · {tool.category}</p>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#081B33] mt-1">{tool.name}</h1>
        <p className="text-sm text-[#667085] mt-1.5">{tool.description}</p>
      </div>
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">{renderToolBody()}</div>
      <div className="text-xs text-[#667085] flex flex-wrap items-center justify-between gap-3 pt-2">
        <span>Ghi chú: {tool.note}</span>
        <Link to="/services" className="text-[#155EEF] font-semibold inline-flex items-center gap-1">
          Xem dịch vụ liên quan <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <SmartInterlinkSection
        contextText={`${tool.name} ${tool.category} ${tool.description}`}
        showTools={false}
      />
    </div>
  );
};
