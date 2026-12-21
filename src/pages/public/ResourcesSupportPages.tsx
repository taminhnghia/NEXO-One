import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Search, CheckCircle2, ArrowRight, Code2 } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { formatDate, matchesSearch } from '../../utils/format';
import { DEMO_ROLE_LIST } from '../../config/roles';
import { contactSchema } from '../../utils/validators';
import { StatusText } from '../../components/common/StatusText';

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
  const [selected, setSelected] = useState(articles[0]);
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-3xl font-bold text-[#081B33] mb-6">Cơ sở tri thức (Knowledge Base)</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC] max-h-[600px] overflow-y-auto">
          {articles.map((a) => (
            <button
              key={a.id}
              onClick={() => setSelected(a)}
              className={`w-full text-left p-3.5 text-xs ${selected?.id === a.id ? 'bg-[#EFF5FF] text-[#155EEF] font-semibold' : 'hover:bg-[#F7F9FC]'}`}
            >
              <p>{a.title}</p>
              <p className="text-[11px] text-[#667085] mt-0.5">{a.category}</p>
            </button>
          ))}
        </div>
        <article className="lg:col-span-8 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-3">
          <p className="text-xs text-[#155EEF] font-semibold">{selected?.category}</p>
          <h2 className="text-xl font-bold text-[#081B33]">{selected?.title}</h2>
          <p className="text-sm text-[#344054] whitespace-pre-line leading-relaxed">{selected?.content}</p>
        </article>
      </div>
    </div>
  );
};

