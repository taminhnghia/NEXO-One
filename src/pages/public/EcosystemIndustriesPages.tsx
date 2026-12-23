import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check, ExternalLink, Plug } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { StatusText } from '../../components/common/StatusText';
import { LazyImage } from '../../components/common/MotionPrimitives';
import { INDUSTRY_SOLUTIONS_25, INTEGRATION_REGISTRY } from '../../data/ecosystemV2';
import { SmartInterlinkSection } from '../../components/common/SmartInterlinkSection';

function getSafeHttpsUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export const EcosystemPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const items =
    statusFilter === 'ALL'
      ? INTEGRATION_REGISTRY
      : INTEGRATION_REGISTRY.filter((e) => e.status === statusFilter);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#081B33]">Hệ sinh thái NEXO ONE</h1>
          <p className="text-sm text-[#667085] mt-1.5 max-w-2xl">
            NEXO ONE là dự án độc lập, đóng vai trò phân phối, tư vấn, triển khai và chăm sóc khách hàng. Các sản phẩm liên kết được thiết kế kết nối qua Integration Layer độc lập và hiển thị trung thực trạng thái tích hợp.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <Link
            to="/integrations"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#155EEF] bg-[#EFF5FF] border border-blue-200 rounded-md hover:bg-blue-100"
          >
            <Plug className="w-3.5 h-3.5" /> Integration Registry
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1 bg-white border border-[#E4E7EC] rounded-lg w-fit">
        {['ALL', 'External Link', 'Manual Fulfillment', 'Coming Soon', 'Draft'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${statusFilter === st ? 'bg-[#081B33] text-white' : 'text-[#344054]'}`}
          >
            {st === 'ALL' ? `Tất cả (${INTEGRATION_REGISTRY.length})` : st}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((eco) => (
          <div key={eco.id} className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden flex flex-col justify-between group">
            <div>
              {eco.thumbnailUrl && (
                <Link to={`/ecosystem/${eco.slug}`} className="block aspect-[16/9] bg-[#081B33] border-b border-[#E4E7EC] overflow-hidden">
                  <LazyImage
                    src={eco.thumbnailUrl}
                    alt={`${eco.name} — ${eco.category}`}
                    referrerPolicy="no-referrer"
                    wrapperClassName="w-full h-full"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </Link>
              )}
              <div className="p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#667085]">{eco.code}</span>
                <StatusText status={eco.status} />
              </div>
              <Link to={`/ecosystem/${eco.slug}`} className="block group">
                <h2 className="text-xl font-bold text-[#081B33] group-hover:text-[#155EEF] mt-2">{eco.name}</h2>
              </Link>
              <p className="text-xs font-medium text-[#155EEF] mt-0.5">{eco.category} · {eco.market}</p>
              <p className="text-sm text-[#344054] mt-3 leading-relaxed">{eco.summary}</p>
              <div className="mt-4 pt-3 border-t border-[#E4E7EC] space-y-1.5 text-xs text-[#344054]">
                <p><strong>Kết nối API:</strong> {eco.apiEndpointConfigured ? 'Đã cấu hình' : 'Chưa cấu hình (Integration Ready)'}</p>
                <p><strong>SSO:</strong> {eco.ssoConnected ? 'Đã kết nối' : 'Chưa kết nối'}</p>
                <p><strong>Chính sách giá:</strong> {eco.billingModel}</p>
              </div>
              <ul className="mt-4 space-y-1.5 text-xs text-[#344054]">
                {eco.capabilities.slice(0, 3).map((f) => (
                  <li key={f} className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#00B8A9] shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              </div>
            </div>
            <div className="mx-6 mb-6 pt-4 border-t border-[#E4E7EC] flex items-center justify-between gap-2">
              {(() => {
                const safeUrl = getSafeHttpsUrl(eco.publicWebsiteUrl);
                if (!safeUrl) {
                  return <Link to={`/ecosystem/${eco.slug}`} className="text-[11px] font-semibold text-[#155EEF] hover:underline">Xem chi tiết →</Link>;
                }
                const host = new URL(safeUrl).hostname;
                return (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#155EEF] hover:underline truncate"
                  >
                    {host} <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                );
              })()}
              <Link
                to={`/ecosystem/${eco.slug}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md shrink-0"
              >
                Hồ sơ sản phẩm <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        ))}
      </div>

      {db.ecosystemProducts.length > 0 && (
        <p className="text-[11px] text-[#667085]">
          Ghi chú: Đã đồng bộ thông tin trạng thái với Integration Registry V2.0 ({INTEGRATION_REGISTRY.length} sản phẩm/nền tảng ứng viên; {db.ecosystemProducts.length} bản ghi legacy Demo).
        </p>
      )}
    </div>
  );
};

