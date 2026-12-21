import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Check, ExternalLink } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { StatusText } from '../../components/common/StatusText';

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
  const items = statusFilter === 'ALL'
    ? db.ecosystemProducts
    : db.ecosystemProducts.filter((e) => e.productStatus === statusFilter);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#081B33]">Hệ sinh thái NEXO ONE</h1>
          <p className="text-sm text-[#667085] mt-1.5 max-w-2xl">
            NEXO ONE là dự án độc lập, đóng vai trò phân phối, tư vấn, triển khai và chăm sóc khách hàng. Các sản phẩm liên kết được thiết kế kết nối qua Integration Layer độc lập và hiển thị trung thực trạng thái tích hợp.
          </p>
        </div>
        <div className="flex flex-wrap gap-1 p-1 bg-white border border-[#E4E7EC] rounded-lg self-start">
          {['ALL', 'Active', 'Beta', 'Coming Soon', 'Planned'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${statusFilter === st ? 'bg-[#081B33] text-white' : 'text-[#344054]'}`}
            >
              {st === 'ALL' ? 'Tất cả' : st}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((eco) => (
          <div key={eco.id} className="bg-white border border-[#E4E7EC] rounded-lg p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#667085]">{eco.code}</span>
                <StatusText status={eco.productStatus} />
              </div>
              <h2 className="text-xl font-bold text-[#081B33] mt-2">{eco.name}</h2>
              <p className="text-xs font-medium text-[#155EEF] mt-0.5">{eco.category} · {eco.market}</p>
              <p className="text-sm text-[#344054] mt-3 leading-relaxed">{eco.description}</p>
              <div className="mt-4 pt-3 border-t border-[#E4E7EC] space-y-1.5 text-xs text-[#344054]">
                <p><strong>Đối tượng:</strong> {eco.targetAudience}</p>
                <p><strong>Kết nối API:</strong> {eco.apiConfigured ? 'Đã cấu hình' : 'Chưa cấu hình (Integration Ready)'}</p>
                <p><strong>SSO Readiness:</strong> {eco.ssoReady ? 'Sẵn sàng' : 'Chưa kích hoạt'}</p>
                <p><strong>Giá dự kiến:</strong> {eco.pricingSummary}</p>
              </div>
              <ul className="mt-4 space-y-1.5 text-xs text-[#344054]">
                {eco.features.map((f) => (
                  <li key={f} className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#00B8A9] shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-5 pt-4 border-t border-[#E4E7EC] flex items-center justify-between gap-2">
              {(() => {
                const safeUrl = getSafeHttpsUrl(eco.websiteUrl);
                if (!safeUrl) {
                  return <span className="text-[11px] text-[#667085]">Chưa có URL public</span>;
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
                to={`/quote?product=${eco.slug}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md shrink-0"
              >
                Đăng ký tư vấn <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const IndustriesPage: React.FC = () => {
  const industries = useNexoStore((s) => s.db.industries);
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#081B33]">20 Giải pháp theo Ngành nghề</h1>
        <p className="text-sm text-[#667085] mt-1.5">Bộ giải pháp thiết kế sẵn theo đặc thù vận hành, bài toán và lộ trình triển khai của từng ngành.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {industries.map((ind) => (
          <Link
            key={ind.id}
            to={`/industries/${ind.slug}`}
            className="bg-white border border-[#E4E7EC] rounded-lg p-5 hover:border-[#155EEF] transition-colors flex flex-col justify-between"
          >
            <div>
              <span className="text-xs font-mono text-[#667085]">{ind.code}</span>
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
  const ind = db.industries.find((i) => i.slug === slug) || db.industries[0];
  const recommended = db.products.filter((p) => ind.recommendedProductCodes.includes(p.id)).slice(0, 4);

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <Link to="/industries" className="text-xs text-[#155EEF] hover:underline">← Tất cả 20 ngành nghề</Link>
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
          <h2 className="text-lg font-bold text-[#101828] mb-4">Sản phẩm & Dịch vụ phù hợp</h2>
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
          { title: 'Giải pháp theo 20 ngành', desc: 'Lộ trình đóng gói sẵn cho F&B, Cà phê, Bán lẻ, BĐS, Sản xuất...', to: '/industries' },
          { title: 'Tự cấu hình & Báo giá', desc: 'Dùng AI Solution Advisor hoặc Solution Builder 8 bước.', to: '/solution-builder' },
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
