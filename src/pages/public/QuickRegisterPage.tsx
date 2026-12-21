import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Zap,
  Building2,
  User,
  Copy,
  ArrowRight,
  Clock,
  ShieldCheck,
  FileText,
  Save,
  Search,
} from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { v11Actions } from '../../stores/useV11Store';
import { formatMoney } from '../../utils/format';

export const QuickRegisterPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const addToast = useNexoStore((s) => s.addToast);

  const quickRegs = db.v11.quickRegistrations || [];
  const registration = useMemo(
    () => (id ? quickRegs.find((r) => r.id === id || r.code.toLowerCase() === id.toLowerCase()) : undefined),
    [quickRegs, id]
  );

  const [lookupCode, setLookupCode] = useState('');

  // Stage 2 form state initialized from registration draft if present
  const [customerType, setCustomerType] = useState<'personal' | 'business'>(
    registration?.customerType || 'business'
  );
  const [fullName, setFullName] = useState(registration?.fullName || '');
  const [email, setEmail] = useState(registration?.email || '');
  const [phone, setPhone] = useState(registration?.phone || '');
  const [companyName, setCompanyName] = useState(registration?.companyName || '');
  const [taxCode, setTaxCode] = useState(registration?.taxCode || '');
  const [address, setAddress] = useState(registration?.address || '');
  const [companySize, setCompanySize] = useState<'individual' | 'startup' | 'sme' | 'enterprise'>(
    registration?.companySize || 'sme'
  );
  const [notes, setNotes] = useState(registration?.notes || '');
  const [accepted, setAccepted] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCustomerType(registration?.customerType || 'business');
    setFullName(registration?.fullName || '');
    setEmail(registration?.email || '');
    setPhone(registration?.phone || '');
    setCompanyName(registration?.companyName || '');
    setTaxCode(registration?.taxCode || '');
    setAddress(registration?.address || '');
    setCompanySize(registration?.companySize || 'sme');
    setNotes(registration?.notes || '');
    setError(null);
  }, [registration?.id]);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupCode.trim().toLowerCase();
    const hit = quickRegs.find((r) => r.id.toLowerCase() === cleaned || r.code.toLowerCase() === cleaned);
    if (!hit) {
      addToast({ type: 'error', title: 'Không tìm thấy mã đăng ký 1 chạm.' });
      return;
    }
    navigate(`/quick-register/${hit.id}`);
  };

  if (!id || !registration) {
    const pendingList = quickRegs.filter((r) => r.regStatus === 'pending_profile');
    const convertedList = quickRegs.filter((r) => r.regStatus === 'converted_customer');
    return (
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#155EEF]">
            Đăng ký dịch vụ 1 chạm
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#081B33] mt-1">
            Tiếp tục khai báo trở thành khách hàng
          </h1>
          <p className="text-sm text-[#667085] mt-1.5">
            {id
              ? `Không tìm thấy hồ sơ đăng ký nhanh với mã "${id}".`
              : 'Chọn một dịch vụ đã giữ chỗ 1 chạm bên dưới hoặc nhập mã QREG để tiếp tục khai báo thông tin.'}
          </p>
        </div>

        <form onSubmit={handleLookup} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              placeholder="Nhập mã giữ chỗ (vd: QREG-1001)..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-md outline-none focus:border-[#155EEF]"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap"
          >
            Tìm hồ sơ
          </button>
        </form>

        {pendingList.length > 0 && (
          <div className="bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC]">
            <div className="p-4 bg-[#F8FAFC]">
              <h2 className="text-sm font-bold text-[#081B33]">
                Đang chờ khai báo thông tin ({pendingList.length})
              </h2>
            </div>
            {pendingList.map((r) => (
              <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-mono text-[#155EEF] font-semibold">{r.code}</p>
                  <p className="text-sm font-bold text-[#101828] mt-0.5">{r.productName}</p>
                  <p className="text-xs text-[#667085]">{r.planName} · {formatMoney(r.unitPrice * r.quantity, currency, db.currencies)}</p>
                </div>
                <Link
                  to={`/quick-register/${r.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap"
                >
                  Khai báo tiếp <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}

        {convertedList.length > 0 && (
          <div className="bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC]">
            <div className="p-4 bg-[#F8FAFC]">
              <h2 className="text-sm font-bold text-[#081B33]">
                Đã trở thành khách hàng ({convertedList.length})
              </h2>
            </div>
            {convertedList.map((r) => (
              <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-mono text-[#027A48] font-semibold">{r.code} · {r.customerId}</p>
                  <p className="text-sm font-bold text-[#101828] mt-0.5">{r.productName} — {r.companyName || r.fullName}</p>
                </div>
                <Link
                  to={`/quick-register/${r.id}`}
                  className="text-xs font-semibold text-[#155EEF] hover:underline whitespace-nowrap"
                >
                  Xem xác nhận →
                </Link>
              </div>
            ))}
          </div>
        )}

        {quickRegs.length === 0 && (
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-10 text-center space-y-3">
            <Zap className="w-8 h-8 text-[#155EEF] mx-auto" />
            <p className="text-sm font-semibold text-[#081B33]">Chưa có yêu cầu đăng ký 1 chạm nào.</p>
            <p className="text-xs text-[#667085]">Chọn bất kỳ dịch vụ nào và bấm “Đăng ký 1 chạm” để giữ chỗ ngay.</p>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
            >
              Khám phá dịch vụ <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    );
  }

  const estSubtotal = (registration.unitPrice + registration.setupFee) * registration.quantity;
  const taxRate = db.taxSettings.enabled ? db.taxSettings.defaultVatRate : 0;
  const estTotal = estSubtotal + Math.round((estSubtotal * taxRate) / 100);
  const resumeLink = `${window.location.origin}/quick-register/${registration.id}`;

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(resumeLink).catch(() => {});
    addToast({ type: 'success', title: `Đã sao chép liên kết hồ sơ ${registration.code}.` });
  };

  const handleSaveDraft = () => {
    v11Actions.saveQuickRegistrationDraft(registration.id, {
      customerType,
      fullName,
      email,
      phone,
      companyName,
      taxCode,
      address,
      companySize,
      notes,
    });
    addToast({ type: 'success', title: 'Đã lưu nháp thông tin khai báo.' });
  };

  const handleComplete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accepted) {
      setError('Vui lòng đồng ý điều khoản dịch vụ để hoàn tất hồ sơ.');
      return;
    }
    setError(null);
    const res = v11Actions.completeQuickRegistration(registration.id, {
      customerType,
      fullName,
      email,
      phone,
      companyName: customerType === 'business' ? companyName : undefined,
      taxCode: customerType === 'business' ? taxCode : undefined,
      address,
      companySize: customerType === 'personal' ? 'individual' : companySize,
      notes,
    });
    if (!res.ok) {
      setError(res.message);
    }
  };

  // Already converted -> Welcome Customer Confirmation View
  if (registration.regStatus === 'converted_customer') {
    const linkedOrder = registration.orderId ? db.orders.find((o) => o.id === registration.orderId) : undefined;
    const linkedQuote = registration.quotationId ? db.quotations.find((q) => q.id === registration.quotationId) : undefined;
    return (
      <div className="max-w-[820px] mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="bg-white border border-[#A6F4C5] rounded-lg p-6 sm:p-8 space-y-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-7 h-7 text-[#027A48] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#027A48]">
                Hoàn tất 2/2 bước
              </p>
              <h1 className="text-2xl font-bold text-[#081B33] mt-0.5">
                Chào mừng bạn đã trở thành khách hàng NEXO ONE!
              </h1>
              <p className="text-sm text-[#475467] mt-1.5">
                Hồ sơ của <strong>{registration.companyName || registration.fullName}</strong> đã được tạo trong CRM, Cổng Khách hàng và gắn với dịch vụ đã đăng ký 1 chạm.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-[#F8FAFC] border border-[#E4E7EC] rounded-lg text-xs">
            <div>
              <p className="text-[#667085]">Mã đăng ký 1 chạm</p>
              <p className="font-mono font-bold text-[#081B33] mt-0.5">{registration.code}</p>
            </div>
            <div>
              <p className="text-[#667085]">Mã khách hàng</p>
              <p className="font-mono font-bold text-[#081B33] mt-0.5">{registration.customerId || '—'}</p>
            </div>
            <div>
              <p className="text-[#667085]">Tổ chức (Customer Portal)</p>
              <p className="font-semibold text-[#081B33] mt-0.5">{registration.companyName || registration.fullName}</p>
            </div>
            <div>
              <p className="text-[#667085]">Liên hệ</p>
              <p className="text-[#101828] mt-0.5">{registration.fullName} · {registration.phone}</p>
            </div>
            <div>
              <p className="text-[#667085]">Dịch vụ đã chọn</p>
              <p className="font-semibold text-[#101828] mt-0.5">{registration.productName}</p>
            </div>
            <div>
              <p className="text-[#667085]">{linkedOrder ? 'Đơn hàng chờ thanh toán' : 'Yêu cầu báo giá'}</p>
              <p className="font-mono font-bold text-[#155EEF] mt-0.5">
                {linkedOrder?.code || linkedQuote?.code || 'Đã ghi nhận'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/account"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
            >
              Vào Cổng Khách hàng <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to={linkedOrder ? '/account/orders' : '/account/quotations'}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#081B33] bg-white border border-[#D0D5DD] hover:bg-[#F9FAFB] rounded-md"
            >
              <FileText className="w-4 h-4" />
              {linkedOrder ? 'Xem đơn hàng & thanh toán Demo' : 'Xem yêu cầu báo giá'}
            </Link>
            <Link
              to="/services"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#155EEF] hover:underline"
            >
              Đăng ký thêm dịch vụ
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1080px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      {/* Instant Stage 1 Confirmation Banner */}
      <div className="p-4 sm:p-5 bg-[#EFFDF5] border border-[#A6F4C5] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#027A48] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-[#054F31]">
              Đã đăng ký giữ chỗ dịch vụ thành công chỉ với 1 chạm!
            </p>
            <p className="text-xs text-[#027A48] mt-0.5">
              Mã giữ chỗ <strong className="font-mono">{registration.code}</strong> đã được ghi nhận vào hệ thống. Chỉ cần hoàn tất thông tin bên dưới để trở thành khách hàng chính thức.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCopyCode}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#054F31] bg-white border border-[#A6F4C5] hover:bg-[#ECFDF3] rounded-md whitespace-nowrap"
        >
          <Copy className="w-3.5 h-3.5" />
          Sao chép link quay lại
        </button>
      </div>

      {/* 2-Step Progress */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="p-3.5 bg-white border border-[#A6F4C5] rounded-lg flex items-center gap-3">
          <CheckCircle2 className="w-4 h-4 text-[#027A48] shrink-0" />
          <div>
            <p className="font-bold text-[#081B33]">Bước 1: Đăng ký 1 chạm</p>
            <p className="text-[#667085]">Đã giữ chỗ {registration.productName}</p>
          </div>
        </div>
        <div className="p-3.5 bg-[#F8FAFF] border border-[#155EEF] rounded-lg flex items-center gap-3">
          <Zap className="w-4 h-4 text-[#155EEF] shrink-0" />
          <div>
            <p className="font-bold text-[#081B33]">Bước 2: Khai báo thông tin khách hàng</p>
            <p className="text-[#475467]">Hoàn tất để kích hoạt Cổng Khách hàng &amp; đơn hàng</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Stage 2 Customer Info Form */}
        <form onSubmit={handleComplete} className="lg:col-span-8 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-5">
          <div>
            <h1 className="text-xl font-bold text-[#081B33]">Khai báo thông tin để trở thành khách hàng</h1>
            <p className="text-xs text-[#667085] mt-1">
              Thông tin này dùng để khởi tạo tài khoản khách hàng, hồ sơ tổ chức và đơn hàng/báo giá tương ứng (Demo Mode).
            </p>
          </div>

          {/* Customer Type Toggle */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setCustomerType('business')}
              className={`p-3 rounded-md border text-left flex items-center gap-2.5 text-sm font-semibold transition-colors ${
                customerType === 'business'
                  ? 'border-[#155EEF] bg-[#EFF5FF] text-[#155EEF]'
                  : 'border-[#E4E7EC] text-[#344054] hover:border-slate-300'
              }`}
            >
              <Building2 className="w-4 h-4" />
              Doanh nghiệp
            </button>
            <button
              type="button"
              onClick={() => setCustomerType('personal')}
              className={`p-3 rounded-md border text-left flex items-center gap-2.5 text-sm font-semibold transition-colors ${
                customerType === 'personal'
                  ? 'border-[#155EEF] bg-[#EFF5FF] text-[#155EEF]'
                  : 'border-[#E4E7EC] text-[#344054] hover:border-slate-300'
              }`}
            >
              <User className="w-4 h-4" />
              Cá nhân
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#344054]">
                Họ và tên người liên hệ *
              </label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Minh Anh"
                className="w-full px-3 py-2.5 text-sm border border-[#D0D5DD] rounded-md outline-none focus:border-[#155EEF]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#344054]">
                Số điện thoại *
              </label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0901 234 567"
                className="w-full px-3 py-2.5 text-sm border border-[#D0D5DD] rounded-md outline-none focus:border-[#155EEF]"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold text-[#344054]">
                Email nhận thông báo &amp; kích hoạt dịch vụ *
              </label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="lienhe@congty.vn"
                className="w-full px-3 py-2.5 text-sm border border-[#D0D5DD] rounded-md outline-none focus:border-[#155EEF]"
              />
            </div>

            {customerType === 'business' && (
              <>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#344054]">
                    Tên doanh nghiệp / thương hiệu *
                  </label>
                  <input
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Công ty TNHH ABC Việt Nam"
                    className="w-full px-3 py-2.5 text-sm border border-[#D0D5DD] rounded-md outline-none focus:border-[#155EEF]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#344054]">
                    Mã số thuế (không bắt buộc)
                  </label>
                  <input
                    value={taxCode}
                    onChange={(e) => setTaxCode(e.target.value)}
                    placeholder="0312345678"
                    className="w-full px-3 py-2.5 text-sm font-mono border border-[#D0D5DD] rounded-md outline-none focus:border-[#155EEF]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-[#344054]">
                    Quy mô doanh nghiệp
                  </label>
                  <select
                    value={companySize}
                    onChange={(e) => setCompanySize(e.target.value as typeof companySize)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#D0D5DD] rounded-md outline-none focus:border-[#155EEF]"
                  >
                    <option value="startup">Startup (1–10 nhân sự)</option>
                    <option value="sme">SME (11–100 nhân sự)</option>
                    <option value="enterprise">Enterprise (100+ nhân sự)</option>
                  </select>
                </div>
              </>
            )}

            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold text-[#344054]">
                Địa chỉ / khu vực triển khai
              </label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="TP. Hồ Chí Minh / Hà Nội..."
                className="w-full px-3 py-2.5 text-sm border border-[#D0D5DD] rounded-md outline-none focus:border-[#155EEF]"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label className="block text-xs font-semibold text-[#344054]">
                Ghi chú nhu cầu hoặc khung giờ liên hệ
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ví dụ: Cần triển khai trong tháng này, ưu tiên tư vấn qua Zalo/Email..."
                className="w-full px-3 py-2.5 text-sm border border-[#D0D5DD] rounded-md outline-none focus:border-[#155EEF]"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#475467] cursor-pointer">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-0.5 rounded border-[#D0D5DD]"
            />
            <span>
              Tôi đồng ý tạo hồ sơ khách hàng Demo Mode trên NEXO ONE để quản lý dịch vụ đã đăng ký. (Chưa thu phí tự động.)
            </span>
          </label>

          {error && <p className="text-xs font-medium text-[#B42318]">{error}</p>}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
            >
              <CheckCircle2 className="w-4 h-4" />
              Hoàn tất &amp; Trở thành Khách hàng
            </button>
            <button
              type="button"
              onClick={handleSaveDraft}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-sm font-semibold text-[#081B33] bg-white border border-[#D0D5DD] hover:bg-[#F9FAFB] rounded-md"
            >
              <Save className="w-4 h-4" />
              Lưu nháp
            </button>
          </div>
        </form>

        {/* Reserved Service Summary */}
        <aside className="lg:col-span-4 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#081B33]">Dịch vụ đã giữ chỗ</h2>
            <span className="text-xs font-mono font-semibold text-[#155EEF]">{registration.code}</span>
          </div>

          <div className="pb-4 border-b border-[#E4E7EC] space-y-1">
            <p className="text-xs font-mono text-[#667085]">{registration.productCode}</p>
            <p className="text-base font-bold text-[#101828]">{registration.productName}</p>
            <p className="text-xs text-[#667085]">
              {registration.planName} · Chu kỳ: {registration.billingCycle} · SL: {registration.quantity}
            </p>
            {typeof registration.selectedConfig?.domain === 'string' && (
              <p className="text-xs font-mono text-[#081B33] pt-1">
                Tên miền: {registration.selectedConfig.domain}
              </p>
            )}
          </div>

          {registration.requiresQuote ? (
            <div className="text-xs text-[#92400E] bg-[#FFFBEB] border border-amber-200 rounded-md p-3">
              Dịch vụ cần báo giá tùy chỉnh. Sau khi bạn khai báo thông tin, hệ thống sẽ tạo sẵn yêu cầu báo giá trong Cổng Khách hàng.
            </div>
          ) : (
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#667085]">Đơn giá tham khảo</span>
                <span className="font-mono tabular-nums text-[#101828]">
                  {formatMoney(registration.unitPrice * registration.quantity, currency, db.currencies)}
                </span>
              </div>
              {registration.setupFee > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#667085]">Phí khởi tạo</span>
                  <span className="font-mono tabular-nums text-[#101828]">
                    {formatMoney(registration.setupFee * registration.quantity, currency, db.currencies)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#667085]">Thuế VAT ({taxRate}%)</span>
                <span className="font-mono tabular-nums text-[#101828]">
                  {formatMoney(estTotal - estSubtotal, currency, db.currencies)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E4E7EC] text-sm font-bold text-[#081B33]">
                <span>Dự toán tạm tính</span>
                <span className="font-mono tabular-nums text-[#155EEF]">
                  {formatMoney(estTotal, currency, db.currencies)}
                </span>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-[#E4E7EC] space-y-2 text-xs text-[#667085]">
            <p className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#155EEF]" />
              Giữ chỗ đến: {new Date(registration.expiresAt).toLocaleString('vi-VN')}
            </p>
            <p className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#027A48]" />
              Chưa phát sinh thanh toán cho đến khi bạn xác nhận trong Cổng Khách hàng.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
