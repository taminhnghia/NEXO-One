import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, Calculator, Check, CheckCircle2, Search, ShieldCheck, Store, Users, Star, MapPin } from 'lucide-react';
import { PARTNER_TYPE_LIST, PARTNER_TYPE_MAP } from '../../config/partnerMeta';
import { useNexoStore } from '../../stores/useNexoStore';
import { v11Actions } from '../../stores/useV11Store';
import { formatMoney, matchesSearch } from '../../utils/format';
import { QrCodeDisplay } from '../../components/common/QrCodeCanvas';
import { buildOfficialUrl } from '../../config/env';
import type { PartnerEntityType, PartnerTypeCode } from '../../types/v11';

export const PartnerCenterPublicPage: React.FC<{ section?: string }> = ({ section }) => {
  const db = useNexoStore((s) => s.db);
  const [calc, setCalc] = useState({ avgValue: 15000000, customers: 15, convPct: 30, ratePct: 15, renewalPct: 60 });
  const closed = Math.round((calc.customers * calc.convPct) / 100);
  const estFirst = Math.round((closed * calc.avgValue * calc.ratePct) / 100);
  const estRenewal = Math.round((closed * (calc.renewalPct / 100) * calc.avgValue * (calc.ratePct * 0.5)) / 100);

  const visibleTypes = section
    ? PARTNER_TYPE_LIST.filter((t) => t.slug === section)
    : PARTNER_TYPE_LIST;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 space-y-12">
      {/* Hero */}
      <section className="bg-[#081B33] text-white rounded-lg p-8 sm:p-12">
        <p className="text-xs font-mono text-[#00B8A9] uppercase tracking-wider">NEXO ONE Partner Ecosystem · V1.1</p>
        <h1 className="text-3xl sm:text-4xl font-bold mt-2 tracking-tight max-w-3xl">
          Cùng NEXO ONE kiến tạo cơ hội kinh doanh.
        </h1>
        <p className="text-sm sm:text-base text-slate-300 mt-3 max-w-2xl leading-relaxed">
          Kết nối khách hàng, cung cấp giải pháp, phát triển dịch vụ và tạo nguồn thu nhập từ hệ sinh thái công nghệ. Hỗ trợ đồng thời Sales Partner Network và Service Delivery Network trên cùng một tài khoản.
        </p>
        <div className="flex flex-wrap gap-2.5 mt-7">
          <Link to="/partners/register" className="px-4 py-2.5 text-sm font-semibold bg-[#155EEF] hover:bg-[#2970FF] text-white rounded-md">
            Trở thành cộng tác viên
          </Link>
          <Link to="/partners/register?type=PT05" className="px-4 py-2.5 text-sm font-semibold bg-white text-[#081B33] rounded-md">
            Trở thành đại lý
          </Link>
          <Link to="/partners/register?type=PT07" className="px-4 py-2.5 text-sm font-medium border border-slate-600 text-white hover:bg-slate-800 rounded-md">
            Đăng ký cung cấp dịch vụ
          </Link>
          <Link to="/experts" className="px-4 py-2.5 text-sm font-medium border border-slate-600 text-white hover:bg-slate-800 rounded-md">
            Tìm đối tác triển khai
          </Link>
        </div>
      </section>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-x-5 gap-y-2 border-b border-[#E4E7EC] pb-3 text-xs font-medium">
        {[
          ['/partners', 'Tổng quan'],
          ['/partners/affiliate', 'Affiliate'],
          ['/partners/collaborators', 'Cộng tác viên'],
          ['/partners/resellers', 'Đại lý / Reseller'],
          ['/partners/agencies', 'Agency'],
          ['/partners/freelancers', 'Freelancer'],
          ['/partners/service-providers', 'Service Provider'],
          ['/partners/commission', 'Chính sách hoa hồng'],
          ['/partners/academy', 'Học viện đối tác'],
          ['/partners/directory', 'Danh bạ đối tác'],
          ['/partners/register', 'Đăng ký ngay'],
        ].map(([to, lbl]) => (
          <Link key={to} to={to} className="text-[#344054] hover:text-[#155EEF] whitespace-nowrap">
            {lbl}
          </Link>
        ))}
      </div>

      {/* Partner Types */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#081B33]">15 Mô hình hợp tác linh hoạt</h2>
            <p className="text-sm text-[#667085] mt-1">Một cá nhân hoặc doanh nghiệp có thể kích hoạt nhiều vai trò trên cùng một hồ sơ đối tác.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(visibleTypes.length ? visibleTypes : PARTNER_TYPE_LIST).map((t) => (
            <div key={t.code} className="bg-white border border-[#E4E7EC] rounded-lg p-5 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-mono text-[#155EEF]">{t.code} · {t.network === 'sales' ? 'Sales Network' : t.network === 'delivery' ? 'Service Network' : 'Dual Network'}</p>
                <h3 className="text-base font-bold text-[#081B33] mt-1">{t.label}</h3>
                <p className="text-xs text-[#667085] mt-1.5 leading-relaxed">{t.summary}</p>
              </div>
              <p className="text-xs font-semibold text-[#00B8A9] mt-4">{t.commissionNote}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Commission Table */}
      <section className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
        <div className="p-5 border-b border-[#E4E7EC]">
          <h2 className="text-lg font-bold text-[#081B33]">Chính sách hoa hồng minh họa (Demo Rules)</h2>
          <p className="text-xs text-[#667085] mt-1">Tính trên doanh thu thuần đủ điều kiện đã thu, không tính thuế VAT và ngân sách quảng cáo thực chi.</p>
        </div>
        <table className="w-full text-xs text-left min-w-[540px]">
          <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
            <tr>
              <th className="p-3 font-semibold">Nhóm dịch vụ</th>
              <th className="p-3 font-semibold text-right">Bán mới</th>
              <th className="p-3 font-semibold text-right">Gia hạn / Định kỳ</th>
              <th className="p-3 font-semibold">Ghi chú</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {db.v11.commissionRules.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-semibold text-[#081B33]">{r.name}</td>
                <td className="p-3 text-right font-mono font-semibold text-[#155EEF]">{r.newRate}%</td>
                <td className="p-3 text-right font-mono text-[#00B8A9]">{r.renewalRate > 0 ? `${r.renewalRate}%` : '—'}</td>
                <td className="p-3 text-[#667085]">{r.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Partner Income Calculator */}
      <section className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-[#155EEF]" />
          <h2 className="text-lg font-bold text-[#081B33]">Partner Income Calculator (Giả định minh họa)</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div><label className="font-semibold">Giá trị đơn TB (VND)</label><input type="number" value={calc.avgValue} onChange={(e) => setCalc({ ...calc, avgValue: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
          <div><label className="font-semibold">Số khách hàng</label><input type="number" value={calc.customers} onChange={(e) => setCalc({ ...calc, customers: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
          <div><label className="font-semibold">Tỷ lệ chốt (%)</label><input type="number" value={calc.convPct} onChange={(e) => setCalc({ ...calc, convPct: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
          <div><label className="font-semibold">Hoa hồng (%)</label><input type="number" value={calc.ratePct} onChange={(e) => setCalc({ ...calc, ratePct: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
          <div><label className="font-semibold">Tỷ lệ gia hạn (%)</label><input type="number" value={calc.renewalPct} onChange={(e) => setCalc({ ...calc, renewalPct: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#E4E7EC] rounded-md" /></div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">Số đơn chốt giả định</p><p className="text-2xl font-bold font-mono tabular-nums mt-1">{closed}</p></div>
          <div className="p-4 bg-[#EFF5FF] border border-blue-200 rounded-md"><p className="text-xs text-[#1E3A8A]">Hoa hồng đơn mới ước tính</p><p className="text-2xl font-bold font-mono tabular-nums text-[#155EEF] mt-1">{formatMoney(estFirst)}</p></div>
          <div className="p-4 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md"><p className="text-xs text-[#667085]">Thu nhập gia hạn ước tính</p><p className="text-2xl font-bold font-mono tabular-nums text-[#00B8A9] mt-1">{formatMoney(estRenewal)}</p></div>
        </div>
        <p className="text-xs text-[#667085]">
          Lưu ý: Kết quả chỉ mang tính mô phỏng theo giả định bạn nhập, không phải cam kết mức thu nhập. NEXO ONE không chi trả hoa hồng tuyển người đa tầng.
        </p>
      </section>
    </div>
  );
};

export const PartnerRegisterWizardPage: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    requestedTypes: ['PT03'] as PartnerTypeCode[],
    entityType: 'Individual' as PartnerEntityType,
    applicantName: '',
    legalName: '',
    email: '',
    phone: '',
    province: 'TP. Hồ Chí Minh',
    industries: ['SME', 'F&B'],
    salesCategories: ['Hosting', 'Website'],
    serviceCategories: ['Website Developer'],
    skills: ['Website Developer', 'SEO Specialist'],
    portfolioSummary: '',
    experienceYears: 3,
    acceptedTerms: false,
  });

  const toggleType = (code: PartnerTypeCode) => {
    setForm((f) => ({
      ...f,
      requestedTypes: f.requestedTypes.includes(code)
        ? f.requestedTypes.filter((x) => x !== code)
        : [...f.requestedTypes, code],
    }));
  };

  const handleSubmit = () => {
    if (!form.acceptedTerms || !form.applicantName.trim() || !form.email.trim()) return;
    v11Actions.submitPartnerApplication({
      applicantName: form.applicantName.trim(),
      legalName: form.legalName.trim() || form.applicantName.trim(),
      entityType: form.entityType,
      email: form.email.trim(),
      phone: form.phone.trim(),
      province: form.province,
      requestedTypes: form.requestedTypes.length ? form.requestedTypes : ['PT01'],
      industries: form.industries,
      salesCategories: form.salesCategories,
      serviceCategories: form.serviceCategories,
      skills: form.skills,
      portfolioSummary: form.portfolioSummary || 'Hồ sơ năng lực mô phỏng trong Demo Mode.',
      experienceYears: form.experienceYears,
      acceptedTerms: true,
    });
    navigate('/admin/partner-applications');
  };

  const steps = ['Hình thức', 'Thông tin', 'Chuyên môn', 'SP bán', 'DV cung cấp', 'Khu vực', 'Năng lực', 'Điều khoản', 'Gửi hồ sơ'];

  return (
    <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <p className="text-xs font-mono text-[#155EEF]">Partner Onboarding · 9 bước</p>
        <h1 className="text-2xl font-bold text-[#081B33] mt-1">Đăng ký trở thành Đối tác NEXO ONE</h1>
        <p className="text-xs text-[#667085] mt-1">Demo Mode — không yêu cầu giấy tờ pháp lý thật hoặc số tài khoản ngân hàng thật.</p>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-9 gap-1">
        {steps.map((s, idx) => (
          <button
            key={s}
            type="button"
            onClick={() => setStep(idx + 1)}
            className={`py-1.5 text-[10px] font-semibold rounded border text-center ${
              step === idx + 1 ? 'bg-[#155EEF] text-white border-[#155EEF]' : step > idx + 1 ? 'bg-[#EFF5FF] text-[#155EEF] border-blue-200' : 'bg-white text-[#667085] border-[#E4E7EC]'
            }`}
          >
            {idx + 1}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
        <h2 className="text-base font-bold text-[#081B33]">Bước {step}/9 — {steps[step - 1]}</h2>
        {step === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {PARTNER_TYPE_LIST.map((t) => {
              const active = form.requestedTypes.includes(t.code);
              return (
                <button
                  key={t.code}
                  type="button"
                  onClick={() => toggleType(t.code)}
                  className={`p-3 rounded-md border text-left flex items-start justify-between gap-2 ${active ? 'border-[#155EEF] bg-[#EFF5FF]' : 'border-[#E4E7EC] bg-white'}`}
                >
                  <div>
                    <p className="font-mono text-[10px] text-[#155EEF]">{t.code}</p>
                    <p className="font-semibold text-[#081B33]">{t.label}</p>
                  </div>
                  {active && <Check className="w-4 h-4 text-[#155EEF] shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
        {step === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <input value={form.applicantName} onChange={(e) => setForm({ ...form, applicantName: e.target.value })} placeholder="Họ tên / Tên hiển thị *" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
            <input value={form.legalName} onChange={(e) => setForm({ ...form, legalName: e.target.value })} placeholder="Tên pháp lý (tùy chọn)" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email *" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Số điện thoại (Demo)" className="px-3 py-2 border border-[#E4E7EC] rounded-md" />
            <select value={form.entityType} onChange={(e) => setForm({ ...form, entityType: e.target.value as PartnerEntityType })} className="px-3 py-2 border border-[#E4E7EC] rounded-md bg-white sm:col-span-2">
              {['Individual', 'Household Business', 'Company', 'Organization', 'Agency', 'Independent Professional'].map((e) => (
                <option key={e} value={e}>{e}</option>
              ))}
            </select>
          </div>
        )}
        {(step === 3 || step === 4 || step === 5) && (
          <div className="space-y-2 text-sm">
            <p className="text-xs text-[#667085]">Nhập danh sách cách nhau bởi dấu phẩy:</p>
            <input
              value={step === 3 ? form.industries.join(', ') : step === 4 ? form.salesCategories.join(', ') : form.serviceCategories.join(', ')}
              onChange={(e) => {
                const arr = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                if (step === 3) setForm({ ...form, industries: arr });
                else if (step === 4) setForm({ ...form, salesCategories: arr });
                else setForm({ ...form, serviceCategories: arr });
              }}
              className="w-full px-3 py-2 border border-[#E4E7EC] rounded-md"
            />
          </div>
        )}
        {step === 6 && (
          <div className="space-y-2 text-sm">
            <label className="text-xs font-semibold">Tỉnh / Thành phố hoạt động chính</label>
            <input value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} className="w-full px-3 py-2 border border-[#E4E7EC] rounded-md" />
          </div>
        )}
        {step === 7 && (
          <div className="space-y-3 text-sm">
            <input type="number" min={0} value={form.experienceYears} onChange={(e) => setForm({ ...form, experienceYears: Number(e.target.value) || 0 })} placeholder="Số năm kinh nghiệm" className="w-full px-3 py-2 border border-[#E4E7EC] rounded-md" />
            <textarea rows={4} value={form.portfolioSummary} onChange={(e) => setForm({ ...form, portfolioSummary: e.target.value })} placeholder="Tóm tắt kinh nghiệm & dự án tiêu biểu..." className="w-full px-3 py-2 border border-[#E4E7EC] rounded-md" />
          </div>
        )}
        {step === 8 && (
          <label className="flex items-start gap-2.5 text-sm cursor-pointer">
            <input type="checkbox" checked={form.acceptedTerms} onChange={(e) => setForm({ ...form, acceptedTerms: e.target.checked })} className="mt-1 accent-[#155EEF]" />
            <span>Tôi đồng ý tuân thủ quy tắc thương hiệu NEXO ONE, chính sách hoa hồng từ giao dịch thực tế và xác nhận đây là hồ sơ trình diễn Demo Mode.</span>
          </label>
        )}
        {step === 9 && (
          <div className="space-y-2 text-sm">
            <p><strong>Đối tác:</strong> {form.applicantName || 'Chưa nhập'} ({form.entityType})</p>
            <p><strong>Email:</strong> {form.email || 'Chưa nhập'}</p>
            <p><strong>Vai trò đăng ký:</strong> {form.requestedTypes.map((c) => PARTNER_TYPE_MAP[c]?.label).join(', ')}</p>
            <p><strong>Khu vực:</strong> {form.province}</p>
            <p className="text-xs text-[#667085] pt-2">Sau khi gửi, hồ sơ sẽ xuất hiện trong Admin → Hồ sơ đăng ký đối tác để thẩm định.</p>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-[#E4E7EC]">
          <button type="button" disabled={step === 1} onClick={() => setStep((s) => s - 1)} className="px-4 py-2 text-xs font-medium border border-[#E4E7EC] rounded-md disabled:opacity-40">
            Quay lại
          </button>
          {step < 9 ? (
            <button type="button" onClick={() => setStep((s) => s + 1)} className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
              Tiếp tục
            </button>
          ) : (
            <button
              type="button"
              disabled={!form.acceptedTerms || !form.applicantName.trim() || !form.email.trim()}
              onClick={handleSubmit}
              className="px-5 py-2 text-xs font-semibold text-white bg-[#16A34A] rounded-md disabled:opacity-40"
            >
              Gửi hồ sơ đăng ký (Demo)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const PartnerMiniStorePublicPage: React.FC = () => {
  const { partnerSlug } = useParams();
  const db = useNexoStore((s) => s.db);
  const setReferralCode = useNexoStore((s) => s.setReferralCode);
  const addToast = useNexoStore((s) => s.addToast);

  const store = db.v11.partnerStores.find((s) => s.slug === partnerSlug && s.published) || db.v11.partnerStores[0];
  const partner = db.v11.partnerProfiles.find((p) => p.id === store?.partnerId);
  const products = db.products.filter((p) => store?.featuredProductIds.includes(p.id));
  const storeUrl = buildOfficialUrl(`/p/${encodeURIComponent(store?.slug || '')}?ref=${encodeURIComponent(partner?.referralCode || '')}`);

  if (!store || !partner) {
    return <div className="max-w-[960px] mx-auto px-6 py-16 text-center text-sm text-[#667085]">Không tìm thấy Partner Mini Store.</div>;
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="rounded-lg p-8 text-white" style={{ backgroundColor: store.brandColor || '#081B33' }}>
        <p className="text-xs font-mono opacity-80 inline-flex items-center gap-1.5"><Store className="w-3.5 h-3.5" /> Partner Mini Store · {partner.code}</p>
        <h1 className="text-2xl sm:text-3xl font-bold mt-2">{store.title}</h1>
        <p className="text-sm opacity-90 mt-2 max-w-2xl">{store.tagline}</p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            onClick={() => {
              setReferralCode(partner.referralCode);
              addToast({ type: 'success', title: `Đã gắn mã giới thiệu ${partner.referralCode} từ Mini Store.` });
            }}
            className="px-4 py-2 text-xs font-semibold bg-white text-[#081B33] rounded-md"
          >
            Chọn dịch vụ qua đối tác này
          </button>
          <Link to="/contact" className="px-4 py-2 text-xs font-medium border border-white/40 rounded-md">Yêu cầu tư vấn</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <h2 className="text-lg font-bold text-[#081B33]">Sản phẩm &amp; Dịch vụ đề xuất ({products.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {products.map((p) => (
              <Link key={p.id} to={`/products/${p.slug}?ref=${partner.referralCode}`} className="bg-white border border-[#E4E7EC] rounded-lg p-5 hover:border-[#155EEF] transition-colors">
                <p className="text-[11px] font-mono text-[#667085]">{p.code}</p>
                <h3 className="text-sm font-bold text-[#081B33] mt-1">{p.name}</h3>
                <p className="text-xs text-[#667085] mt-1 line-clamp-2">{p.shortDescription}</p>
                <p className="text-sm font-bold font-mono text-[#155EEF] mt-3">{formatMoney(p.basePrice)}</p>
              </Link>
            ))}
          </div>
        </div>
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#081B33]">Thông tin đối tác</h3>
            <p className="text-xs text-[#344054] leading-relaxed">{store.about}</p>
            <p className="text-xs text-[#667085]">Email: {store.contactEmail}</p>
            <p className="text-xs text-[#667085]">Điện thoại: {store.contactPhone}</p>
            <div className="pt-2">
              <QrCodeDisplay value={storeUrl} size={156} label={`QR Mini Store (${partner.referralCode})`} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ServicePartnerDirectoryPage: React.FC<{ mode?: 'all' | 'experts' | 'agencies' | 'providers' }> = ({ mode = 'all' }) => {
  const profiles = useNexoStore((s) => s.db.v11.partnerProfiles);
  const [query, setQuery] = useState('');
  const [province, setProvince] = useState('ALL');
  const [availOnly, setAvailOnly] = useState(false);

  const list = useMemo(() => {
    return profiles.filter((p) => {
      if (p.visibility !== 'public' || p.approvalStatus !== 'approved') return false;
      if (mode === 'experts' && !p.partnerTypes.includes('PT07')) return false;
      if (mode === 'agencies' && !p.partnerTypes.includes('PT06')) return false;
      if (mode === 'providers' && !p.partnerTypes.some((t) => ['PT08', 'PT10'].includes(t))) return false;
      if (province !== 'ALL' && p.province !== province) return false;
      if (availOnly && p.availability !== 'available') return false;
      if (query.trim() && !matchesSearch(p.displayName, query) && !p.skills.some((sk) => matchesSearch(sk, query))) return false;
      return true;
    });
  }, [profiles, mode, province, availOnly, query]);

  const provinces = ['ALL', ...Array.from(new Set(profiles.map((p) => p.province)))];
  const title = mode === 'experts' ? 'Danh bạ Chuyên gia & Freelancer' : mode === 'agencies' ? 'Danh bạ Agency Đối tác' : mode === 'providers' ? 'Đơn vị Cung cấp Dịch vụ' : 'Danh bạ Đối tác NEXO ONE';

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#081B33]">{title}</h1>
        <p className="text-sm text-[#667085] mt-1">Chỉ hiển thị hồ sơ công khai đã được đối tác đồng ý và phê duyệt (dữ liệu Demo — không công khai tài chính nội bộ).</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Tìm tên, kỹ năng (React, SEO, UI/UX...)" className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md" />
        </div>
        <select value={province} onChange={(e) => setProvince(e.target.value)} className="px-3 py-2 text-sm bg-white border border-[#E4E7EC] rounded-md">
          {provinces.map((pv) => <option key={pv} value={pv}>{pv === 'ALL' ? 'Mọi khu vực' : pv}</option>)}
        </select>
        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
          <input type="checkbox" checked={availOnly} onChange={(e) => setAvailOnly(e.target.checked)} className="accent-[#155EEF]" />
          Đang rảnh nhận dự án
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((p) => (
          <Link key={p.id} to={`/experts/${p.slug}`} className="bg-white border border-[#E4E7EC] rounded-lg p-5 hover:border-[#155EEF] transition-colors flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] font-mono text-[#155EEF]">{p.entityType} · {p.level}</p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#081B33]"><Star className="w-3.5 h-3.5 text-[#F59E0B]" /> {p.rating}</span>
              </div>
              <h2 className="text-base font-bold text-[#081B33] mt-1">{p.displayName}</h2>
              <p className="text-xs text-[#667085] mt-1 inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> {p.province} · {p.workMode}</p>
              <p className="text-xs text-[#344054] mt-2 line-clamp-2">{p.skills.join(' · ')}</p>
            </div>
            <div className="mt-4 pt-3 border-t border-[#E4E7EC] flex items-center justify-between text-xs">
              <span className="text-[#667085]">{p.completedProjects} dự án · {p.onTimeRate}% đúng hạn</span>
              <span className="font-semibold text-[#155EEF] inline-flex items-center gap-1">Xem hồ sơ <ArrowRight className="w-3 h-3" /></span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export const PartnerPublicDetailPage: React.FC = () => {
  const { slug } = useParams();
  const profiles = useNexoStore((s) => s.db.v11.partnerProfiles);
  const p = profiles.find((x) => x.slug === slug && x.visibility === 'public') || profiles.find((x) => x.visibility === 'public');

  if (!p) return <div className="p-12 text-center text-sm text-[#667085]">Không tìm thấy hồ sơ đối tác.</div>;

  return (
    <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <Link to="/experts" className="text-xs text-[#155EEF] hover:underline">← Danh bạ đối tác triển khai</Link>
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#155EEF]">{p.entityType} · Hạng {p.level} · {p.availability === 'available' ? 'Sẵn sàng' : 'Đang bận'}</p>
            <h1 className="text-2xl font-bold text-[#081B33] mt-1">{p.displayName}</h1>
            <p className="text-xs text-[#667085] mt-1">{p.province} · {p.languages.join(', ')} · {p.experienceYears} năm kinh nghiệm</p>
          </div>
          <div className="text-right text-xs">
            <p className="font-bold text-lg text-[#081B33] inline-flex items-center gap-1"><Star className="w-4 h-4 text-[#F59E0B]" /> {p.rating}/5</p>
            <p className="text-[#667085]">{p.completedProjects} dự án · {p.onTimeRate}% đúng hạn</p>
          </div>
        </div>
        <p className="text-sm text-[#344054] leading-relaxed">{p.intro}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#E4E7EC] text-xs">
          <div>
            <p className="font-bold text-[#081B33] mb-1">Kỹ năng chuyên môn</p>
            <p className="text-[#344054]">{p.skills.join(' · ')}</p>
          </div>
          <div>
            <p className="font-bold text-[#081B33] mb-1">Chứng nhận (Demo)</p>
            {p.certifications.map((c) => (
              <p key={c.name} className="inline-flex items-center gap-1 text-[#16A34A]">
                <CheckCircle2 className="w-3.5 h-3.5" /> {c.name}
              </p>
            ))}
          </div>
        </div>
        <div className="pt-4 border-t border-[#E4E7EC] flex flex-wrap gap-2.5">
          <Link to="/quote" className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">Yêu cầu báo giá</Link>
          <Link to="/contact" className="px-4 py-2 text-xs font-medium border border-[#E4E7EC] rounded-md inline-flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Đề nghị hợp tác</Link>
        </div>
        <p className="text-[11px] text-[#667085] inline-flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-[#00B8A9]" /> Thông tin tài chính, hoa hồng và giấy tờ nội bộ được ẩn khỏi hồ sơ công khai.</p>
      </div>
    </div>
  );
};
