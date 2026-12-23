import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bot, Check, ExternalLink, Megaphone, Palette, Layers, ShoppingCart } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { formatMoney, genId } from '../../utils/format';
import { SmartInterlinkSection } from '../../components/common/SmartInterlinkSection';

// ---------------------------------------------------------------------------
// SOFTWARE & ECOSYSTEM STORE (/software, /software/:slug, /software/erp/configurator)
// ---------------------------------------------------------------------------
export const SoftwareStorePage: React.FC = () => {
  const db = useNexoStore((s) => s.db);

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="bg-[#081B33] text-white rounded-lg p-8 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-mono text-[#00B8A9] uppercase">Hệ sinh thái &amp; Phần mềm độc lập</p>
            <h1 className="text-3xl font-bold">Giải pháp phần mềm cho quản trị &amp; tăng trưởng doanh nghiệp</h1>
            <p className="text-sm text-slate-300">
              NEXO ONE giữ trạng thái kết nối API trung thực: các sản phẩm đã mở bán dẫn thẳng sang website chính thức, không giả lập tích hợp SSO khi chưa cấu hình.
            </p>
          </div>
          <Link to="/software/erp/configurator" className="px-4 py-2.5 text-xs font-semibold bg-[#155EEF] hover:bg-[#2970FF] rounded-md">
            Cấu hình triển khai ERP
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {db.ecosystemProducts.map((eco) => (
            <div key={eco.id} className="bg-white border border-[#E4E7EC] rounded-lg p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-[#667085]">{eco.code}</span>
                  <span className={eco.productStatus === 'Active' ? 'text-[#16A34A] font-semibold' : 'text-[#F59E0B] font-semibold'}>
                    {eco.productStatus}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-[#081B33]">{eco.name}</h2>
                <p className="text-xs text-[#155EEF] font-medium">{eco.category} · {eco.market}</p>
                <p className="text-xs text-[#475467]">{eco.description}</p>
                <p className="text-[11px] text-[#667085] pt-2 border-t border-[#E4E7EC]">
                  API: {eco.apiConfigured ? 'Đã kết nối' : 'Chưa kết nối (Integration Layer độc lập)'} · {eco.pricingSummary}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link to={`/software/${eco.slug}`} className="flex-1 text-center py-2 text-xs font-semibold border border-[#D0D5DD] rounded-md hover:bg-[#F7F9FC]">
                  Xem chi tiết
                </Link>
                {eco.websiteUrl ? (
                  <a href={eco.websiteUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold bg-[#155EEF] text-white rounded-md">
                    Truy cập <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <Link to={`/contact?topic=${encodeURIComponent(eco.name)}`} className="px-3 py-2 text-xs font-semibold bg-[#081B33] text-white rounded-md">
                    Tư vấn
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const SoftwareDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  const db = useNexoStore((s) => s.db);
  const eco = db.ecosystemProducts.find((e) => e.slug === slug);
  if (!eco) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="font-bold">Không tìm thấy sản phẩm phần mềm.</p>
        <Link to="/software" className="text-xs text-[#155EEF] hover:underline">← Danh mục phần mềm</Link>
      </div>
    );
  }
  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <Link to="/software" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475467]">
          <ArrowLeft className="w-3.5 h-3.5" /> Phần mềm &amp; Hệ sinh thái
        </Link>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-[#155EEF]">{eco.code} · {eco.productStatus}</p>
              <h1 className="text-3xl font-bold text-[#081B33] mt-1">{eco.name}</h1>
              <p className="text-sm text-[#475467] mt-2">{eco.description}</p>
            </div>
            {eco.websiteUrl && (
              <a href={eco.websiteUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
                Mở {eco.websiteUrl.replace(/^https?:\/\//, '')} <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border-t border-[#E4E7EC] pt-4">
            <div>
              <p className="font-bold text-[#081B33] mb-2">Tính năng chính</p>
              <ul className="space-y-1.5 text-[#344054]">
                {eco.features.map((f) => <li key={f} className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-[#16A34A]" /> {f}</li>)}
              </ul>
            </div>
            <div className="bg-[#F7F9FC] border border-[#E4E7EC] rounded p-4 space-y-1.5">
              <p><strong>Đối tượng:</strong> {eco.targetAudience}</p>
              <p><strong>Trạng thái kết nối:</strong> {eco.integrationStatus}</p>
              <p><strong>SSO Readiness:</strong> {eco.ssoReady ? 'Sẵn sàng' : 'Chưa kích hoạt'}</p>
              <p><strong>Giá tham khảo:</strong> {eco.pricingSummary}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to={`/contact?topic=${encodeURIComponent(eco.name)}`} className="px-4 py-2 text-xs font-semibold bg-[#081B33] text-white rounded-md">
              Đăng ký tư vấn triển khai
            </Link>
            {eco.slug === 'nexo-erp' && (
              <Link to="/software/erp/configurator" className="px-4 py-2 text-xs font-semibold border border-[#155EEF] text-[#155EEF] rounded-md">
                Mở ERP Configurator
              </Link>
            )}
          </div>
        </div>
        <SmartInterlinkSection
          contextText={`${eco.name} ${eco.category} ${eco.description} ${eco.features.join(' ')}`}
          excludeEcosystemSlug={eco.slug}
        />
      </div>
    </div>
  );
};

export const ErpConfiguratorPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const createQuotation = useNexoStore((s) => s.createQuotation);
  const addToast = useNexoStore((s) => s.addToast);

  const [branches, setBranches] = useState(2);
  const [users, setUsers] = useState(20);
  const [modules, setModules] = useState<string[]>(['Bán hàng & POS', 'Kho vận', 'Kế toán nội bộ']);

  const allModules = ['Bán hàng & POS', 'Mua hàng NCC', 'Kho vận', 'Kế toán nội bộ', 'Nhân sự & Lương', 'Sản xuất MRP', 'CRM', 'Báo cáo BI'];
  const monthly = 2500000 + users * 90000 + branches * 800000 + modules.length * 450000;
  const setup = 12000000 + modules.length * 3500000 + branches * 2000000;

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <Link to="/software" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475467]">
          <ArrowLeft className="w-3.5 h-3.5" /> Phần mềm
        </Link>
        <h1 className="text-2xl font-bold text-[#081B33] flex items-center gap-2"><Layers className="w-6 h-6 text-[#155EEF]" /> Cấu hình triển khai NEXO ERP</h1>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-5 text-xs">
            <div>
              <label className="flex justify-between font-semibold mb-1.5"><span>Số chi nhánh</span><span className="font-mono text-[#155EEF]">{branches}</span></label>
              <input type="range" min={1} max={30} value={branches} onChange={(e) => setBranches(Number(e.target.value))} className="w-full accent-[#155EEF]" />
            </div>
            <div>
              <label className="flex justify-between font-semibold mb-1.5"><span>Số người dùng (Users)</span><span className="font-mono text-[#155EEF]">{users}</span></label>
              <input type="range" min={5} max={300} step={5} value={users} onChange={(e) => setUsers(Number(e.target.value))} className="w-full accent-[#155EEF]" />
            </div>
            <div>
              <p className="font-semibold mb-2">Phân hệ nghiệp vụ</p>
              <div className="grid grid-cols-2 gap-2">
                {allModules.map((m) => {
                  const on = modules.includes(m);
                  return (
                    <button key={m} onClick={() => setModules((p) => on ? p.filter((x) => x !== m) : [...p, m])} className={`p-2.5 text-left border rounded-md ${on ? 'border-[#155EEF] bg-[#EFF5FF] text-[#155EEF] font-semibold' : 'border-[#E4E7EC]'}`}>{m}</button>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="lg:col-span-5 bg-[#081B33] text-white rounded-lg p-6 space-y-4 text-xs h-fit">
            <h2 className="text-sm font-bold text-[#00B8A9] uppercase">Dự toán tham khảo (Demo)</h2>
            <div className="flex justify-between"><span className="text-slate-300">Phí triển khai &amp; đào tạo (1 lần)</span><strong className="font-mono tabular-nums">{formatMoney(setup, currency, currencies)}</strong></div>
            <div className="flex justify-between"><span className="text-slate-300">Thuê bao vận hành hàng tháng</span><strong className="font-mono tabular-nums">{formatMoney(monthly, currency, currencies)}</strong></div>
            <p className="text-[11px] text-slate-300">Dữ liệu chỉ dùng ước tính ngân sách. Đề nghị gửi báo giá để khảo sát quy trình thực tế.</p>
            <button
              onClick={() => {
                createQuotation({
                  title: `Báo giá NEXO ERP (${branches} chi nhánh · ${users} users)`,
                  customerName: 'Khách cấu hình ERP',
                  customerEmail: 'demo@example.com',
                  items: [{ id: genId('QI'), productId: db.products[0]?.id || '', name: `NEXO ERP (${modules.join(', ')})`, description: `${branches} CN · ${users} users`, quantity: 1, unitPrice: setup, setupFee: 0, billingCycle: 'project', discount: 0 }],
                });
                addToast({ type: 'success', title: 'Đã gửi yêu cầu báo giá ERP (Demo).' });
              }}
              className="w-full py-2.5 text-sm font-semibold bg-[#155EEF] rounded-md"
            >
              Nhận báo giá triển khai ERP
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// MARKETING STORE & CONFIGURATOR (Separating Service Fee vs Actual Ads Budget)
// ---------------------------------------------------------------------------
export const MarketingStorePage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const [cat, setCat] = useState('all');

  const pkgs = useMemo(
    () => db.v12.marketingPackages.filter((p) => p.status !== 'archived' && (cat === 'all' || p.category === cat)),
    [db.v12.marketingPackages, cat]
  );

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#081B33] flex items-center gap-2"><Megaphone className="w-6 h-6 text-[#155EEF]" /> Giải pháp Digital Marketing ({pkgs.length} gói)</h1>
            <p className="text-xs text-[#667085] mt-1">Tách bạch tuyệt đối giữa Phí dịch vụ (quản lý, nội dung, thiết kế, video) và Ngân sách chạy quảng cáo thực tế (Ads Budget).</p>
          </div>
          <Link to="/marketing/configurator" className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
            Mở Marketing Configurator
          </Link>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {[['all', 'Tất cả'], ['social-media', 'Social Media'], ['seo', 'SEO'], ['advertising', 'Advertising'], ['content', 'Content'], ['video', 'Video'], ['outsourcing', 'Thuê ngoài phòng MKT']].map(([k, lbl]) => (
            <button key={k} onClick={() => setCat(k)} className={`px-3 py-1.5 rounded-md border font-semibold ${cat === k ? 'bg-[#081B33] text-white border-[#081B33]' : 'bg-white text-[#344054] border-[#E4E7EC]'}`}>{lbl}</button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {pkgs.map((p) => {
            const serviceFee = p.strategyFee + p.contentProductionFee + p.designFee + p.videoProductionFee + p.managementFee;
            return (
              <div key={p.id} className="bg-white border border-[#E4E7EC] rounded-lg p-6 flex flex-col justify-between gap-4 text-xs">
                <div className="space-y-2">
                  <p className="font-mono text-[#00B8A9] uppercase font-semibold">{p.category} · {p.durationMonths} tháng</p>
                  <h2 className="text-base font-bold text-[#081B33]">{p.name}</h2>
                  <p className="text-[#475467]">{p.targetAudience}</p>
                  <div className="pt-2 border-t border-[#E4E7EC] space-y-1">
                    <div className="flex justify-between"><span>Phí dịch vụ / tháng</span><strong className="font-mono text-[#155EEF]">{formatMoney(serviceFee, currency, currencies)}</strong></div>
                    <div className="flex justify-between text-[#667085]"><span>Ngân sách Ads đề xuất (tách riêng)</span><span className="font-mono">{formatMoney(p.recommendedAdBudget, currency, currencies)}</span></div>
                  </div>
                  <p className="text-[#667085] pt-1">{p.postsPerMonth} bài viết · {p.designsPerMonth} thiết kế · {p.videosPerMonth} video / tháng</p>
                </div>
                <Link to={`/marketing/packages/${p.code.toLowerCase()}`} className="w-full py-2 text-center font-semibold bg-[#081B33] text-white rounded-md">
                  Xem chi tiết &amp; Đặt gói
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const MarketingPackageDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const pkg = db.v12.marketingPackages.find((p) => p.code.toLowerCase() === slug.toLowerCase() || p.id.toLowerCase() === slug.toLowerCase());
  if (!pkg) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <p className="font-bold">Không tìm thấy gói Marketing.</p>
        <Link to="/marketing/packages" className="text-xs text-[#155EEF] hover:underline">← Tất cả gói Marketing</Link>
      </div>
    );
  }
  const serviceFee = pkg.strategyFee + pkg.contentProductionFee + pkg.designFee + pkg.videoProductionFee + pkg.managementFee;

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <Link to="/marketing/packages" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475467]">
          <ArrowLeft className="w-3.5 h-3.5" /> Các gói Marketing
        </Link>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-5 text-xs">
          <div>
            <p className="font-mono text-[#00B8A9] uppercase">{pkg.code} · {pkg.category}</p>
            <h1 className="text-2xl font-bold text-[#081B33] mt-1">{pkg.name}</h1>
            <p className="text-sm text-[#475467] mt-1">{pkg.targetAudience}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="border border-[#E4E7EC] rounded-md p-4 space-y-1.5">
              <p className="font-bold text-sm text-[#081B33] mb-2">Cơ cấu Phí dịch vụ (tính doanh thu &amp; hoa hồng)</p>
              <div className="flex justify-between"><span>Chiến lược</span><span className="font-mono">{formatMoney(pkg.strategyFee, currency, currencies)}</span></div>
              <div className="flex justify-between"><span>Sản xuất nội dung</span><span className="font-mono">{formatMoney(pkg.contentProductionFee, currency, currencies)}</span></div>
              <div className="flex justify-between"><span>Thiết kế hình ảnh</span><span className="font-mono">{formatMoney(pkg.designFee, currency, currencies)}</span></div>
              <div className="flex justify-between"><span>Sản xuất video</span><span className="font-mono">{formatMoney(pkg.videoProductionFee, currency, currencies)}</span></div>
              <div className="flex justify-between"><span>Quản lý &amp; tối ưu</span><span className="font-mono">{formatMoney(pkg.managementFee, currency, currencies)}</span></div>
              <div className="flex justify-between font-bold text-sm border-t border-[#E4E7EC] pt-2 text-[#155EEF]">
                <span>Tổng phí dịch vụ / tháng</span>
                <span className="font-mono">{formatMoney(serviceFee, currency, currencies)}</span>
              </div>
            </div>
            <div className="bg-[#F7F9FC] border border-[#E4E7EC] rounded-md p-4 space-y-2">
              <p className="font-bold text-sm text-[#081B33]">Ngân sách bên thứ 3 (KHÔNG gộp hoa hồng)</p>
              <div className="flex justify-between"><span>Ngân sách Ads đề xuất</span><strong className="font-mono">{formatMoney(pkg.recommendedAdBudget, currency, currencies)}</strong></div>
              <div className="flex justify-between"><span>Chi phí công cụ bên thứ 3</span><strong className="font-mono">{formatMoney(pkg.thirdPartyCostEstimate, currency, currencies)}</strong></div>
              <p className="text-[11px] text-[#667085] pt-2">Ngân sách chạy quảng cáo thanh toán trực tiếp cho nền tảng (Meta/Google/TikTok) hoặc tạm ứng riêng biệt, không tính vào doanh thu dịch vụ.</p>
            </div>
          </div>
          <button
            onClick={() => {
              const product = db.products.find((p) => p.serviceType === 'MARKETING_RETAINER');
              addToCart({
                id: genId('CI'),
                productId: product?.id || '',
                productCode: pkg.code,
                productName: `Marketing: ${pkg.name}`,
                serviceType: 'MARKETING_RETAINER',
                planId: pkg.id,
                planName: `${pkg.durationMonths} tháng (tách riêng Ads Budget)`,
                billingCycle: 'monthly',
                quantity: 1,
                selectedConfig: { channels: pkg.channels.join(', '), adBudgetExcluded: pkg.recommendedAdBudget },
                selectedAddonIds: [],
                selectedAddons: [],
                unitPrice: serviceFee,
                setupFee: 0,
                recurringUnitPrice: serviceFee,
                renewalPrice: serviceFee,
                adBudgetSeparate: pkg.recommendedAdBudget,
                requiresQuote: !product,
                configHash: `MKT:${pkg.id}`,
              });
              navigate('/cart');
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#155EEF] rounded-md"
          >
            <ShoppingCart className="w-4 h-4" /> Đặt gói Marketing (Demo)
          </button>
        </div>
        <SmartInterlinkSection
          contextText={`marketing seo ads ${pkg.name} ${pkg.channels.join(' ')}`}
        />
      </div>
    </div>
  );
};

export const MarketingConfiguratorPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const [posts, setPosts] = useState(12);
  const [designs, setDesigns] = useState(12);
  const [videos, setVideos] = useState(4);
  const [adMgmt, setAdMgmt] = useState(true);
  const [adBudget, setAdBudget] = useState(20000000);

  const serviceTotal = posts * 250000 + designs * 350000 + videos * 1500000 + (adMgmt ? 3500000 : 0);

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <h1 className="text-2xl font-bold text-[#081B33]">Marketing Configurator (Tách phí dịch vụ &amp; Ngân sách Ads)</h1>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <div className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
            <div><label className="flex justify-between font-semibold mb-1"><span>Số bài Content / tháng</span><span className="font-mono">{posts}</span></label><input type="range" min={0} max={40} value={posts} onChange={(e) => setPosts(Number(e.target.value))} className="w-full accent-[#155EEF]" /></div>
            <div><label className="flex justify-between font-semibold mb-1"><span>Số ấn phẩm thiết kế / tháng</span><span className="font-mono">{designs}</span></label><input type="range" min={0} max={40} value={designs} onChange={(e) => setDesigns(Number(e.target.value))} className="w-full accent-[#155EEF]" /></div>
            <div><label className="flex justify-between font-semibold mb-1"><span>Số video ngắn / tháng</span><span className="font-mono">{videos}</span></label><input type="range" min={0} max={20} value={videos} onChange={(e) => setVideos(Number(e.target.value))} className="w-full accent-[#155EEF]" /></div>
            <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={adMgmt} onChange={(e) => setAdMgmt(e.target.checked)} className="accent-[#155EEF]" /> Phí quản trị &amp; tối ưu quảng cáo (+3.500.000 ₫/tháng)</label>
            <div className="pt-3 border-t border-[#E4E7EC]">
              <label className="block font-semibold mb-1">Ngân sách chạy Ads thực tế (tách riêng, KHÔNG tính vào phí dịch vụ/hoa hồng)</label>
              <input type="number" step={1000000} value={adBudget} onChange={(e) => setAdBudget(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 font-mono border border-[#D0D5DD] rounded-md" />
            </div>
          </div>
          <div className="lg:col-span-5 bg-[#081B33] text-white rounded-lg p-6 space-y-3 h-fit">
            <p className="text-xs font-bold text-[#00B8A9] uppercase">Tóm tắt chi phí minh bạch</p>
            <div className="flex justify-between"><span>Phí dịch vụ Marketing / tháng</span><strong className="font-mono text-[#00B8A9]">{formatMoney(serviceTotal, currency, currencies)}</strong></div>
            <div className="flex justify-between text-slate-300"><span>Ngân sách Ads tách riêng</span><span className="font-mono">{formatMoney(adBudget, currency, currencies)}</span></div>
            <button
              onClick={() => {
                const product = db.products.find((p) => p.serviceType === 'MARKETING_RETAINER');
                addToCart({
                  id: genId('CI'),
                  productId: product?.id || '',
                  productCode: 'MKT-CUSTOM',
                  productName: `Marketing tùy chỉnh (${posts} bài / ${designs} ảnh / ${videos} video)`,
                  serviceType: 'MARKETING_RETAINER',
                  planName: 'Cấu hình hàng tháng',
                  billingCycle: 'monthly',
                  quantity: 1,
                  selectedConfig: { posts, designs, videos, adMgmt, adBudgetExcluded: adBudget },
                  selectedAddonIds: [],
                  selectedAddons: [],
                  unitPrice: serviceTotal,
                  setupFee: 0,
                  recurringUnitPrice: serviceTotal,
                  renewalPrice: serviceTotal,
                  adBudgetSeparate: adBudget,
                  requiresQuote: !product,
                  configHash: `MKTCFG:${posts}:${designs}:${videos}:${adMgmt}:${adBudget}`,
                });
                navigate('/cart');
              }}
              className="w-full py-2.5 text-sm font-semibold bg-[#155EEF] rounded-md mt-2"
            >
              Thêm vào giỏ hàng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// CREATIVE & BRANDING STORE (/creative, /creative/services/:slug, /creative/brief)
// ---------------------------------------------------------------------------
export const CreativeStorePage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#081B33] flex items-center gap-2"><Palette className="w-6 h-6 text-[#155EEF]" /> Creative &amp; Branding Studio ({db.v12.creativeServices.length} dịch vụ)</h1>
            <p className="text-xs text-[#667085] mt-1">Rõ số concept, lượt chỉnh sửa, định dạng file gốc bàn giao và quyền sử dụng thương mại.</p>
          </div>
          <Link to="/creative/brief" className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">Gửi Creative Brief</Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
          {db.v12.creativeServices.map((c) => (
            <div key={c.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="font-mono text-[#667085]">{c.code} · {c.category}</p>
                <h2 className="text-base font-bold text-[#081B33]">{c.name}</h2>
                <p className="text-[#475467]">{c.summary}</p>
                <p className="text-[#667085]">{c.conceptsCount} concepts · {c.revisionsCount} vòng sửa · {c.deliveryDays} ngày</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[#E4E7EC]">
                <strong className="text-sm font-mono tabular-nums text-[#155EEF]">{formatMoney(c.basePrice, currency, currencies)}</strong>
                <Link to={`/creative/services/${c.code.toLowerCase()}`} className="px-3 py-1.5 bg-[#081B33] text-white font-semibold rounded">Chi tiết</Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const CreativeDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const item = db.v12.creativeServices.find((c) => c.code.toLowerCase() === slug.toLowerCase() || c.id.toLowerCase() === slug.toLowerCase());
  if (!item) return <div className="max-w-3xl mx-auto px-4 py-16 text-center"><p className="font-bold">Không tìm thấy dịch vụ sáng tạo.</p><Link to="/creative" className="text-xs text-[#155EEF]">← Quay lại</Link></div>;

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-5">
        <Link to="/creative" className="inline-flex items-center gap-1 text-xs font-semibold text-[#475467]"><ArrowLeft className="w-3.5 h-3.5" /> Creative Store</Link>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4 text-xs">
          <p className="font-mono text-[#155EEF]">{item.code} · {item.category}</p>
          <h1 className="text-2xl font-bold text-[#081B33]">{item.name}</h1>
          <p className="text-sm text-[#475467]">{item.summary}</p>
          <div className="grid grid-cols-2 gap-3 border-t border-[#E4E7EC] pt-3">
            <p>Concepts: <strong>{item.conceptsCount}</strong></p>
            <p>Chỉnh sửa: <strong>{item.revisionsCount} lần</strong></p>
            <p>File gốc: <strong>{item.sourceFilesIncluded ? 'Có bao gồm' : 'Tùy chọn'}</strong></p>
            <p>Định dạng: <strong>{item.deliverableFormats.join(', ')}</strong></p>
            <p>Bản quyền: <strong>{item.usageRights}</strong></p>
            <p>Phí làm gấp: <strong className="font-mono">{formatMoney(item.rushDeliveryFee, currency, currencies)}</strong></p>
          </div>
          <button
            onClick={() => {
              const product = db.products.find((p) => p.serviceType === 'CREATIVE_SERVICE');
              addToCart({
                id: genId('CI'),
                productId: product?.id || '',
                productCode: item.code,
                productName: item.name,
                serviceType: 'CREATIVE_SERVICE',
                planId: item.id,
                planName: `${item.conceptsCount} concepts · ${item.deliveryDays} ngày`,
                billingCycle: 'project',
                quantity: 1,
                selectedConfig: { formats: item.deliverableFormats.join(', ') },
                selectedAddonIds: [],
                selectedAddons: [],
                unitPrice: item.basePrice,
                setupFee: 0,
                recurringUnitPrice: 0,
                renewalPrice: 0,
                requiresQuote: !product,
                configHash: `CRV:${item.id}`,
              });
              navigate('/cart');
            }}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#155EEF] rounded-md"
          >
            Đặt dịch vụ ({formatMoney(item.basePrice, currency, currencies)})
          </button>
        </div>
        <SmartInterlinkSection
          contextText={`creative branding thiet ke ${item.name} ${item.deliverableFormats.join(' ')}`}
        />
      </div>
    </div>
  );
};

export const CreativeBriefPage: React.FC = () => {
  const createLead = useNexoStore((s) => s.createLead);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [brief, setBrief] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 space-y-5">
        <h1 className="text-2xl font-bold text-[#081B33]">Gửi Creative Brief</h1>
        {sent ? (
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 text-sm space-y-2">
            <p className="font-bold text-[#16A34A]">Đã tiếp nhận Creative Brief thành công (Demo).</p>
            <Link to="/creative" className="text-xs font-semibold text-[#155EEF] hover:underline">← Quay lại danh mục Creative</Link>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createLead({ name, companyName: company || name, email, phone, interest: `Creative Brief: ${brief.slice(0, 60)}`, source: 'Creative Brief', estimatedValue: 15000000 });
              setSent(true);
            }}
            className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-3 text-xs"
          >
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Họ tên *" className="w-full px-3 py-2 border border-[#D0D5DD] rounded-md" />
            <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Thương hiệu / Công ty" className="w-full px-3 py-2 border border-[#D0D5DD] rounded-md" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email *" className="px-3 py-2 border border-[#D0D5DD] rounded-md" />
              <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Số điện thoại *" className="px-3 py-2 border border-[#D0D5DD] rounded-md" />
            </div>
            <textarea required rows={5} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Mô tả yêu cầu thiết kế, đối tượng mục tiêu, phong cách mong muốn..." className="w-full px-3 py-2 border border-[#D0D5DD] rounded-md" />
            <button type="submit" className="w-full py-2.5 text-sm font-semibold text-white bg-[#155EEF] rounded-md">Gửi Creative Brief</button>
          </form>
        )}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// AI & AUTOMATION STORE (/ai, /ai/services/:slug, /ai/configurator)
// ---------------------------------------------------------------------------
export const AiServicesStorePage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#081B33] flex items-center gap-2"><Bot className="w-6 h-6 text-[#155EEF]" /> AI &amp; Automation Solutions ({db.v12.aiServices.length} dịch vụ)</h1>
            <p className="text-xs text-[#667085] mt-1">Tách rõ phí triển khai, bảo trì hàng tháng và chi phí API bên thứ 3 (OpenAI/Gemini/Zalo/Meta).</p>
          </div>
          <Link to="/ai/configurator" className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">Cấu hình Chatbot &amp; Automation</Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
          {db.v12.aiServices.map((ai) => (
            <div key={ai.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="font-mono text-[#00B8A9] font-semibold">{ai.code} · {ai.category}</p>
                <h2 className="text-base font-bold text-[#081B33]">{ai.name}</h2>
                <p className="text-[#475467]">{ai.summary}</p>
                <p className="text-[#667085]">Kênh: {ai.channels.join(', ')}</p>
              </div>
              <div className="pt-3 border-t border-[#E4E7EC] space-y-2">
                <div className="flex justify-between"><span>Triển khai</span><strong className="font-mono">{formatMoney(ai.setupFee + ai.implementationFee, currency, currencies)}</strong></div>
                <div className="flex justify-between text-[#667085]"><span>Bảo trì / tháng</span><span className="font-mono">{formatMoney(ai.monthlyMaintenance, currency, currencies)}</span></div>
                <Link to={`/ai/services/${ai.code.toLowerCase()}`} className="block w-full py-2 text-center font-semibold bg-[#081B33] text-white rounded-md">Xem chi tiết</Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const AiServiceDetailPage: React.FC = () => {
  const { slug = '' } = useParams();
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const item = db.v12.aiServices.find((a) => a.code.toLowerCase() === slug.toLowerCase() || a.id.toLowerCase() === slug.toLowerCase());
  if (!item) return <div className="max-w-3xl mx-auto px-4 py-16 text-center"><p className="font-bold">Không tìm thấy dịch vụ AI.</p><Link to="/ai" className="text-xs text-[#155EEF]">← Quay lại</Link></div>;

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-5">
        <Link to="/ai" className="inline-flex items-center gap-1 text-xs font-semibold text-[#475467]"><ArrowLeft className="w-3.5 h-3.5" /> AI &amp; Automation</Link>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4 text-xs">
          <p className="font-mono text-[#00B8A9]">{item.code} · {item.category}</p>
          <h1 className="text-2xl font-bold text-[#081B33]">{item.name}</h1>
          <p className="text-sm text-[#475467]">{item.summary}</p>
          <div className="bg-[#F7F9FC] border border-[#E4E7EC] rounded p-4 space-y-1.5">
            <p>Use case: <strong>{item.useCase}</strong></p>
            <p>Phí setup + triển khai: <strong className="font-mono">{formatMoney(item.setupFee + item.implementationFee, currency, currencies)}</strong></p>
            <p>Bảo trì hàng tháng: <strong className="font-mono">{formatMoney(item.monthlyMaintenance, currency, currencies)}</strong></p>
            <p>Chi phí API ước tính (bên thứ 3): <strong className="font-mono">{formatMoney(item.estimatedUsageCostMonthly, currency, currencies)}/tháng</strong> ({item.thirdPartyApiCostNote})</p>
            <p>Chuyển tiếp người thật (Human Handoff): <strong>{item.humanHandoff ? 'Hỗ trợ' : 'Tùy chọn'}</strong></p>
          </div>
          <button
            onClick={() => {
              const product = db.products.find((p) => p.serviceType === 'CONSULTING' || p.serviceType === 'MANAGED_SERVICE');
              addToCart({
                id: genId('CI'),
                productId: product?.id || '',
                productCode: item.code,
                productName: item.name,
                serviceType: 'MANAGED_SERVICE',
                planId: item.id,
                planName: 'Triển khai AI Solution',
                billingCycle: 'project',
                quantity: 1,
                selectedConfig: { channels: item.channels.join(', '), thirdPartyApiNote: item.thirdPartyApiCostNote },
                selectedAddonIds: [],
                selectedAddons: [],
                unitPrice: item.setupFee + item.implementationFee,
                setupFee: 0,
                recurringUnitPrice: item.monthlyMaintenance,
                renewalPrice: item.monthlyMaintenance * 12,
                requiresQuote: !product,
                configHash: `AI:${item.id}`,
              });
              navigate('/cart');
            }}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#155EEF] rounded-md"
          >
            Đăng ký triển khai (Demo)
          </button>
        </div>
        <SmartInterlinkSection
          contextText={`ai automation chatbot ${item.name} ${item.channels.join(' ')}`}
        />
      </div>
    </div>
  );
};

export const AiConfiguratorPage: React.FC = () => {
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const createQuotation = useNexoStore((s) => s.createQuotation);
  const addToast = useNexoStore((s) => s.addToast);

  const [channels, setChannels] = useState<string[]>(['Website Chat', 'Zalo OA']);
  const [docsCount, setDocsCount] = useState(50);
  const [crmSync, setCrmSync] = useState(true);
  const [handoff, setHandoff] = useState(true);

  const setupFee = 8000000 + channels.length * 2500000 + (crmSync ? 4000000 : 0) + (handoff ? 2000000 : 0) + docsCount * 30000;
  const monthly = 1500000 + channels.length * 400000;

  return (
    <div className="bg-[#F7F9FC] min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <h1 className="text-2xl font-bold text-[#081B33]">AI &amp; Automation Configurator</h1>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 text-xs">
          <div className="md:col-span-7 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
            <div>
              <p className="font-semibold mb-2">Kênh tích hợp</p>
              <div className="flex flex-wrap gap-2">
                {['Website Chat', 'Zalo OA', 'Facebook Messenger', 'Telegram', 'Slack / Nội bộ'].map((ch) => {
                  const on = channels.includes(ch);
                  return <button key={ch} onClick={() => setChannels((p) => on ? p.filter((x) => x !== ch) : [...p, ch])} className={`px-3 py-1.5 border rounded-md ${on ? 'bg-[#081B33] text-white border-[#081B33]' : 'border-[#D0D5DD]'}`}>{ch}</button>;
                })}
              </div>
            </div>
            <div><label className="flex justify-between font-semibold mb-1"><span>Số tài liệu tri thức (RAG)</span><span className="font-mono">{docsCount} tài liệu</span></label><input type="range" min={10} max={500} step={10} value={docsCount} onChange={(e) => setDocsCount(Number(e.target.value))} className="w-full accent-[#155EEF]" /></div>
            <label className="flex items-center gap-2"><input type="checkbox" checked={crmSync} onChange={(e) => setCrmSync(e.target.checked)} className="accent-[#155EEF]" /> Đồng bộ Lead tự động về CRM (+4.000.000 ₫)</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={handoff} onChange={(e) => setHandoff(e.target.checked)} className="accent-[#155EEF]" /> Chuyển tiếp nhân viên tư vấn (+2.000.000 ₫)</label>
          </div>
          <div className="md:col-span-5 bg-[#081B33] text-white rounded-lg p-6 space-y-3 h-fit">
            <div className="flex justify-between"><span>Phí triển khai</span><strong className="font-mono text-[#00B8A9]">{formatMoney(setupFee, currency, currencies)}</strong></div>
            <div className="flex justify-between"><span>Bảo trì vận hành / tháng</span><strong className="font-mono">{formatMoney(monthly, currency, currencies)}</strong></div>
            <p className="text-[11px] text-slate-300">Lưu ý: chi phí token LLM bên thứ 3 thanh toán theo mức sử dụng thực tế.</p>
            <button
              onClick={() => {
                createQuotation({
                  title: `Báo giá AI Chatbot (${channels.join(', ')})`,
                  customerName: 'Khách cấu hình AI',
                  customerEmail: 'demo@example.com',
                  items: [{ id: genId('QI'), productId: '', name: 'AI Chatbot & Automation', description: `${docsCount} docs`, quantity: 1, unitPrice: setupFee, setupFee: 0, billingCycle: 'project', discount: 0 }],
                });
                addToast({ type: 'success', title: 'Đã tạo yêu cầu báo giá AI (Demo).' });
              }}
              className="w-full py-2.5 text-sm font-semibold bg-[#155EEF] rounded-md"
            >
              Yêu cầu báo giá AI
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