export const StatusPage: React.FC = () => {
  const integrations = useNexoStore((s) => s.db.integrations);
  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#081B33]">Trạng thái Hệ thống (V1.0 Demo)</h1>
        <p className="text-sm text-[#667085] mt-1.5">Hiển thị trung thực tình trạng chạy cục bộ và mức độ sẵn sàng của các tích hợp bên thứ ba.</p>
      </div>
      <div className="bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC]">
        <div className="p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-[#101828]">NEXO ONE Web Application & Demo Repository</p>
            <p className="text-xs text-[#667085]">Lưu trữ localStorage trên trình duyệt của bạn</p>
          </div>
          <StatusText status="Active" label="Hoạt động (Demo)" />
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
      NEXO ONE V1.0 tách biệt hoàn toàn UI, Business Logic, Pricing Engine và Repository Layer. Xem tài liệu chi tiết trong thư mục <code className="font-mono text-xs bg-white px-1.5 py-0.5 border border-[#E4E7EC] rounded">database/migrations/</code> và <code className="font-mono text-xs bg-white px-1.5 py-0.5 border border-[#E4E7EC] rounded">docs/</code>.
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

export const BlogPage: React.FC = () => {
  const posts = useNexoStore((s) => s.db.blogPosts);
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-[#081B33]">Blog &amp; Góc nhìn Công nghệ</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {posts.map((p) => (
          <Link key={p.id} to={`/blog/${p.slug}`} className="bg-white border border-[#E4E7EC] rounded-lg p-5 hover:border-[#155EEF]">
            <p className="text-xs text-[#667085]">{p.category} · {p.readTime} · {formatDate(p.publishedAt)}</p>
            <h2 className="text-base font-bold text-[#081B33] mt-2 leading-snug">{p.title}</h2>
            <p className="text-xs text-[#667085] mt-2">{p.excerpt}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export const BlogDetailPage: React.FC = () => {
  const { slug } = useParams();
  const posts = useNexoStore((s) => s.db.blogPosts);
  const post = posts.find((p) => p.slug === slug) || posts[0];
  return (
    <article className="max-w-[780px] mx-auto px-4 sm:px-6 py-10 space-y-4">
      <Link to="/blog" className="text-xs text-[#155EEF] hover:underline">← Quay lại Blog</Link>
      <p className="text-xs text-[#667085]">{post.category} · {post.author} · {formatDate(post.publishedAt)}</p>
      <h1 className="text-3xl font-bold text-[#081B33] leading-tight">{post.title}</h1>
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 text-sm text-[#344054] whitespace-pre-line leading-relaxed">
        {post.content}
      </div>
    </article>
  );
};

export const PortfolioPage: React.FC = () => {
  const items = useNexoStore((s) => s.db.portfolioItems);
  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#081B33]">Portfolio &amp; Case Study (DEMO)</h1>
        <p className="text-sm text-[#667085] mt-1">Tất cả kịch bản bên dưới là ví dụ minh họa có gắn nhãn DEMO.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((pt) => (
          <div key={pt.id} className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-3">
            <p className="text-xs text-[#667085]">{pt.industry} · {pt.year} · DEMO</p>
            <h2 className="text-lg font-bold text-[#081B33]">{pt.title}</h2>
            <p className="text-xs text-[#155EEF] font-medium">{pt.client}</p>
            <p className="text-xs text-[#344054]"><strong>Bài toán:</strong> {pt.challenge}</p>
            <p className="text-xs text-[#344054]"><strong>Giải pháp:</strong> {pt.solution}</p>
            <p className="text-xs text-[#16A34A] font-medium">{pt.outcome}</p>
          </div>
        ))}
      </div>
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
  const createLead = useNexoStore((s) => s.createLead);
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', company: '', subject: '', message: '' });
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = contactSchema.safeParse(form);
    if (!res.success) {
      setErr(res.error.issues[0]?.message || 'Thông tin chưa hợp lệ');
      return;
    }
    setErr('');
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
          <p className="text-base font-bold text-[#081B33]">Đã ghi nhận yêu cầu liên hệ (Demo)</p>
          <p className="text-xs text-[#667085]">Yêu cầu đã được tự động chuyển vào CRM Pipeline trong Employee Workspace.</p>
          <Link to="/workspace" className="inline-block px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">Xem trong Workspace</Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4 text-sm">
          {err && <p className="p-3 bg-red-50 text-[#DC2626] text-xs rounded-md">{err}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input placeholder="Họ tên *" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
            <input placeholder="Email *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
            <input placeholder="Số điện thoại *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
            <input placeholder="Công ty / Tổ chức" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
          </div>
          <input placeholder="Chủ đề quan tâm *" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="w-full px-3 py-2 border border-[#E4E7EC] rounded-md" />
          <textarea rows={4} placeholder="Nội dung cần tư vấn *" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full px-3 py-2 border border-[#E4E7EC] rounded-md" />
          <button type="submit" className="px-5 py-2.5 text-sm font-semibold text-white bg-[#155EEF] rounded-md">Gửi yêu cầu</button>
        </form>
      )}
    </div>
  );
};

export const AuthDemoPage: React.FC<{ mode: 'login' | 'register' | 'forgot' }> = ({ mode }) => {
  const setActiveRole = useNexoStore((s) => s.setActiveRole);
  const navigate = useNavigate();

  return (
    <div className="max-w-[540px] mx-auto px-4 py-12">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 sm:p-8 space-y-5">
        <div>
          <p className="text-xs font-semibold text-[#155EEF]">Demo Authentication</p>
          <h1 className="text-2xl font-bold text-[#081B33] mt-1">
            {mode === 'login' ? 'Đăng nhập NEXO ONE (Demo)' : mode === 'register' ? 'Tạo tài khoản (Demo)' : 'Khôi phục mật khẩu (Readiness)'}
          </h1>
          <p className="text-xs text-[#667085] mt-1.5">
            Chế độ V1.0 chưa kết nối Supabase Auth thật. Hãy chọn một vai trò Demo bên dưới để truy cập ngay từng phân hệ.
          </p>
        </div>

        <div className="space-y-2 max-h-[380px] overflow-y-auto">
          {DEMO_ROLE_LIST.filter((r) => r.key !== 'visitor').map((r) => (
            <button
              key={r.key}
              onClick={() => { setActiveRole(r.key); navigate(r.defaultRoute); }}
              className="w-full text-left p-3.5 border border-[#E4E7EC] rounded-md hover:border-[#155EEF] hover:bg-[#EFF5FF]/40 flex items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-semibold text-[#081B33]">{r.label}</p>
                <p className="text-xs text-[#667085]">{r.description}</p>
              </div>
              <ArrowRight className="w-4 h-4 text-[#155EEF] shrink-0" />
            </button>
          ))}
        </div>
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