export const IndustriesPage: React.FC = () => {
  const [groupFilter, setGroupFilter] = useState('ALL');
  const groups = Array.from(new Set(INDUSTRY_SOLUTIONS_25.map((i) => i.group)));
  const items =
    groupFilter === 'ALL'
      ? INDUSTRY_SOLUTIONS_25
      : INDUSTRY_SOLUTIONS_25.filter((i) => i.group === groupFilter);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#081B33]">25 Giải pháp theo Ngành nghề (V2.0)</h1>
          <p className="text-sm text-[#667085] mt-1.5">
            Bộ mẫu triển khai được phân tách riêng cho 25 ngành nghề phổ biến tại Việt Nam. Không gắn giá thương mại giả trước khi bảng giá được phê duyệt.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => setGroupFilter('ALL')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
            groupFilter === 'ALL' ? 'bg-[#081B33] text-white border-[#081B33]' : 'bg-white text-[#344054] border-[#E4E7EC]'
          }`}
        >
          Tất cả ({INDUSTRY_SOLUTIONS_25.length})
        </button>
        {groups.map((g) => (
          <button
            key={g}
            onClick={() => setGroupFilter(g)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
              groupFilter === g ? 'bg-[#081B33] text-white border-[#081B33]' : 'bg-white text-[#344054] border-[#E4E7EC]'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {items.map((ind) => (
          <Link
            key={ind.id}
            to={`/industries/${ind.slug}`}
            className="bg-white border border-[#E4E7EC] rounded-lg p-5 hover:border-[#155EEF] transition-colors flex flex-col justify-between"
          >
            <div>
              <span className="text-xs font-mono text-[#667085]">{ind.code} · {ind.group}</span>
              <h2 className="text-base font-bold text-[#081B33] mt-1.5">{ind.name}</h2>
              <p className="text-xs text-[#667085] mt-1.5 leading-relaxed">{ind.summary}</p>
            </div>
            <p className="text-xs font-semibold text-[#155EEF] mt-4">Xem chi tiết →</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export const IndustryDetailPage: React.FC = () => {
  const { slug } = useParams();
  const db = useNexoStore((s) => s.db);
  const v2Ind = INDUSTRY_SOLUTIONS_25.find((i) => i.slug === slug);
  const legacyInd = !v2Ind ? db.industries.find((i) => i.slug === slug) : undefined;

  if (!v2Ind && !legacyInd) {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#081B33]">404 — Không tìm thấy giải pháp ngành nghề</h1>
        <p className="text-sm text-[#667085]">
          Đường dẫn <span className="font-mono">/industries/{slug}</span> không tồn tại. Hệ thống không tự động chuyển sang ngành khác.
        </p>
        <Link
          to="/industries"
          className="inline-block px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md"
        >
          Xem tất cả 25 ngành nghề
        </Link>
      </div>
    );
  }

  if (v2Ind) {
    const recommended = db.products.filter((p) => v2Ind.recommendedProductIds.includes(p.id)).slice(0, 4);
    const linkedEcosystem = INTEGRATION_REGISTRY.filter((e) => v2Ind.linkedEcosystemSlugs.includes(e.slug));
    return (
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div>
          <Link to="/industries" className="text-xs text-[#155EEF] hover:underline">← Tất cả 25 ngành nghề</Link>
          <p className="text-xs font-mono text-[#667085] mt-3">{v2Ind.code} · {v2Ind.group}</p>
          <h1 className="text-3xl font-bold text-[#081B33] mt-1">Giải pháp cho ngành {v2Ind.name}</h1>
          <p className="text-base text-[#344054] mt-2 max-w-2xl">{v2Ind.summary}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
            <h2 className="text-base font-bold text-[#101828] mb-3">Vấn đề thường gặp</h2>
            <ul className="space-y-2 text-sm text-[#344054]">
              {v2Ind.painPoints.map((p) => <li key={p}>• {p}</li>)}
            </ul>
          </div>
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
            <h2 className="text-base font-bold text-[#101828] mb-3">Hạng mục giải pháp đề xuất</h2>
            <ul className="space-y-2 text-sm text-[#344054]">
              {v2Ind.recommendedModules.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#F7F9FC] border border-[#E4E7EC] rounded-lg p-5">
            <p className="text-xs font-semibold text-[#155EEF]">Giai đoạn 1 — Khởi tạo nền tảng</p>
            <p className="text-sm text-[#081B33] mt-1.5">{v2Ind.phase1Scope}</p>
          </div>
          <div className="bg-[#F7F9FC] border border-[#E4E7EC] rounded-lg p-5">
            <p className="text-xs font-semibold text-[#00B8A9]">Giai đoạn 2 — Mở rộng &amp; Tự động hóa</p>
            <p className="text-sm text-[#081B33] mt-1.5">{v2Ind.phase2Scope}</p>
          </div>
        </div>

        <div className="bg-[#081B33] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <p className="text-xs text-[#00B8A9] font-semibold">Chính sách báo giá minh bạch</p>
            <p className="text-sm text-slate-200 mt-1.5 max-w-xl">{v2Ind.pricingNote}</p>
          </div>
          <Link to="/solution-builder" className="px-5 py-2.5 text-sm font-semibold text-[#081B33] bg-[#00B8A9] hover:bg-teal-300 rounded-md whitespace-nowrap">
            Tùy biến cấu hình
          </Link>
        </div>

        {linkedEcosystem.length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-[#101828] mb-3">Sản phẩm Hệ sinh thái liên quan</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {linkedEcosystem.map((eco) => (
                <Link key={eco.id} to={`/ecosystem/${eco.slug}`} className="bg-white border border-[#E4E7EC] rounded-lg p-4 hover:border-[#155EEF]">
                  <p className="text-[11px] font-mono text-[#667085]">{eco.status}</p>
                  <p className="text-sm font-bold text-[#081B33] mt-1">{eco.name}</p>
                  <p className="text-xs text-[#667085] mt-1 line-clamp-2">{eco.summary}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {recommended.length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-[#101828] mb-4">Dịch vụ NEXO ONE phù hợp</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recommended.map((p) => {
                const cat = db.categories.find((c) => c.id === p.categoryId);
                return (
                  <Link key={p.id} to={`/services/${cat?.slug || 'all'}/${p.slug}`} className="bg-white border border-[#E4E7EC] rounded-lg p-4 hover:border-[#155EEF]">
                    <p className="text-xs text-[#667085]">{p.subcategory}</p>
                    <p className="text-sm font-semibold text-[#101828] mt-1">{p.name}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <SmartInterlinkSection
          contextText={`${v2Ind.name} ${v2Ind.group} ${v2Ind.summary} ${v2Ind.recommendedModules.join(' ')}`}
        />
      </div>
    );
  }

  const ind = legacyInd!;
  const recommended = db.products.filter((p) => ind.recommendedProductCodes.includes(p.id)).slice(0, 4);

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <Link to="/industries" className="text-xs text-[#155EEF] hover:underline">← Tất cả 25 ngành nghề</Link>
        <h1 className="text-3xl font-bold text-[#081B33] mt-3">Giải pháp cho ngành {ind.name}</h1>
        <p className="text-base text-[#344054] mt-2 max-w-2xl">{ind.summary}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
          <h2 className="text-base font-bold text-[#101828] mb-3">Vấn đề thường gặp</h2>
          <ul className="space-y-2 text-sm text-[#344054]">
            {ind.painPoints.map((p) => <li key={p}>• {p}</li>)}
          </ul>
        </div>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-6">
          <h2 className="text-base font-bold text-[#101828] mb-3">Giải pháp NEXO ONE đề xuất</h2>
          <ul className="space-y-2 text-sm text-[#344054]">
            {ind.recommendedSolutions.map((s) => (
              <li key={s} className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="bg-[#081B33] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <p className="text-xs text-[#00B8A9] font-semibold">Gói ngân sách tham khảo (Demo)</p>
          <p className="text-xl font-bold font-mono mt-1">
            Khởi tạo: {ind.sampleSetupBudget} · Định kỳ: {ind.sampleMonthlyBudget}/tháng
          </p>
          <p className="text-xs text-slate-300 mt-1.5">{ind.caseStudyTitle}: {ind.caseStudyOutcome}</p>
        </div>
        <Link to="/solution-builder" className="px-5 py-2.5 text-sm font-semibold text-[#081B33] bg-[#00B8A9] hover:bg-teal-300 rounded-md whitespace-nowrap">
          Tùy biến ngay
        </Link>
      </div>

      {recommended.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-[#101828] mb-4">Sản phẩm &amp; Dịch vụ phù hợp</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recommended.map((p) => {
              const cat = db.categories.find((c) => c.id === p.categoryId);
              return (
                <Link key={p.id} to={`/services/${cat?.slug || 'all'}/${p.slug}`} className="bg-white border border-[#E4E7EC] rounded-lg p-4 hover:border-[#155EEF]">
                  <p className="text-xs text-[#667085]">{p.subcategory}</p>
                  <p className="text-sm font-semibold text-[#101828] mt-1">{p.name}</p>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <SmartInterlinkSection
        contextText={`${ind.name} ${ind.summary} ${ind.recommendedSolutions.join(' ')}`}
      />
    </div>
  );
};

export const SolutionsPage: React.FC = () => {
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#081B33]">Giải pháp Toàn diện NEXO ONE</h1>
        <p className="text-sm text-[#667085] mt-1.5">Kết nối trọn vẹn hành trình từ khởi tạo thương hiệu, vận hành doanh nghiệp đến tăng trưởng và tự động hóa.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {[
          { title: 'Xây dựng nền tảng số', desc: 'Tên miền, Hosting NVMe, SSL, Email doanh nghiệp và Website chuẩn SEO.', to: '/services/domain-hosting' },
          { title: 'Quản trị doanh nghiệp (ERP)', desc: 'NEXO ERP, CRM, HRM, Kế toán, Kho và POS đa chi nhánh.', to: '/services/erp-business-solutions' },
          { title: 'Tăng trưởng & Marketing', desc: 'Phòng Marketing thuê ngoài, SEO, Ads đa kênh và Content Calendar.', to: '/services/digital-marketing' },
          { title: 'AI & Tự động hóa', desc: 'AI Chatbot, AI Sales Assistant và tự động hóa quy trình bằng n8n.', to: '/services/ai-automation' },
          { title: 'Giải pháp theo 25 ngành', desc: 'Lộ trình đóng gói sẵn cho F&B, Cà phê, Bán lẻ, BĐS, Sản xuất...', to: '/industries' },
          { title: 'Tự cấu hình & Báo giá', desc: 'Dùng AI Solution Advisor V2 hoặc Solution Builder 8 bước.', to: '/solution-builder' },
        ].map((item, i) => (
          <Link key={item.title} to={item.to} className="bg-white border border-[#E4E7EC] rounded-lg p-6 hover:border-[#155EEF] transition-colors flex flex-col justify-between">
            <div>
              <span className="text-xs font-mono text-[#155EEF]">0{i + 1}.</span>
              <h2 className="text-lg font-bold text-[#081B33] mt-2">{item.title}</h2>
              <p className="text-sm text-[#667085] mt-1.5">{item.desc}</p>
            </div>
            <p className="text-xs font-semibold text-[#155EEF] mt-5 inline-flex items-center gap-1">Khám phá <ArrowRight className="w-3.5 h-3.5" /></p>
          </Link>
        ))}
      </div>
    </div>
  );
};
