import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Cloud, HardDrive, Mail, Server, ShieldCheck, ShoppingCart } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { formatMoney, genId } from '../../utils/format';
import { SmartInterlinkSection } from '../../components/common/SmartInterlinkSection';

export const HostingStorePage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const [tier, setTier] = useState('all');
  const [annual, setAnnual] = useState(true);

  const plans = useMemo(
    () =>
      db.v12.hostingPlans.filter(
        (p) => p.status !== 'archived' && (tier === 'all' || p.tier === tier)
      ),
    [db.v12.hostingPlans, tier]
  );

  const handleOrder = (plan: (typeof plans)[number]) => {
    const product = db.products.find((p) => p.serviceType === 'HOSTING');
    const unitPrice = annual ? plan.annualMonthlyPrice * 12 : plan.monthlyPrice;
    addToCart({
      id: genId('CI'),
      productId: product?.id || '',
      productCode: plan.code,
      productName: `Hosting ${plan.name}`,
      serviceType: 'HOSTING',
      planId: plan.id,
      planName: annual ? 'Chu kỳ 12 tháng' : 'Chu kỳ 1 tháng',
      billingCycle: annual ? 'annually' : 'monthly',
      quantity: 1,
      selectedConfig: {
        tier: plan.tier,
        diskGb: plan.diskGb,
        ramGb: plan.ramGb,
        cpu: plan.cpu,
        dataCenter: plan.dataCenter,
      },
      selectedAddonIds: [],
      selectedAddons: [],
      unitPrice,
      setupFee: plan.setupFee,
      recurringUnitPrice: plan.renewalMonthlyPrice * (annual ? 12 : 1),
      renewalPrice: plan.renewalMonthlyPrice * (annual ? 12 : 1),
      requiresQuote: !product,
      configHash: `HOST:${plan.id}:${annual ? 'ANN' : 'MON'}`,
    });
    navigate('/cart');
  };

  return (
    <div className="bg-[#F7F9FC] min-h-screen">
      <section className="bg-[#081B33] text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-mono text-[#00B8A9] uppercase">Hosting NVMe · {db.v12.hostingPlans.length} gói</p>
            <h1 className="text-3xl font-bold">Web Hosting tốc độ cao cho cá nhân &amp; doanh nghiệp</h1>
            <p className="text-sm text-slate-300">
              Cấu hình minh bạch: dung lượng NVMe, CPU, RAM, số website, SSL và chính sách backup. Không hiển thị điều khiển hạ tầng thật khi chưa kết nối API.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => setAnnual(true)}
              className={`px-3.5 py-2 font-semibold rounded-md ${annual ? 'bg-[#155EEF] text-white' : 'bg-white/10 text-slate-200'}`}
            >
              Thanh toán năm (tiết kiệm)
            </button>
            <button
              onClick={() => setAnnual(false)}
              className={`px-3.5 py-2 font-semibold rounded-md ${!annual ? 'bg-[#155EEF] text-white' : 'bg-white/10 text-slate-200'}`}
            >
              Theo tháng
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-md text-xs text-[#92400E]">
          <strong>Lưu ý Pre-Commercial:</strong> Bảng gói Hosting mang tính tham khảo và tiếp nhận yêu cầu cấu hình. Hệ thống chưa tự động cấp phát máy chủ/hosting/SSL thật trước khi kết nối API nhà cung cấp và xác nhận thanh toán.
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              ['all', 'Tất cả'],
              ['personal', 'Cá nhân'],
              ['business', 'Doanh nghiệp'],
              ['wordpress', 'WordPress'],
              ['ecommerce', 'E-commerce'],
              ['cloud', 'Cloud Hosting'],
              ['reseller', 'Reseller'],
            ].map(([k, lbl]) => (
              <button
                key={k}
                onClick={() => setTier(k)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border ${
                  tier === k ? 'bg-[#081B33] text-white border-[#081B33]' : 'bg-white text-[#344054] border-[#E4E7EC]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
          <Link to="/hosting/compare" className="text-xs font-semibold text-[#155EEF] hover:underline">
            So sánh thông số kỹ thuật →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {plans.map((p) => (
            <div key={p.id} className={`bg-white border rounded-lg p-6 flex flex-col justify-between gap-5 ${p.recommended ? 'border-[#155EEF]' : 'border-[#E4E7EC]'}`}>
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-mono text-[#667085] uppercase">{p.tier} · {p.dataCenter}</p>
                    <h2 className="text-lg font-bold text-[#081B33]">{p.name}</h2>
                  </div>
                  {p.recommended && <span className="text-[11px] font-semibold text-[#155EEF]">Đề xuất</span>}
                </div>
                <div>
                  <p className="text-2xl font-bold font-mono tabular-nums text-[#081B33]">
                    {formatMoney(annual ? p.annualMonthlyPrice : p.monthlyPrice, currency, currencies)}
                    <span className="text-xs font-normal text-[#667085]"> / tháng</span>
                  </p>
                  <p className="text-[11px] text-[#667085] font-mono tabular-nums">
                    Gia hạn: {formatMoney(p.renewalMonthlyPrice, currency, currencies)}/tháng · Setup: {formatMoney(p.setupFee, currency, currencies)}
                  </p>
                </div>
                <ul className="space-y-1.5 text-xs text-[#344054] border-t border-[#E4E7EC] pt-3">
                  <li className="flex items-center gap-2"><HardDrive className="w-3.5 h-3.5 text-[#00B8A9]" /> {p.diskGb} GB NVMe · {p.bandwidth}</li>
                  <li className="flex items-center gap-2"><Server className="w-3.5 h-3.5 text-[#155EEF]" /> {p.cpu} · {p.ramGb} GB RAM</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" /> {p.websiteLimit} website · SSL: {p.sslIncluded ? 'Miễn phí' : 'Tùy chọn'}</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-[#155EEF]" /> {p.backupPolicy}</li>
                  <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-[#155EEF]" /> Email: {p.emailAccounts} · DB: {p.databases}</li>
                </ul>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleOrder(p)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
                >
                  <ShoppingCart className="w-3.5 h-3.5" /> Đăng ký ngay
                </button>
                <Link
                  to={`/hosting/${p.code.toLowerCase()}`}
                  className="px-3.5 py-2.5 text-xs font-semibold border border-[#D0D5DD] rounded-md hover:bg-[#F7F9FC]"
                >
                  Chi tiết
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const HostingDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const plan = db.v12.hostingPlans.find(
    (p) => p.code.toLowerCase() === slug.toLowerCase() || p.id.toLowerCase() === slug.toLowerCase()
  );
  if (!plan) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-3">
        <h1 className="text-xl font-bold">Không tìm thấy gói Hosting</h1>
        <Link to="/hosting" className="text-sm font-semibold text-[#155EEF] hover:underline">← Xem tất cả gói Hosting</Link>
      </div>
    );
  }

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <Link to="/hosting" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475467]">
          <ArrowLeft className="w-3.5 h-3.5" /> Danh sách Hosting
        </Link>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#155EEF]">{plan.code} · {plan.tier} · {plan.dataCenter}</p>
              <h1 className="text-2xl font-bold text-[#081B33] mt-1">{plan.name}</h1>
              <p className="text-sm text-[#475467] mt-1">{plan.note}</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold font-mono tabular-nums text-[#155EEF]">{formatMoney(plan.annualMonthlyPrice, currency, currencies)}/tháng</p>
              <p className="text-xs text-[#667085]">Khi trả theo năm (gia hạn {formatMoney(plan.renewalMonthlyPrice, currency, currencies)}/tháng)</p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {[
              ['Dung lượng', `${plan.diskGb} GB NVMe`],
              ['CPU / RAM', `${plan.cpu} · ${plan.ramGb} GB`],
              ['Website', plan.websiteLimit],
              ['Hỗ trợ', plan.supportLevel],
              ['Backup', plan.backupPolicy],
              ['Email', plan.emailAccounts],
              ['Database', plan.databases],
              ['Migration', plan.migrationIncluded ? 'Hỗ trợ miễn phí' : 'Tùy chọn'],
            ].map(([k, v]) => (
              <div key={k} className="border border-[#E4E7EC] rounded p-3">
                <p className="text-[#667085]">{k}</p>
                <p className="font-semibold text-[#081B33] mt-1">{v}</p>
              </div>
            ))}
          </div>
          <button
            onClick={() => {
              const product = db.products.find((p) => p.serviceType === 'HOSTING');
              addToCart({
                id: genId('CI'),
                productId: product?.id || '',
                productCode: plan.code,
                productName: `Hosting ${plan.name}`,
                serviceType: 'HOSTING',
                planId: plan.id,
                planName: 'Chu kỳ 12 tháng',
                billingCycle: 'annually',
                quantity: 1,
                selectedConfig: { tier: plan.tier, diskGb: plan.diskGb, ramGb: plan.ramGb },
                selectedAddonIds: [],
                selectedAddons: [],
                unitPrice: plan.annualMonthlyPrice * 12,
                setupFee: plan.setupFee,
                recurringUnitPrice: plan.renewalMonthlyPrice * 12,
                renewalPrice: plan.renewalMonthlyPrice * 12,
                requiresQuote: !product,
                configHash: `HOST:${plan.id}:ANN`,
              });
              navigate('/cart');
            }}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#155EEF] rounded-md"
          >
            Đăng ký gói {plan.name} (Demo)
          </button>
        </div>
        <SmartInterlinkSection
          contextText={`hosting cloud vps ${plan.name} ${plan.tier} domain email ssl website`}
        />
      </div>
    </div>
  );
};

export const HostingComparePage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#081B33]">Bảng so sánh toàn bộ gói Hosting</h1>
            <p className="text-xs text-[#667085] mt-1">So sánh trực quan cấu hình phần cứng, SSL, backup và giá gia hạn.</p>
          </div>
          <Link to="/hosting" className="text-xs font-semibold text-[#155EEF] hover:underline">← Quay lại Hosting</Link>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[920px]">
            <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
              <tr>
                <th className="p-3 font-semibold">Gói</th>
                <th className="p-3 font-semibold">Nhóm</th>
                <th className="p-3 font-semibold">NVMe</th>
                <th className="p-3 font-semibold">CPU · RAM</th>
                <th className="p-3 font-semibold">Website</th>
                <th className="p-3 font-semibold">Backup</th>
                <th className="p-3 font-semibold text-right">Giá năm / tháng</th>
                <th className="p-3 font-semibold text-right">Gia hạn / tháng</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {db.v12.hostingPlans.map((p) => (
                <tr key={p.id}>
                  <td className="p-3 font-bold text-[#081B33]">{p.name}</td>
                  <td className="p-3 uppercase font-mono text-[#667085]">{p.tier}</td>
                  <td className="p-3 font-mono">{p.diskGb} GB</td>
                  <td className="p-3 font-mono">{p.cpu} · {p.ramGb} GB</td>
                  <td className="p-3">{p.websiteLimit}</td>
                  <td className="p-3">{p.backupPolicy}</td>
                  <td className="p-3 text-right font-mono tabular-nums font-bold text-[#155EEF]">{formatMoney(p.annualMonthlyPrice, currency, currencies)}</td>
                  <td className="p-3 text-right font-mono tabular-nums">{formatMoney(p.renewalMonthlyPrice, currency, currencies)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const CloudStorePage: React.FC<{ filterTier?: 'vps' | 'server' | 'storage' | 'backup' }> = ({ filterTier }) => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const presets = useMemo(
    () =>
      db.v12.cloudPresets.filter((c) => {
        if (c.status === 'archived') return false;
        if (!filterTier) return true;
        if (filterTier === 'server') return c.tier === 'server' || c.tier === 'dedicated';
        return c.tier === filterTier;
      }),
    [db.v12.cloudPresets, filterTier]
  );

  const tabs = [
    { to: '/cloud', label: 'Tất cả Cloud', active: !filterTier },
    { to: '/cloud/vps', label: 'Cloud VPS', active: filterTier === 'vps' },
    { to: '/cloud/server', label: 'Cloud / Dedicated Server', active: filterTier === 'server' },
    { to: '/cloud/storage', label: 'Cloud Storage', active: filterTier === 'storage' },
    { to: '/cloud/backup', label: 'Backup', active: filterTier === 'backup' },
    { to: '/cloud/configurator', label: 'Tự cấu hình Cloud', active: false },
  ];

  return (
    <div className="bg-[#F7F9FC] min-h-screen">
      <div className="bg-white border-b border-[#E4E7EC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto">
          {tabs.map((t) => (
            <Link
              key={t.to}
              to={t.to}
              className={`px-3.5 py-3 text-xs font-semibold whitespace-nowrap border-b-2 ${
                t.active ? 'border-[#155EEF] text-[#155EEF]' : 'border-transparent text-[#475467] hover:text-[#081B33]'
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-md text-xs text-[#92400E]">
          <strong>Lưu ý Pre-Commercial:</strong> Cấu hình Cloud/VPS chỉ phục vụ lập dự toán và gửi yêu cầu tư vấn. NEXO ONE chưa tự động khởi tạo máy chủ ảo hoặc IP thật.
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#081B33] flex items-center gap-2">
              <Cloud className="w-6 h-6 text-[#155EEF]" /> Hạ tầng Cloud &amp; Máy chủ
            </h1>
            <p className="text-xs text-[#667085] mt-1">Bảng cấu hình tham khảo từ Cloud Config Presets ({presets.length} gói).</p>
          </div>
          <Link to="/cloud/configurator" className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
            Mở trình cấu hình Cloud
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {presets.map((c) => (
            <div key={c.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="text-[11px] font-mono text-[#667085] uppercase">{c.tier} · {c.region} · {c.dataCenter}</p>
                <h2 className="text-base font-bold text-[#081B33]">{c.name}</h2>
                <p className="text-2xl font-bold font-mono tabular-nums text-[#155EEF]">
                  {formatMoney(c.monthlyPrice, currency, currencies)}
                  <span className="text-xs font-normal text-[#667085]"> / tháng</span>
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs text-[#344054] pt-2 border-t border-[#E4E7EC]">
                  <span>vCPU: <strong>{c.vCpu} Core</strong></span>
                  <span>RAM: <strong>{c.ramGb} GB</strong></span>
                  <span>Ổ cứng: <strong>{c.storageGb} GB {c.storageType}</strong></span>
                  <span>Băng thông: <strong>{c.bandwidthTb} TB</strong></span>
                  <span>IPv4: <strong>{c.publicIpv4}</strong></span>
                  <span>Backup: <strong>{c.backupIncluded ? 'Có' : 'Tùy chọn'}</strong></span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const product = db.products.find((p) => p.serviceType === 'CLOUD_SERVER');
                    addToCart({
                      id: genId('CI'),
                      productId: product?.id || '',
                      productCode: c.code,
                      productName: `Cloud ${c.name}`,
                      serviceType: 'CLOUD_SERVER',
                      planId: c.id,
                      planName: `${c.vCpu} vCPU / ${c.ramGb}GB RAM`,
                      billingCycle: 'monthly',
                      quantity: 1,
                      selectedConfig: { vCpu: c.vCpu, ramGb: c.ramGb, storageGb: c.storageGb, region: c.region },
                      selectedAddonIds: [],
                      selectedAddons: [],
                      unitPrice: c.monthlyPrice,
                      setupFee: c.setupFee,
                      recurringUnitPrice: c.renewalPrice,
                      renewalPrice: c.renewalPrice,
                      requiresQuote: !product,
                      configHash: `CLD:${c.id}`,
                    });
                    navigate('/cart');
                  }}
                  className="flex-1 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md"
                >
                  Đặt cấu hình
                </button>
                <Link to={`/cloud/plans/${c.code.toLowerCase()}`} className="px-3 py-2 text-xs font-semibold border border-[#D0D5DD] rounded-md">
                  Chi tiết
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const CloudConfiguratorPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const [vCpu, setVCpu] = useState(4);
  const [ramGb, setRamGb] = useState(8);
  const [storageGb, setStorageGb] = useState(120);
  const [region, setRegion] = useState('Hồ Chí Minh');
  const [os, setOs] = useState('Ubuntu 24.04 LTS');
  const [backup, setBackup] = useState(true);
  const [managed, setManaged] = useState(false);

  const monthly =
    vCpu * 95000 + ramGb * 55000 + storageGb * 2500 + (backup ? 180000 : 0) + (managed ? 1200000 : 0);

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <Link to="/cloud" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475467]">
          <ArrowLeft className="w-3.5 h-3.5" /> Cloud Store
        </Link>
        <h1 className="text-2xl font-bold text-[#081B33]">Trình cấu hình Cloud Server tùy chỉnh</h1>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-5 text-sm">
            <div>
              <label className="flex justify-between font-semibold text-xs mb-1.5"><span>vCPU Core</span><span className="font-mono text-[#155EEF]">{vCpu} vCPU</span></label>
              <input type="range" min={1} max={32} value={vCpu} onChange={(e) => setVCpu(Number(e.target.value))} className="w-full accent-[#155EEF]" />
            </div>
            <div>
              <label className="flex justify-between font-semibold text-xs mb-1.5"><span>RAM</span><span className="font-mono text-[#155EEF]">{ramGb} GB</span></label>
              <input type="range" min={2} max={128} step={2} value={ramGb} onChange={(e) => setRamGb(Number(e.target.value))} className="w-full accent-[#155EEF]" />
            </div>
            <div>
              <label className="flex justify-between font-semibold text-xs mb-1.5"><span>Ổ cứng NVMe SSD</span><span className="font-mono text-[#155EEF]">{storageGb} GB</span></label>
              <input type="range" min={40} max={2000} step={20} value={storageGb} onChange={(e) => setStorageGb(Number(e.target.value))} className="w-full accent-[#155EEF]" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Khu vực Data Center</label>
                <select value={region} onChange={(e) => setRegion(e.target.value)} className="w-full px-3 py-2 border border-[#D0D5DD] rounded-md bg-white">
                  <option>Hồ Chí Minh</option>
                  <option>Hà Nội</option>
                  <option>Singapore</option>
                  <option>Tokyo</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Hệ điều hành</label>
                <select value={os} onChange={(e) => setOs(e.target.value)} className="w-full px-3 py-2 border border-[#D0D5DD] rounded-md bg-white">
                  <option>Ubuntu 24.04 LTS</option>
                  <option>Debian 12</option>
                  <option>AlmaLinux 9</option>
                  <option>Windows Server 2022</option>
                </select>
              </div>
            </div>
            <div className="space-y-2 text-xs pt-2 border-t border-[#E4E7EC]">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={backup} onChange={(e) => setBackup(e.target.checked)} className="accent-[#155EEF]" />
                Backup tự động hàng ngày (+180.000 ₫/tháng)
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={managed} onChange={(e) => setManaged(e.target.checked)} className="accent-[#155EEF]" />
                Quản trị vận hành bởi kỹ sư NEXO ONE (+1.200.000 ₫/tháng)
              </label>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#081B33] text-white rounded-lg p-6 space-y-4 h-fit">
            <h2 className="text-sm font-bold text-[#00B8A9] uppercase">Tóm tắt cấu hình</h2>
            <dl className="space-y-2 text-xs">
              <div className="flex justify-between"><dt className="text-slate-300">CPU / RAM</dt><dd className="font-mono font-semibold">{vCpu} vCPU · {ramGb} GB</dd></div>
              <div className="flex justify-between"><dt className="text-slate-300">Ổ cứng NVMe</dt><dd className="font-mono font-semibold">{storageGb} GB</dd></div>
              <div className="flex justify-between"><dt className="text-slate-300">Vị trí / OS</dt><dd className="font-semibold">{region} · {os}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-300">Backup / Managed</dt><dd>{backup ? 'Có' : 'Không'} · {managed ? 'Có' : 'Tự quản trị'}</dd></div>
            </dl>
            <div className="pt-4 border-t border-white/15">
              <p className="text-xs text-slate-300">Ước tính hàng tháng (chưa VAT)</p>
              <p className="text-3xl font-bold font-mono tabular-nums mt-1">{formatMoney(monthly, currency, currencies)}</p>
            </div>
            <button
              onClick={() => {
                const product = db.products.find((p) => p.serviceType === 'CLOUD_SERVER');
                addToCart({
                  id: genId('CI'),
                  productId: product?.id || '',
                  productCode: 'CLD-CUSTOM',
                  productName: `Cloud Custom ${vCpu}C/${ramGb}GB/${storageGb}GB`,
                  serviceType: 'CLOUD_SERVER',
                  planName: `${region} · ${os}`,
                  billingCycle: 'monthly',
                  quantity: 1,
                  selectedConfig: { vCpu, ramGb, storageGb, region, os, backup, managed },
                  selectedAddonIds: [],
                  selectedAddons: [],
                  unitPrice: monthly,
                  setupFee: 0,
                  recurringUnitPrice: monthly,
                  renewalPrice: monthly,
                  requiresQuote: !product,
                  configHash: `CLD-CUST:${vCpu}:${ramGb}:${storageGb}:${region}:${os}:${backup}:${managed}`,
                });
                navigate('/cart');
              }}
              className="w-full py-2.5 text-sm font-semibold bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
            >
              Thêm vào giỏ hàng (Demo)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CloudPlanDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  const db = useNexoStore((s) => s.db);
  const plan = db.v12.cloudPresets.find((c) => c.code.toLowerCase() === slug.toLowerCase() || c.id.toLowerCase() === slug.toLowerCase());
  if (!plan) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="font-bold">Không tìm thấy cấu hình Cloud.</p>
        <Link to="/cloud" className="text-xs text-[#155EEF] hover:underline">← Quay lại Cloud</Link>
      </div>
    );
  }
  return <CloudStorePage filterTier={plan.tier === 'dedicated' ? 'server' : plan.tier} />;
};

export const EmailStorePage: React.FC<{ providerFilter?: string; mode?: 'migration' | 'comparison' }> = ({
  providerFilter,
  mode,
}) => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();
  const [seats, setSeats] = useState(10);

  const plans = useMemo(
    () =>
      db.v12.emailPlans.filter((e) => {
        if (e.status === 'archived') return false;
        if (!providerFilter) return true;
        return e.provider.toLowerCase().includes(providerFilter.toLowerCase());
      }),
    [db.v12.emailPlans, providerFilter]
  );

  return (
    <div className="bg-[#F7F9FC] min-h-screen">
      <div className="bg-white border-b border-[#E4E7EC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto">
          {[
            ['/email', 'Tất cả Email'],
            ['/email/business', 'Business Email'],
            ['/email/google-workspace', 'Google Workspace'],
            ['/email/microsoft-365', 'Microsoft 365'],
            ['/email/migration', 'Chuyển đổi Email'],
            ['/email/comparison', 'So sánh gói'],
          ].map(([to, lbl]) => (
            <Link key={to} to={to} className="px-3.5 py-3 text-xs font-semibold text-[#475467] hover:text-[#155EEF] whitespace-nowrap">
              {lbl}
            </Link>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-md text-xs text-[#92400E]">
          <strong>Lưu ý Pre-Commercial:</strong> Gói Email doanh nghiệp / Workspace chưa tự động kích hoạt license hoặc DNS MX thật cho đến khi hợp đồng đại lý và thanh toán được xác nhận.
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#081B33] flex items-center gap-2">
              <Mail className="w-6 h-6 text-[#155EEF]" /> Email Doanh nghiệp &amp; Bộ công cụ cộng tác
            </h1>
            <p className="text-xs text-[#667085] mt-1">Tính giá minh bạch theo số lượng user/tháng và phí chuyển đổi dữ liệu riêng biệt.</p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <label className="font-semibold">Số tài khoản (Seats):</label>
            <input
              type="number"
              min={1}
              max={500}
              value={seats}
              onChange={(e) => setSeats(Math.max(1, Number(e.target.value) || 1))}
              className="w-20 px-2.5 py-1.5 font-mono border border-[#D0D5DD] rounded-md bg-white"
            />
          </div>
        </div>

        {mode === 'migration' ? (
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 max-w-3xl space-y-4 text-sm">
            <h2 className="text-lg font-bold text-[#081B33]">Dịch vụ Chuyển đổi Email (Zero-downtime Migration)</h2>
            <p className="text-xs text-[#475467]">
              Hỗ trợ chuyển dữ liệu hòm thư IMAP/POP3, Google Workspace hoặc Microsoft 365 cũ sang nền tảng mới, cấu hình SPF/DKIM/DMARC chuẩn chống spam.
            </p>
            <ul className="space-y-1.5 text-xs text-[#344054]">
              <li>· Bước 1: Kiểm kê số lượng mailbox và dung lượng dữ liệu cũ.</li>
              <li>· Bước 2: Thiết lập MX/SPF/DKIM/DMARC song song không gián đoạn nhận mail.</li>
              <li>· Bước 3: Đồng bộ toàn bộ thư cũ và kiểm tra nghiệm thu theo từng phòng ban.</li>
            </ul>
            <Link to="/contact?topic=email-migration" className="inline-flex px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
              Đăng ký tư vấn chuyển đổi
            </Link>
          </div>
        ) : mode === 'comparison' ? (
          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[780px]">
              <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
                <tr>
                  <th className="p-3 font-semibold">Nhà cung cấp</th>
                  <th className="p-3 font-semibold">Gói</th>
                  <th className="p-3 font-semibold">Dung lượng / User</th>
                  <th className="p-3 font-semibold text-right">Giá / user / tháng</th>
                  <th className="p-3 font-semibold text-right">Tổng ({seats} user/tháng)</th>
                  <th className="p-3 font-semibold text-right">Phí chuyển đổi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {db.v12.emailPlans.map((e) => (
                  <tr key={e.id}>
                    <td className="p-3 font-medium">{e.provider}</td>
                    <td className="p-3 font-bold text-[#081B33]">{e.name}</td>
                    <td className="p-3 font-mono">{e.storagePerUserGb} GB</td>
                    <td className="p-3 text-right font-mono tabular-nums">{formatMoney(e.annualPricePerUserMonthly, currency, currencies)}</td>
                    <td className="p-3 text-right font-mono tabular-nums font-bold text-[#155EEF]">{formatMoney(e.annualPricePerUserMonthly * seats, currency, currencies)}</td>
                    <td className="p-3 text-right font-mono tabular-nums">{formatMoney(e.migrationFee, currency, currencies)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {plans.map((e) => (
              <div key={e.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-[11px] font-mono text-[#00B8A9] font-semibold">{e.provider}</p>
                  <h2 className="text-base font-bold text-[#081B33]">{e.name}</h2>
                  <p className="text-2xl font-bold font-mono tabular-nums text-[#155EEF]">
                    {formatMoney(e.annualPricePerUserMonthly, currency, currencies)}
                    <span className="text-xs font-normal text-[#667085]"> / user / tháng</span>
                  </p>
                  <p className="text-[11px] text-[#667085] font-mono">
                    {seats} users ≈ {formatMoney(e.annualPricePerUserMonthly * seats * 12, currency, currencies)} / năm
                  </p>
                  <ul className="space-y-1 text-xs text-[#344054] pt-2 border-t border-[#E4E7EC]">
                    <li>· {e.storagePerUserGb} GB / tài khoản · {e.domainsLimit}</li>
                    {e.features.slice(0, 3).map((f) => <li key={f}>· {f}</li>)}
                  </ul>
                </div>
                <button
                  onClick={() => {
                    const product = db.products.find((p) => p.serviceType === 'EMAIL_LICENSE');
                    addToCart({
                      id: genId('CI'),
                      productId: product?.id || '',
                      productCode: e.code,
                      productName: `${e.provider} — ${e.name} (${seats} users)`,
                      serviceType: 'EMAIL_LICENSE',
                      planId: e.id,
                      planName: `${seats} users · 12 tháng`,
                      billingCycle: 'annually',
                      quantity: 1,
                      selectedConfig: { provider: e.provider, users: seats, seats },
                      selectedAddonIds: [],
                      selectedAddons: [],
                      unitPrice: e.annualPricePerUserMonthly * seats * 12,
                      setupFee: e.migrationFee,
                      recurringUnitPrice: e.renewalPricePerUserMonthly * seats * 12,
                      renewalPrice: e.renewalPricePerUserMonthly * seats * 12,
                      requiresQuote: !product,
                      configHash: `EMAIL:${e.id}:${seats}`,
                    });
                    navigate('/cart');
                  }}
                  className="w-full py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
                >
                  Đặt {seats} tài khoản (Demo)
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
