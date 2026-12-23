import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Search, CheckCircle2, ArrowRight, Code2, LogOut, ShieldCheck, UserCheck, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { useAuth } from '../../contexts/AuthContext';
import { formatDate, matchesSearch } from '../../utils/format';
import { DEMO_ROLE_LIST } from '../../config/roles';
import { contactSchema } from '../../utils/validators';
import { StatusText } from '../../components/common/StatusText';
import { CLIENT_ENV } from '../../config/env';
import { CLIENT_REFERENCE_PROJECTS } from '../../data/ecosystemV2';
import { REF_PROJECT_CLASSIFICATION, SHOWCASE_CLASSIFICATION_META } from '../../data/superstoreV31';
import { LazyImage } from '../../components/common/MotionPrimitives';
import { SmartInterlinkSection } from '../../components/common/SmartInterlinkSection';

export const SupportCenterPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const [q, setQ] = useState('');
  const filtered = db.knowledgeArticles.filter((a) => matchesSearch(`${a.title} ${a.summary} ${a.category}`, q)).slice(0, 8);

  return (
    <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="bg-[#081B33] text-white rounded-xl p-8">
        <h1 className="text-3xl font-bold">Trung tâm Hỗ trợ NEXO ONE</h1>
        <p className="text-sm text-slate-300 mt-2">Tìm tài liệu hướng dẫn, kiểm tra trạng thái hệ thống hoặc gửi Ticket hỗ trợ theo SLA.</p>
        <div className="mt-5 relative max-w-xl">
          <Search className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm hướng dẫn sử dụng..."
            className="w-full pl-10 pr-4 py-2.5 text-sm text-[#101828] bg-white rounded-md outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/account/tickets" className="bg-white border border-[#E4E7EC] rounded-lg p-5 hover:border-[#155EEF]">
          <h2 className="text-base font-bold text-[#081B33]">Gửi Ticket Hỗ trợ</h2>
          <p className="text-xs text-[#667085] mt-1">Theo dõi tiến độ SLA và trao đổi trực tiếp trong Customer Portal.</p>
        </Link>
        <Link to="/knowledge-base" className="bg-white border border-[#E4E7EC] rounded-lg p-5 hover:border-[#155EEF]">
          <h2 className="text-base font-bold text-[#081B33]">Knowledge Base ({db.knowledgeArticles.length})</h2>
          <p className="text-xs text-[#667085] mt-1">Tài liệu chi tiết từng phân hệ từ bắt đầu nhanh đến quản trị CMS.</p>
        </Link>
        <Link to="/status" className="bg-white border border-[#E4E7EC] rounded-lg p-5 hover:border-[#155EEF]">
          <h2 className="text-base font-bold text-[#081B33]">Trạng thái Hệ thống</h2>
          <p className="text-xs text-[#667085] mt-1">Minh bạch tình trạng Demo Mode và các API tích hợp.</p>
        </Link>
      </div>

      <div>
        <h2 className="text-lg font-bold text-[#101828] mb-3">Tài liệu phổ biến</h2>
        <div className="bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC]">
          {filtered.map((a) => (
            <Link key={a.id} to="/knowledge-base" className="block p-4 hover:bg-[#F7F9FC]">
              <p className="text-sm font-semibold text-[#101828]">{a.title}</p>
              <p className="text-xs text-[#667085] mt-0.5">{a.category} · {a.views} lượt xem (demo)</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export const KnowledgeBasePage: React.FC = () => {
  const articles = useNexoStore((s) => s.db.knowledgeArticles);
  const [query, setQuery] = useState('');
  const filtered = articles.filter((a) =>
    matchesSearch(`${a.title} ${a.summary} ${a.category} ${a.content}`, query)
  );
  const [selectedId, setSelectedId] = useState<string | null>(articles[0]?.id ?? null);
  const selected = filtered.find((a) => a.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#081B33]">Cơ sở tri thức (Knowledge Base)</h1>
          <p className="text-xs text-[#667085] mt-1">Tài liệu hướng dẫn tự phục vụ cho khách hàng, đối tác và đội vận hành.</p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm bài hướng dẫn (hỗ trợ không dấu)..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E4E7EC] rounded-md outline-none focus:border-[#155EEF]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-[#081B33]">Không tìm thấy bài viết phù hợp</p>
          <p className="text-xs text-[#667085]">Bạn có thể thử từ khóa khác hoặc gửi Ticket để đội kỹ thuật hỗ trợ trực tiếp.</p>
          <Link to="/account/tickets" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
            Gửi Ticket Hỗ trợ <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC] max-h-[600px] overflow-y-auto">
            {filtered.map((a) => (
              <button
                key={a.id}
                onClick={() => setSelectedId(a.id)}
                className={`w-full text-left p-3.5 text-xs ${selected?.id === a.id ? 'bg-[#EFF5FF] text-[#155EEF] font-semibold' : 'hover:bg-[#F7F9FC]'}`}
              >
                <p>{a.title}</p>
                <p className="text-[11px] text-[#667085] mt-0.5">{a.category}</p>
              </button>
            ))}
          </div>
          {selected && (
            <div className="lg:col-span-8 space-y-5">
              <article className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
                <div>
                  <p className="text-xs text-[#155EEF] font-semibold">{selected.category}</p>
                  <h2 className="text-xl font-bold text-[#081B33] mt-1">{selected.title}</h2>
                </div>
                <p className="text-sm text-[#344054] whitespace-pre-line leading-relaxed">{selected.content}</p>
                <div className="pt-4 border-t border-[#E4E7EC] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-[#667085]">Chưa giải quyết được vấn đề?</span>
                  <Link to="/account/tickets" className="text-[#155EEF] font-semibold hover:underline">
                    Mở Ticket hỗ trợ →
                  </Link>
                </div>
              </article>

              <SmartInterlinkSection
                contextText={`${selected.title} ${selected.category} ${selected.summary}`}
                compact
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const StatusPage: React.FC = () => {
  const integrations = useNexoStore((s) => s.db.integrations);
  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#081B33]">Trạng thái Hệ thống ({CLIENT_ENV.version})</h1>
        <p className="text-sm text-[#667085] mt-1.5">Hiển thị trung thực tình trạng chạy cục bộ và mức độ sẵn sàng của các tích hợp bên thứ ba.</p>
      </div>
      <div className="bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC]">
        <div className="p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-[#101828]">NEXO ONE Web Application & Demo Repository</p>
            <p className="text-xs text-[#667085]">Lưu trữ localStorage trên trình duyệt của bạn (Demo Mode)</p>
          </div>
          <StatusText status="Active" label={CLIENT_ENV.isDemo ? 'Hoạt động (Demo)' : 'Hoạt động (Pre-Commercial)'} />
        </div>
        {integrations.slice(0, 8).map((it) => (
          <div key={it.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#101828]">{it.name}</p>
              <p className="text-xs text-[#667085]">{it.description}</p>
            </div>
            <StatusText status="Planned" label={it.connectionStatus} />
          </div>
        ))}
      </div>
    </div>
  );
};

export const DevelopersPage: React.FC = () => (
  <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-10 space-y-6">
    <div className="flex items-center gap-2 text-[#155EEF] text-xs font-semibold">
      <Code2 className="w-4 h-4" /> Developer Center
    </div>
    <h1 className="text-3xl font-bold text-[#081B33]">Kiến trúc Tích hợp & API Readiness</h1>
    <p className="text-sm text-[#344054] leading-relaxed">
      NEXO ONE tách biệt hoàn toàn UI, Business Logic, Pricing Engine và Repository Layer. Xem tài liệu chi tiết trong thư mục <code className="font-mono text-xs bg-white px-1.5 py-0.5 border border-[#E4E7EC] rounded">database/migrations/</code> và <code className="font-mono text-xs bg-white px-1.5 py-0.5 border border-[#E4E7EC] rounded">docs/</code>.
    </p>
    <div className="bg-[#081B33] text-slate-200 rounded-lg p-5 font-mono text-xs overflow-x-auto leading-relaxed">
{`// Adapter Contract (src/repositories/adapters.ts)
export interface PaymentProviderAdapter {
  mode: 'demo' | 'production';
  processPayment(params: {
    orderCode: string;
    amountVnd: number;
    method: string;
  }): Promise<{ status: 'success' | 'failed' | 'pending' | 'cancelled'; reference: string }>;
}

// Ecosystem API Endpoints (Future Production Contract)
GET  /api/v1/ecosystem/products
POST /api/v1/webhooks/payments/payos
POST /api/v1/integrations/nexo-erp/sync`}
    </div>
  </div>
);

const NEXO_INSIGHTS_CATEGORIES = [
  'Tất cả',
  'Chuyển đổi số',
  'Domain & DNS',
  'Cloud & Hosting',
  'Website & UX',
  'E-commerce',
  'ERP & Vận hành',
  'CRM & Sales',
  'HRM & Nhân sự',
  'POS & Bán lẻ',
  'Marketing & SEO',
  'AI & Automation',
  'An toàn thông tin',
  'Pháp lý & Thuế',
  'Tài chính doanh nghiệp',
  'Quản trị dữ liệu',
  'Đối tác & Affiliate',
  'Case Study',
  'Hướng dẫn kỹ thuật',
  'Cập nhật NEXO ONE',
  'Góc nhìn lãnh đạo',
];

function isPublicBlogPost(p: { status?: string; visibility?: string; archived?: boolean }): boolean {
  if (p.archived) return false;
  if (p.status && p.status.toUpperCase() !== 'PUBLISHED' && p.status.toLowerCase() !== 'published') return false;
  if (p.visibility && p.visibility.toLowerCase() === 'private') return false;
  return true;
}

export const BlogPage: React.FC = () => {
  const rawPosts = useNexoStore((s) => s.db.blogPosts);
  const [category, setCategory] = useState('Tất cả');
  const [query, setQuery] = useState('');

  const posts = rawPosts.filter((p) => {
    if (!isPublicBlogPost(p as { status?: string; visibility?: string; archived?: boolean })) return false;
    if (category !== 'Tất cả' && !matchesSearch(p.category, category)) return false;
    if (query.trim() && !matchesSearch(`${p.title} ${p.excerpt} ${p.category}`, query)) return false;
    return true;
  });

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#155EEF]">NEXO Insights</p>
          <h1 className="text-3xl font-bold text-[#081B33] mt-1">Blog &amp; Góc nhìn Công nghệ</h1>
          <p className="text-xs text-[#667085] mt-1">20 chuyên mục tri thức chuyển đổi số, hạ tầng số, tự động hóa và quản trị doanh nghiệp.</p>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm bài viết..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E4E7EC] rounded-md outline-none focus:border-[#155EEF]"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {NEXO_INSIGHTS_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors ${
              category === cat
                ? 'bg-[#081B33] text-white border-[#081B33]'
                : 'bg-white text-[#344054] border-[#E4E7EC] hover:border-[#155EEF]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {posts.length === 0 ? (
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#081B33]">Chưa có bài viết đã xuất bản trong chuyên mục này</p>
          <p className="text-xs text-[#667085]">Chọn chuyên mục khác hoặc xóa bộ lọc tìm kiếm để xem các bài viết hiện có.</p>
          <button
            type="button"
            onClick={() => { setCategory('Tất cả'); setQuery(''); }}
            className="mt-2 px-3 py-1.5 text-xs font-semibold text-[#155EEF] bg-[#EFF5FF] rounded-md"
          >
            Xem tất cả bài viết
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {posts.map((p) => (
            <Link key={p.id} to={`/blog/${p.slug}`} className="bg-white border border-[#E4E7EC] rounded-lg p-5 hover:border-[#155EEF] transition-colors">
              <p className="text-xs text-[#667085]">{p.category} · {p.readTime} · {formatDate(p.publishedAt)}</p>
              <h2 className="text-base font-bold text-[#081B33] mt-2 leading-snug">{p.title}</h2>
              <p className="text-xs text-[#667085] mt-2">{p.excerpt}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export const BlogDetailPage: React.FC = () => {
  const { slug } = useParams();
  const posts = useNexoStore((s) => s.db.blogPosts);
  const matched = slug
    ? posts.find((p) => p.slug === slug && isPublicBlogPost(p as { status?: string; visibility?: string; archived?: boolean }))
    : undefined;

  if (!matched) {
    return (
      <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <p className="text-xs font-mono font-semibold text-[#DC2626]">404 · NOT FOUND</p>
        <h1 className="text-2xl font-bold text-[#081B33]">Không tìm thấy bài viết</h1>
        <p className="text-sm text-[#667085]">
          Bài viết bạn yêu cầu không tồn tại, đã được lưu trữ hoặc chưa được xuất bản công khai.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to="/blog" className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
            Quay lại Blog
          </Link>
          <Link to="/services" className="px-4 py-2 text-xs font-semibold text-[#081B33] bg-white border border-[#E4E7EC] rounded-md">
            Xem dịch vụ
          </Link>
          <Link to="/contact" className="px-4 py-2 text-xs font-semibold text-[#155EEF] hover:underline">
            Liên hệ hỗ trợ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <article className="space-y-4">
        <Link to="/blog" className="text-xs text-[#155EEF] hover:underline">← Quay lại Blog</Link>
        <p className="text-xs text-[#667085]">{matched.category} · {matched.author} · {formatDate(matched.publishedAt)}</p>
        <h1 className="text-3xl font-bold text-[#081B33] leading-tight">{matched.title}</h1>
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 text-sm text-[#344054] whitespace-pre-line leading-relaxed">
          {matched.content}
        </div>
      </article>

      <SmartInterlinkSection
        contextText={`${matched.title} ${matched.category} ${matched.excerpt}`}
        excludeBlogSlug={matched.slug}
      />
    </div>
  );
};

export const PortfolioPage: React.FC = () => {
  const allPortfolio = useNexoStore((s) => s.db.portfolioItems);
  const [industryFilter, setIndustryFilter] = useState('Tất cả');

  const demoItems = allPortfolio.filter((pt) => pt.isDemo);
  const industryGroups = ['Tất cả', ...Array.from(new Set(CLIENT_REFERENCE_PROJECTS.map((p) => p.industryGroup)))];
  const visibleRefs =
    industryFilter === 'Tất cả'
      ? CLIENT_REFERENCE_PROJECTS
      : CLIENT_REFERENCE_PROJECTS.filter((p) => p.industryGroup === industryFilter);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#155EEF]">Portfolio &amp; Dự án tham khảo</p>
        <h1 className="text-3xl font-bold text-[#081B33]">Dự án triển khai cho khách hàng &amp; Hệ sinh thái</h1>
        <p className="text-sm text-[#667085] max-w-2xl">
          Các website &amp; nền tảng thực tế đã triển khai theo từng ngành nghề, tách biệt rõ với kịch bản minh họa mẫu (DEMO).
        </p>
      </div>

      {/* SOCIVI Ecosystem Product Highlight */}
      <section className="bg-[#081B33] text-white rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch border border-[#081B33]">
        <div className="lg:col-span-5 relative bg-[#101C35]">
          <LazyImage
            src="/images/showcases/socivi.jpg"
            alt="SOCIVI — AI Social Automation OS"
            referrerPolicy="no-referrer"
            wrapperClassName="w-full h-full aspect-[16/9] lg:aspect-auto"
            className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.03]"
          />
        </div>
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#00B8A9]">Sản phẩm trong Hệ sinh thái · AI Social Automation OS</p>
              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-200 border border-blue-400/30">
                {SHOWCASE_CLASSIFICATION_META.INTERNAL_PRODUCT.label}
              </span>
            </div>
            <h2 className="text-2xl font-bold">SOCIVI — Create. Automate. Publish. Convert.</h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Studio Nội dung AI (1 Brief → 6 định dạng đa kênh), Voice AI song ngữ Việt–Anh, lịch đăng Fanpage/TikTok/Zalo, CRM/Sổ đơn và báo cáo ROI.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/ecosystem/socivi"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-white text-[#081B33] rounded-md hover:bg-slate-100"
            >
              Hồ sơ sản phẩm <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <a
              href="https://socivi.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#155EEF] text-white rounded-md hover:bg-[#2970FF]"
            >
              Mở socivi.vercel.app <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* Real Client Reference Projects Grouped by Industry */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#081B33]">Dự án tham khảo theo ngành nghề ({CLIENT_REFERENCE_PROJECTS.length})</h2>
            <p className="text-xs text-[#667085] mt-1">Thông tin mô tả được kiểm tra trực tiếp từ từng website đang hoạt động.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {industryGroups.map((ind) => (
              <button
                key={ind}
                type="button"
                onClick={() => setIndustryFilter(ind)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                  industryFilter === ind
                    ? 'bg-[#081B33] text-white border-[#081B33]'
                    : 'bg-white text-[#344054] border-[#E4E7EC] hover:border-[#155EEF]'
                }`}
              >
                {ind}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleRefs.map((ref) => (
            <article key={ref.id} className="group bg-white border border-[#E4E7EC] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#155EEF] transition-colors shadow-[0_1px_2px_rgba(8,27,51,0.04)]">
              <div>
                {ref.thumbnailUrl && (
                  <a
                    href={ref.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block relative aspect-[16/9] bg-[#F7F9FC] border-b border-[#E4E7EC] overflow-hidden"
                    aria-label={`Mở website ${ref.name}`}
                  >
                    <LazyImage
                      src={ref.thumbnailUrl}
                      alt={`${ref.name} — ${ref.industryGroup}`}
                      referrerPolicy="no-referrer"
                      wrapperClassName="w-full h-full"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </a>
                )}
                <div className="p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#155EEF]">{ref.industryGroup}</span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border ${
                          SHOWCASE_CLASSIFICATION_META[REF_PROJECT_CLASSIFICATION[ref.id] || 'CLIENT_PROJECT'].badgeClass
                        }`}
                      >
                        {SHOWCASE_CLASSIFICATION_META[REF_PROJECT_CLASSIFICATION[ref.id] || 'CLIENT_PROJECT'].label}
                      </span>
                      <span className="text-[11px] font-mono text-[#667085]">{ref.code} · {ref.year}</span>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#081B33]">{ref.name}</h3>
                    <p className="text-xs text-[#667085] mt-0.5">{ref.client} · <em>&ldquo;{ref.tagline}&rdquo;</em></p>
                  </div>
                  <p className="text-xs text-[#344054] leading-relaxed">{ref.summary}</p>
                  <ul className="space-y-1.5 text-xs text-[#344054]">
                    {ref.highlights.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#00B8A9] shrink-0 mt-0.5" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {ref.servicesUsed.map((s) => (
                      <span key={s} className="text-[11px] text-[#475467] bg-[#F7F9FC] border border-[#E4E7EC] px-2 py-0.5 rounded">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-[#E4E7EC] flex flex-wrap items-center justify-between gap-3 bg-[#F7F9FC]/40">
                <a
                  href={ref.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#155EEF] hover:underline"
                >
                  Xem website thực tế <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <Link
                  to={`/quote?product=${encodeURIComponent(ref.slug)}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
                >
                  Tư vấn dự án tương tự <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Existing Demo Case Studies */}
      {demoItems.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-[#E4E7EC]">
          <div>
            <h2 className="text-xl font-bold text-[#081B33]">Kịch bản triển khai minh họa (DEMO)</h2>
            <p className="text-xs text-[#667085] mt-1">Các kịch bản bên dưới là ví dụ mẫu có gắn nhãn DEMO để minh họa quy trình giải pháp.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {demoItems.map((pt) => (
              <div key={pt.id} className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-3">
                <p className="text-xs text-[#667085]">{pt.industry} · {pt.year} · DEMO</p>
                <h3 className="text-base font-bold text-[#081B33]">{pt.title}</h3>
                <p className="text-xs text-[#155EEF] font-medium">{pt.client}</p>
                <p className="text-xs text-[#344054]"><strong>Bài toán:</strong> {pt.challenge}</p>
                <p className="text-xs text-[#344054]"><strong>Giải pháp:</strong> {pt.solution}</p>
                <p className="text-xs text-[#16A34A] font-medium">{pt.outcome}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <SmartInterlinkSection
        contextText={`website thuong hieu ${industryFilter === 'Tất cả' ? 'doanh nghiep ban le cafe f&b' : industryFilter} erp marketing`}
      />
    </div>
  );
};

export const PartnersPublicPage: React.FC = () => {
  const registerPartner = useNexoStore((s) => s.registerPartner);
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [type, setType] = useState<'Affiliate' | 'Reseller' | 'Agency' | 'Freelancer'>('Affiliate');

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@')) return;
    registerPartner({ name, email, partnerType: type });
    navigate('/partner');
  };

  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 space-y-4">
        <h1 className="text-3xl font-bold text-[#081B33]">Chương trình Đối tác &amp; Affiliate</h1>
        <p className="text-sm text-[#344054] leading-relaxed">
          Mở rộng doanh thu cùng hệ sinh thái NEXO ONE. Minh bạch link giới thiệu, theo dõi đơn hàng, quy tắc tính hoa hồng chống trùng lặp (idempotent) và yêu cầu đối soát ngay trên Partner Portal.
        </p>
        <div className="grid grid-cols-2 gap-3 text-xs pt-2">
          {['Affiliate / CTV (10% demo)', 'Silver Reseller', 'Gold Agency', 'Platinum / Strategic'].map((lvl) => (
            <div key={lvl} className="bg-white border border-[#E4E7EC] rounded-lg p-4 font-semibold text-[#081B33]">
              <CheckCircle2 className="w-4 h-4 text-[#00B8A9] mb-2" />
              {lvl}
            </div>
          ))}
        </div>
      </div>
      <form onSubmit={onSubmit} className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4 text-sm">
        <h2 className="text-lg font-bold text-[#081B33]">Đăng ký Đối tác (Demo)</h2>
        <div><label className="text-xs font-semibold">Tên cá nhân / Agency</label><input required value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md" /></div>
        <div><label className="text-xs font-semibold">Email liên hệ</label><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md" /></div>
        <div>
          <label className="text-xs font-semibold">Loại hình hợp tác</label>
          <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md bg-white">
            <option value="Affiliate">Affiliate / Giới thiệu</option>
            <option value="Reseller">Đại lý bán lại (Reseller)</option>
            <option value="Agency">Agency triển khai</option>
            <option value="Freelancer">Freelancer</option>
          </select>
        </div>
        <button type="submit" className="w-full py-2.5 text-sm font-semibold text-white bg-[#155EEF] rounded-md">
          Đăng ký & Nhận mã giới thiệu
        </button>
      </form>
    </div>
  );
};

export const PromotionsPage: React.FC = () => {
  const promotions = useNexoStore((s) => s.db.promotions);
  const addToast = useNexoStore((s) => s.addToast);
  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-[#081B33]">Chương trình Khuyến mãi (Demo)</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {promotions.map((p) => (
          <div key={p.id} className="bg-white border border-[#E4E7EC] rounded-lg p-6 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs text-[#667085]">{p.categoryTarget} · {p.startDate} – {p.endDate}</p>
              <h2 className="text-lg font-bold text-[#081B33] mt-1">{p.title}</h2>
              <p className="text-sm text-[#344054] mt-1.5">{p.description}</p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[#E4E7EC]">
              <span className="font-mono font-bold text-[#155EEF]">{p.couponCode}</span>
              <button
                onClick={() => { navigator.clipboard?.writeText(p.couponCode).catch(() => {}); addToast({ type: 'success', title: `Đã sao chép mã ${p.couponCode}` }); }}
                className="text-xs font-semibold text-[#081B33] hover:text-[#155EEF]"
              >
                Sao chép mã
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const [params] = useSearchParams();
  const db = useNexoStore((s) => s.db);
  const createLead = useNexoStore((s) => s.createLead);

  const resolvePrefill = () => {
    const domain = params.get('domain');
    if (domain) {
      return {
        subject: `Tư vấn tên miền ${domain}`,
        message: `Tôi muốn được tư vấn hỗ trợ chuyển về / hỏi mua lại tên miền ${domain}.`,
      };
    }
    const slug = params.get('product') || params.get('service');
    if (slug) {
      const eco = db.ecosystemProducts.find((e) => e.slug === slug || e.id === slug);
      if (eco) {
        return {
          subject: `Tư vấn sản phẩm ${eco.name} (${eco.code})`,
          message: `Tôi quan tâm đến giải pháp ${eco.name} và muốn được tư vấn chi tiết.`,
        };
      }
      const prod = db.products.find((p) => p.slug === slug || p.id === slug);
      if (prod) {
        return {
          subject: `Tư vấn dịch vụ ${prod.name}`,
          message: `Tôi quan tâm đến dịch vụ ${prod.name} (${prod.code}) và muốn được tư vấn triển khai.`,
        };
      }
    }
    return { subject: '', message: '' };
  };

  const prefill = resolvePrefill();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    company: '',
    subject: prefill.subject,
    message: prefill.message,
  });
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const [leadCode, setLeadCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  useEffect(() => {
    const next = resolvePrefill();
    if (next.subject) {
      setForm((prev) => ({
        ...prev,
        subject: next.subject,
        message: prev.message || next.message,
      }));
    }
  }, [params]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = contactSchema.safeParse(form);
    if (!res.success) {
      setErr(res.error.issues[0]?.message || 'Thông tin chưa hợp lệ');
      return;
    }
    setErr('');
    setSubmitting(true);
    try {
      const resp = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, website: honeypot }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        leadCode?: string;
        persisted?: boolean;
        data?: { leadCode?: string; persisted?: boolean };
        message?: string;
        error?: string;
      };
      const code = data.data?.leadCode || data.leadCode;
      const persisted = data.data?.persisted === true || data.persisted === true;

      if (!CLIENT_ENV.isDemo) {
        if (!resp.ok || !data.ok || !persisted) {
          setErr(
            data.message ||
              data.error ||
              'Hệ thống chưa xác nhận lưu yêu cầu liên hệ vào cơ sở dữ liệu. Vui lòng thử lại sau.'
          );
          return;
        }
        if (code) setLeadCode(code);
        setDone(true);
        return;
      }

      if (code) setLeadCode(code);
    } catch {
      if (!CLIENT_ENV.isDemo) {
        setErr('Không thể kết nối máy chủ tiếp nhận liên hệ. Vui lòng thử lại sau.');
        return;
      }
    } finally {
      setSubmitting(false);
    }
    createLead({
      name: form.fullName,
      companyName: form.company || 'Khách hàng liên hệ',
      email: form.email,
      phone: form.phone,
      interest: form.subject,
      source: 'Contact Form',
      estimatedValue: 10000000,
    });
    setDone(true);
  };

  return (
    <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-[#081B33]">Liên hệ Tư vấn</h1>
      {done ? (
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-[#16A34A] mx-auto" />
          <p className="text-base font-bold text-[#081B33]">Đã tiếp nhận yêu cầu liên hệ</p>
          {leadCode && <p className="text-xs font-mono font-semibold text-[#155EEF]">Mã tiếp nhận: {leadCode}</p>}
          <p className="text-xs text-[#667085]">Đội ngũ NEXO ONE sẽ phản hồi qua email hoặc số điện thoại bạn cung cấp.</p>
          <Link to="/" className="inline-block px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">Quay về trang chủ</Link>
        </div>
      ) : (
        <form onSubmit={(e) => { void onSubmit(e); }} className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4 text-sm">
          <input type="text" name="website" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          {err && <p className="p-3 bg-red-50 text-[#DC2626] text-xs rounded-md">{err}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input placeholder="Họ tên *" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
            <input placeholder="Email *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
            <input placeholder="Số điện thoại *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
            <input placeholder="Công ty / Tổ chức" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
          </div>
          <input placeholder="Chủ đề quan tâm *" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full px-3 py-2 border border-[#E4E7EC] rounded-md" />
          <textarea rows={4} placeholder="Nội dung cần tư vấn *" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full px-3 py-2 border border-[#E4E7EC] rounded-md" />
          <button type="submit" disabled={submitting} className="px-5 py-2.5 text-sm font-semibold text-white bg-[#155EEF] rounded-md disabled:opacity-60">
            {submitting ? 'Đang gửi...' : 'Gửi yêu cầu'}
          </button>
        </form>
      )}
    </div>
  );
};

export const AuthDemoPage: React.FC<{ mode: 'login' | 'register' | 'forgot' }> = ({ mode }) => {
  const setActiveRole = useNexoStore((s) => s.setActiveRole);
  const navigate = useNavigate();
  const {
    authLoading,
    authError,
    authNotice,
    clearAuthError,
    clearAuthNotice,
    member,
    isSuperAdmin,
    facebookStatus,
    signInWithGoogle,
    signInWithFacebook,
    signInWithEmail,
    signUpWithEmail,
    sendResetPassword,
    resendEmailVerification,
    updateMemberDetails,
    signOutAll,
  } = useAuth();

  const [demoOpen, setDemoOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');

  useEffect(() => {
    if (member) {
      setDisplayName(member.displayName);
      setPhone(member.phone);
      setCompanyName(member.companyName);
    }
  }, [member]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateMemberDetails({ displayName, phone, companyName });
    } finally {
      setSaving(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'forgot') {
      await sendResetPassword(emailInput);
      return;
    }
    if (mode === 'register') {
      await signUpWithEmail(emailInput, passwordInput, fullNameInput);
      return;
    }
    await signInWithEmail(emailInput, passwordInput);
  };

  return (
    <div className="max-w-[580px] mx-auto px-4 py-12">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 sm:p-8 space-y-6">
        <div>
          <p className="text-xs font-semibold text-[#155EEF]">Tài khoản thành viên NEXO ONE</p>
          <h1 className="text-2xl font-bold text-[#081B33] mt-1">
            {member
              ? 'Hồ sơ thành viên đã đăng nhập'
              : mode === 'register'
                ? 'Đăng ký thành viên mới'
                : mode === 'forgot'
                  ? 'Khôi phục mật khẩu'
                  : 'Đăng nhập NEXO ONE'}
          </h1>
          <p className="text-xs text-[#667085] mt-1.5 leading-relaxed">
            {mode === 'forgot'
              ? 'Nhập địa chỉ email đã đăng ký để nhận liên kết đặt lại mật khẩu từ Firebase Auth.'
              : 'Đăng nhập an toàn bằng Email/Mật khẩu, Google ID (Firebase Auth) hoặc Facebook OAuth khi đã cấu hình.'}
          </p>
        </div>

        {authError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md flex items-start justify-between gap-3">
            <p className="text-xs text-[#DC2626] leading-relaxed">{authError}</p>
            <button type="button" onClick={clearAuthError} className="text-xs font-semibold text-[#DC2626] shrink-0">
              Đóng
            </button>
          </div>
        )}

        {authNotice && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md flex items-start justify-between gap-3">
            <p className="text-xs text-[#16A34A] leading-relaxed">{authNotice}</p>
            <button type="button" onClick={clearAuthNotice} className="text-xs font-semibold text-[#16A34A] shrink-0">
              Đóng
            </button>
          </div>
        )}

        {member ? (
          <div className="space-y-5">
            {!member.emailVerified && member.provider === 'password' && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-md flex flex-wrap items-center justify-between gap-2 text-xs text-[#92400E]">
                <span>Email tài khoản chưa được xác thực. Vui lòng kiểm tra hộp thư của bạn.</span>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => { void resendEmailVerification(); }}
                  className="font-semibold underline whitespace-nowrap"
                >
                  Gửi lại email xác thực
                </button>
              </div>
            )}

            <div className="flex items-center gap-4 p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-lg">
              {member.photoURL ? (
                <img
                  src={member.photoURL}
                  alt={member.displayName}
                  className="w-12 h-12 rounded-full object-cover border border-[#E4E7EC]"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#155EEF] text-white flex items-center justify-center font-bold text-base">
                  {member.displayName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#081B33] truncate">{member.displayName}</p>
                <p className="text-xs text-[#667085] truncate">{member.email || 'Chưa chia sẻ email công khai'}</p>
                <p className="text-[11px] font-semibold mt-1 inline-flex items-center gap-1.5 text-[#155EEF]">
                  {isSuperAdmin ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 text-[#16A34A]" />
                      <span className="text-[#16A34A]">Super Admin · Toàn quyền hệ thống</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>
                        Xác thực qua{' '}
                        {member.provider === 'google'
                          ? 'Google ID'
                          : member.provider === 'facebook'
                            ? 'Facebook ID'
                            : 'Email / Mật khẩu'}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <form onSubmit={(e) => { void handleSaveProfile(e); }} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-[#344054] mb-1">Họ và tên hiển thị</label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E4E7EC] rounded-md"
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#344054] mb-1">Số điện thoại</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0901 234 567"
                    className="w-full px-3 py-2 border border-[#E4E7EC] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#344054] mb-1">Công ty / Tổ chức</label>
                  <input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Công ty TNHH ABC"
                    className="w-full px-3 py-2 border border-[#E4E7EC] rounded-md"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md disabled:opacity-60"
                >
                  {saving ? 'Đang lưu...' : 'Lưu thông tin thành viên'}
                </button>
                <Link
                  to={isSuperAdmin ? '/super-admin' : '/account'}
                  className="px-4 py-2 text-xs font-semibold text-[#081B33] bg-[#F7F9FC] border border-[#E4E7EC] hover:border-[#155EEF] rounded-md"
                >
                  {isSuperAdmin ? 'Vào Super Admin Console' : 'Vào Customer Portal'}
                </Link>
                {isSuperAdmin && (
                  <Link
                    to="/admin/system/readiness"
                    className="px-4 py-2 text-xs font-semibold text-[#155EEF] bg-[#EFF5FF] hover:bg-blue-100 rounded-md"
                  >
                    Readiness Center
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => { void signOutAll(); }}
                  className="ml-auto inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-50 rounded-md"
                >
                  <LogOut className="w-3.5 h-3.5" /> Đăng xuất
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="space-y-4">
            <form onSubmit={(e) => { void handleEmailAuth(e); }} className="space-y-3 text-sm">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-[#344054] mb-1">Họ và tên</label>
                  <input
                    required
                    value={fullNameInput}
                    onChange={(e) => setFullNameInput(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="w-full px-3 py-2.5 border border-[#E4E7EC] rounded-md"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#344054] mb-1">Email</label>
                <input
                  required
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="ten@congty.vn"
                  className="w-full px-3 py-2.5 border border-[#E4E7EC] rounded-md"
                />
              </div>
              {mode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-[#344054]">Mật khẩu</label>
                    {mode === 'login' && (
                      <Link to="/auth/forgot-password" className="text-xs text-[#155EEF] hover:underline">
                        Quên mật khẩu?
                      </Link>
                    )}
                  </div>
                  <input
                    required
                    type="password"
                    minLength={6}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full px-3 py-2.5 border border-[#E4E7EC] rounded-md"
                  />
                </div>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md disabled:opacity-60"
              >
                {authLoading
                  ? 'Đang xử lý...'
                  : mode === 'register'
                    ? 'Đăng ký tài khoản'
                    : mode === 'forgot'
                      ? 'Gửi email đặt lại mật khẩu'
                      : 'Đăng nhập bằng Email'}
              </button>
            </form>

            {mode !== 'forgot' && (
              <>
                <div className="relative py-1">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[#E4E7EC]" />
                  </div>
                  <div className="relative flex justify-center text-[11px]">
                    <span className="bg-white px-2 text-[#667085]">Hoặc tiếp tục bằng</span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={() => { void signInWithGoogle(); }}
                    className="w-full flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-semibold text-[#081B33] bg-white border border-[#D0D5DD] hover:border-[#155EEF] hover:bg-[#F7F9FC] rounded-md transition-colors disabled:opacity-60"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#EA4335" d="M12 5.04c1.9 0 3.6.66 4.94 1.94l3.7-3.7C18.4 1.19 15.48 0 12 0 7.31 0 3.25 2.69 1.28 6.61l4.3 3.34C6.6 6.89 9.08 5.04 12 5.04z" />
                      <path fill="#4285F4" d="M23.49 12.27c0-.85-.08-1.67-.22-2.46H12v4.65h6.44a5.5 5.5 0 0 1-2.39 3.61l3.85 2.98c2.25-2.08 3.59-5.14 3.59-8.78z" />
                      <path fill="#FBBC05" d="M5.58 14.05A7.2 7.2 0 0 1 5.2 12c0-.71.13-1.4.38-2.05L1.28 6.61A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4.3-3.34z" />
                      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.85-2.98c-1.07.72-2.44 1.15-4.1 1.15-2.92 0-5.4-1.85-6.42-4.44l-4.3 3.34C3.25 21.31 7.31 24 12 24z" />
                    </svg>
                    <span>Tiếp tục với Google ID</span>
                  </button>

                  {facebookStatus.configured ? (
                    <button
                      type="button"
                      disabled={authLoading}
                      onClick={() => { void signInWithFacebook(); }}
                      className="w-full flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-semibold text-white bg-[#1877F2] hover:bg-[#166FE5] rounded-md transition-colors disabled:opacity-60"
                    >
                      <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                      </svg>
                      <span>Tiếp tục với Facebook ID</span>
                    </button>
                  ) : (
                    <p className="text-[11px] text-[#667085] bg-[#F7F9FC] border border-[#E4E7EC] rounded-md p-2.5 text-center">
                      Đăng nhập Facebook hiện chưa kích hoạt trên máy chủ này. Vui lòng dùng Email hoặc Google ID.
                    </p>
                  )}
                </div>
              </>
            )}

            <div className="pt-2 text-center text-xs text-[#667085]">
              {mode === 'login' ? (
                <>
                  Chưa có tài khoản?{' '}
                  <Link to="/auth/register" className="text-[#155EEF] font-semibold hover:underline">
                    Đăng ký ngay
                  </Link>
                </>
              ) : (
                <>
                  Đã có tài khoản?{' '}
                  <Link to="/auth/login" className="text-[#155EEF] font-semibold hover:underline">
                    Đăng nhập
                  </Link>
                </>
              )}
            </div>
          </div>
        )}

        {(CLIENT_ENV.showDemoRoleSwitcher || isSuperAdmin) && (
          <div className="pt-4 border-t border-[#E4E7EC]">
            <button
              type="button"
              onClick={() => setDemoOpen((o) => !o)}
              className="w-full flex items-center justify-between text-xs font-semibold text-[#667085] hover:text-[#081B33]"
            >
              <span>Chuyển nhanh vai trò (Kiểm thử nội bộ)</span>
              {demoOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {demoOpen && (
              <div className="space-y-2 mt-3 max-h-[300px] overflow-y-auto">
                {DEMO_ROLE_LIST.filter((r) => r.key !== 'visitor').map((r) => (
                  <button
                    key={r.key}
                    onClick={() => {
                      setActiveRole(r.key);
                      navigate(r.defaultRoute);
                    }}
                    className="w-full text-left p-3 border border-[#E4E7EC] rounded-md hover:border-[#155EEF] hover:bg-[#EFF5FF]/40 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#081B33]">{r.label}</p>
                      <p className="text-[11px] text-[#667085]">{r.description}</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#155EEF] shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const SimpleInfoPage: React.FC<{ title: string; subtitle: string; ctaLabel?: string; ctaTo?: string }> = ({ title, subtitle, ctaLabel = 'Về trang chủ', ctaTo = '/' }) => (
  <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-16 space-y-4">
    <h1 className="text-3xl font-bold text-[#081B33]">{title}</h1>
    <p className="text-sm text-[#344054] leading-relaxed">{subtitle}</p>
    <Link to={ctaTo} className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#155EEF] rounded-md mt-2">
      {ctaLabel} <ArrowRight className="w-4 h-4" />
    </Link>
  </div>
);
