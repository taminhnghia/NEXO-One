import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Trash2, ShoppingBag, CheckCircle2, XCircle, Clock, ArrowRight, AlertTriangle } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { useAuth } from '../../contexts/AuthContext';
import { calculateCartPricing } from '../../utils/pricing';
import { formatMoney, genId } from '../../utils/format';
import { checkoutSchema } from '../../utils/validators';
import { demoPaymentAdapter, type PaymentOutcome } from '../../repositories/adapters';
import { CLIENT_ENV } from '../../config/env';
import {
  fetchVerifiedOrderReceipt,
  getAuthBearerHeader,
  type VerifiedOrderReceiptResult,
} from '../../services/firestoreBusinessService';
import { PaymentMethodPanel } from '../../components/checkout/PaymentMethodPanel';

export const CartPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const cart = useNexoStore((s) => s.cart);
  const currency = useNexoStore((s) => s.currency);
  const appliedCouponCode = useNexoStore((s) => s.appliedCouponCode);
  const updateCartQty = useNexoStore((s) => s.updateCartQty);
  const removeFromCart = useNexoStore((s) => s.removeFromCart);
  const applyCoupon = useNexoStore((s) => s.applyCoupon);
  const addToast = useNexoStore((s) => s.addToast);

  const [couponInput, setCouponInput] = useState(appliedCouponCode || '');
  const activeCoupon = appliedCouponCode
    ? db.coupons.find((c) => c.code.toUpperCase() === appliedCouponCode.toUpperCase()) || null
    : null;

  const pricing = calculateCartPricing(cart, db.taxSettings, activeCoupon, currency, db.currencies);
  const quoteItems = cart.filter((i) => i.requiresQuote);
  const billableItems = cart.filter((i) => !i.requiresQuote);

  const handleCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCoupon(couponInput.trim() || null);
    addToast({ type: res.ok ? 'success' : 'error', title: res.message });
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <h1 className="text-2xl sm:text-3xl font-bold text-[#081B33]">Giỏ hàng ({cart.length})</h1>

      {cart.length === 0 ? (
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-12 text-center">
          <ShoppingBag className="w-10 h-10 text-[#667085] mx-auto" />
          <p className="text-sm text-[#667085] mt-3">Giỏ hàng của bạn đang trống.</p>
          <div className="mt-5 flex justify-center gap-3">
            <Link to="/services" className="px-4 py-2 text-sm font-semibold text-white bg-[#155EEF] rounded-md">Xem dịch vụ</Link>
            <Link to="/marketplace" className="px-4 py-2 text-sm font-semibold border border-[#E4E7EC] rounded-md">Vào Marketplace</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC]">
              {cart.map((item) => {
                const addonSum = item.selectedAddons.reduce((s, a) => s + a.price, 0);
                const lineTotal = (item.unitPrice + item.setupFee + addonSum) * item.quantity;
                return (
                  <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[11px] font-mono text-[#667085]">{item.productCode} · {item.serviceType}</p>
                      <h2 className="text-sm font-bold text-[#101828] mt-0.5">{item.productName}</h2>
                      <p className="text-xs text-[#667085] mt-0.5">
                        {item.planName || 'Standard'} · {item.billingCycle}
                        {item.selectedAddons.length > 0 && ` · Add-ons: ${item.selectedAddons.map((a) => a.name).join(', ')}`}
                      </p>
                      {item.requiresQuote && (
                        <p className="text-xs text-[#D97706] mt-1 font-medium">Yêu cầu báo giá riêng — tách khỏi thanh toán trực tiếp</p>
                      )}
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="flex items-center border border-[#E4E7EC] rounded-md">
                        <button onClick={() => updateCartQty(item.id, item.quantity - 1)} className="px-2.5 py-1 text-sm">-</button>
                        <span className="px-2.5 py-1 text-sm font-mono tabular-nums">{item.quantity}</span>
                        <button onClick={() => updateCartQty(item.id, item.quantity + 1)} className="px-2.5 py-1 text-sm">+</button>
                      </div>
                      <span className="text-sm font-bold font-mono tabular-nums w-28 text-right text-[#081B33]">
                        {item.requiresQuote ? 'Báo giá' : formatMoney(lineTotal, currency, db.currencies)}
                      </span>
                      <button onClick={() => removeFromCart(item.id)} className="p-1.5 text-[#667085] hover:text-[#DC2626]" aria-label="Xóa mục">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {quoteItems.length > 0 && (
              <div className="p-4 bg-[#FFFBEB] border border-amber-200 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs text-[#92400E]">
                <p>Có {quoteItems.length} hạng mục yêu cầu báo giá. Hãy tách chúng sang yêu cầu báo giá riêng.</p>
                <Link to="/quote" className="font-semibold underline">Gửi yêu cầu báo giá</Link>
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
            <h2 className="text-base font-bold text-[#081B33]">
              {CLIENT_ENV.isDemo ? 'Tóm tắt đơn hàng (Demo)' : 'Tóm tắt đơn hàng (Dự kiến)'}
            </h2>

            <form onSubmit={handleCoupon} className="flex gap-2">
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Mã giảm giá"
                className="flex-1 min-w-0 px-3 py-2 text-xs border border-[#E4E7EC] rounded-md uppercase font-mono"
              />
              <button type="submit" className="px-3 py-2 text-xs font-semibold border border-[#E4E7EC] rounded-md hover:border-[#155EEF]">
                Áp dụng
              </button>
            </form>
            {CLIENT_ENV.isDemo && (
              <p className="text-[11px] text-[#667085]">Mã thử nghiệm: NEXO10, WELCOME200, CLOUD15, MARKET50K</p>
            )}

            <div className="space-y-2 pt-3 border-t border-[#E4E7EC] text-xs">
              <div className="flex justify-between">
                <span className="text-[#667085]">Tiền dịch vụ kỳ đầu</span>
                <span className="font-mono tabular-nums">{formatMoney(pricing.subtotalFirstPayment, currency, db.currencies)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#667085]">Phí khởi tạo</span>
                <span className="font-mono tabular-nums">{formatMoney(pricing.setupFeesTotal, currency, db.currencies)}</span>
              </div>
              {pricing.discountAmount > 0 && (
                <div className="flex justify-between text-[#16A34A]">
                  <span>Giảm giá ({pricing.couponCode})</span>
                  <span className="font-mono tabular-nums">-{formatMoney(pricing.discountAmount, currency, db.currencies)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#667085]">Thuế VAT ({pricing.taxRate}%)</span>
                <span className="font-mono tabular-nums">{formatMoney(pricing.taxAmount, currency, db.currencies)}</span>
              </div>
              {pricing.adBudgetSeparated > 0 && (
                <div className="flex justify-between text-[#D97706]">
                  <span>Ngân sách Ads (tách riêng)</span>
                  <span className="font-mono tabular-nums">{formatMoney(pricing.adBudgetSeparated, currency, db.currencies)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-dashed border-[#E4E7EC] text-[#667085]">
                <span>Dự kiến năm đầu</span>
                <span className="font-mono tabular-nums">{formatMoney(pricing.totalAnnualizedFirstYear, currency, db.currencies)}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E4E7EC] flex justify-between items-baseline">
              <span className="text-sm font-semibold text-[#101828]">Tổng dự kiến</span>
              <span className="text-xl font-bold font-mono tabular-nums text-[#155EEF]">
                {formatMoney(pricing.totalFirstPayment, currency, db.currencies)}
              </span>
            </div>
            {!CLIENT_ENV.isDemo && (
              <p className="text-[11px] text-[#667085]">Giá chính thức sẽ được máy chủ xác minh lại từ bảng giá đã phê duyệt khi gửi đơn.</p>
            )}

            {billableItems.length > 0 ? (
              <Link
                to="/checkout"
                className="w-full py-3 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
              >
                Tiến hành gửi đơn <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                to="/quote"
                className="w-full py-3 block text-center text-sm font-semibold text-white bg-[#155EEF] rounded-md"
              >
                Gửi yêu cầu báo giá
              </Link>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};

export const CheckoutPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const cart = useNexoStore((s) => s.cart);
  const currency = useNexoStore((s) => s.currency);
  const appliedCouponCode = useNexoStore((s) => s.appliedCouponCode);
  const placeDemoOrder = useNexoStore((s) => s.placeDemoOrder);
  const clearCart = useNexoStore((s) => s.clearCart);
  const addToast = useNexoStore((s) => s.addToast);
  const { member } = useAuth();
  const navigate = useNavigate();

  const billableItems = cart.filter((i) => !i.requiresQuote);
  const activeCoupon = appliedCouponCode
    ? db.coupons.find((c) => c.code.toUpperCase() === appliedCouponCode.toUpperCase()) || null
    : null;
  const pricing = calculateCartPricing(billableItems, db.taxSettings, activeCoupon, currency, db.currencies);

  const [customerType, setCustomerType] = useState<'personal' | 'business'>('business');
  const [fullName, setFullName] = useState(() => member?.displayName || (CLIENT_ENV.isDemo ? 'Lê Hoàng Nam' : ''));
  const [email, setEmail] = useState(() => member?.email || (CLIENT_ENV.isDemo ? 'nam.roar@example.com' : ''));
  const [phone, setPhone] = useState(() => member?.phone || (CLIENT_ENV.isDemo ? '0901000003' : ''));
  const [companyName, setCompanyName] = useState(() => member?.companyName || (CLIENT_ENV.isDemo ? 'ROAR Coffee' : ''));
  const [taxCode, setTaxCode] = useState(() => (CLIENT_ENV.isDemo ? '0300000001-DEMO' : ''));
  const [billingAddress, setBillingAddress] = useState(() => (CLIENT_ENV.isDemo ? 'TP. Hồ Chí Minh (Demo)' : ''));
  const [deploymentNotes, setDeploymentNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'quote_only' | 'demo_sim' | 'bank_transfer' | 'vietqr' | 'vnpay' | 'payos' | 'card'>(
    CLIENT_ENV.isDemo ? 'demo_sim' : 'quote_only'
  );
  const [simOutcome, setSimOutcome] = useState<PaymentOutcome>('success');
  const [acceptTerms, setAcceptTerms] = useState(CLIENT_ENV.isDemo);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Stable idempotency key per checkout form session prevents duplicate orders on double-click/retry
  const idempotencyKey = useMemo(
    () => `ord-${Date.now()}-${billableItems.map((i) => `${i.productId}:${i.quantity}`).join('|').slice(0, 48)}`,
    [billableItems.length]
  );

  if (billableItems.length === 0) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-sm text-[#667085]">Chưa có sản phẩm thanh toán trực tiếp trong giỏ hàng.</p>
        <Link to="/services" className="inline-block px-4 py-2 text-sm font-semibold text-white bg-[#155EEF] rounded-md">
          Chọn dịch vụ
        </Link>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = checkoutSchema.safeParse({
      customerType,
      fullName,
      email,
      phone,
      companyName,
      taxCode,
      billingAddress,
      deploymentNotes,
      paymentMethod: paymentMethod === 'quote_only' ? 'bank_transfer' : paymentMethod,
      acceptTerms,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || 'Vui lòng kiểm tra lại thông tin.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);

    // PRE-COMMERCIAL & COMMERCIAL: strictly require confirmed server DB persistence.
    // NEVER fall back to placeDemoOrder or fake order success!
    if (!CLIENT_ENV.isDemo) {
      try {
        const authHeader = await getAuthBearerHeader();
        const resp = await fetch('/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Idempotency-Key': idempotencyKey,
            ...authHeader,
          },
          body: JSON.stringify({
            customerType,
            fullName: fullName.trim(),
            email: email.trim(),
            phone: phone.trim(),
            companyName: companyName.trim(),
            taxCode: taxCode.trim(),
            billingAddress: billingAddress.trim(),
            deploymentNotes: deploymentNotes.trim(),
            couponCode: appliedCouponCode || undefined,
            paymentMethod: paymentMethod === 'demo_sim' ? 'quote_only' : paymentMethod,
            // Send identifiers & quantities ONLY — server calculates authoritative prices.
            items: billableItems.map((i) => ({
              productId: i.productId,
              planId: i.planName || undefined,
              billingCycle:
                i.billingCycle === 'one_time' ||
                i.billingCycle === 'monthly' ||
                i.billingCycle === 'quarterly' ||
                i.billingCycle === 'annually' ||
                i.billingCycle === 'project'
                  ? i.billingCycle
                  : 'monthly',
              quantity: i.quantity,
              addonIds: i.selectedAddons.map((a) => a.id),
            })),
            expectedTotalFirstPayment: Math.round(pricing.totalFirstPayment),
          }),
        });

        const payload = (await resp.json()) as {
          ok?: boolean;
          orderCode?: string;
          persisted?: boolean;
          receiptToken?: string;
          data?: { orderCode?: string; persisted?: boolean; receiptToken?: string };
          message?: string;
          error?: string;
          code?: string;
        };

        const confirmedCode = payload.data?.orderCode || payload.orderCode;
        const confirmedPersisted = payload.data?.persisted === true || payload.persisted === true;
        const receiptToken = payload.data?.receiptToken || payload.receiptToken;

        if (!resp.ok || !payload.ok || !confirmedCode || !confirmedPersisted) {
          setErrorMsg(
            payload.message ||
              payload.error ||
              'Hệ thống chưa xác nhận lưu đơn hàng vào cơ sở dữ liệu. Giỏ hàng của bạn vẫn được giữ nguyên.'
          );
          return;
        }

        if (receiptToken) {
          try {
            sessionStorage.setItem(`nexo_receipt_${confirmedCode}`, receiptToken);
          } catch {
            // ignore storage quota errors
          }
        }

        clearCart();
        addToast({
          type: 'success',
          title: `Đã lưu đơn hàng ${confirmedCode} (Chờ xác nhận thanh toán)`,
        });
        navigate(`/order-success?order=${encodeURIComponent(confirmedCode)}`);
        return;
      } catch {
        setErrorMsg(
          'Không thể kết nối máy chủ đặt hàng để lưu đơn. Giỏ hàng của bạn vẫn được giữ nguyên, vui lòng thử lại.'
        );
        return;
      } finally {
        setSubmitting(false);
      }
    }

    // Explicit DEMO mode only
    try {
      const result = await demoPaymentAdapter.processPayment({
        orderCode: 'PREVIEW',
        amountVnd: pricing.totalFirstPayment,
        method: paymentMethod === 'quote_only' ? 'demo_sim' : paymentMethod,
        simulatedOutcome: simOutcome,
      });
      const order = placeDemoOrder({
        customerType,
        fullName,
        email,
        phone,
        companyName,
        taxCode,
        billingAddress,
        deploymentNotes,
        paymentMethod: paymentMethod === 'quote_only' ? 'demo_sim' : paymentMethod,
        simulatedOutcome: result.status,
        pricing,
        items: billableItems,
      });
      addToast({
        type: result.status === 'success' ? 'success' : result.status === 'pending' ? 'info' : 'error',
        title: result.message,
      });
      navigate(`/order-success?order=${order.code}&status=${result.status}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-2xl sm:text-3xl font-bold text-[#081B33] mb-6">
        {CLIENT_ENV.isDemo ? 'Thanh toán (Demo Payment)' : 'Gửi yêu cầu đặt hàng'}
      </h1>
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-5">
          {!CLIENT_ENV.isDemo && (
            <div className="p-3.5 bg-[#FFFBEB] border border-amber-200 rounded-md flex items-start gap-2 text-xs text-[#92400E]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                NEXO ONE đang ở giai đoạn <strong>Pre-Commercial</strong>: chưa thu tiền trực tuyến tự động và chưa xuất
                hóa đơn VAT. Mọi đơn hàng được ghi nhận ở trạng thái <strong>Chờ xác nhận</strong>.
              </p>
            </div>
          )}

          {errorMsg && (
            <p className="p-3 bg-red-50 border border-red-200 text-xs text-[#DC2626] rounded-md">{errorMsg}</p>
          )}

          <div className="inline-flex p-1 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md text-xs">
            <button type="button" onClick={() => setCustomerType('business')} className={`px-4 py-1.5 rounded font-medium ${customerType === 'business' ? 'bg-[#155EEF] text-white' : ''}`}>Doanh nghiệp</button>
            <button type="button" onClick={() => setCustomerType('personal')} className={`px-4 py-1.5 rounded font-medium ${customerType === 'personal' ? 'bg-[#155EEF] text-white' : ''}`}>Cá nhân</button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div><label className="text-xs font-semibold text-[#344054]">Họ tên người đặt *</label><input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md" /></div>
            <div><label className="text-xs font-semibold text-[#344054]">Email nhận thông báo *</label><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md" /></div>
            <div><label className="text-xs font-semibold text-[#344054]">Số điện thoại *</label><input required value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md" /></div>
            {customerType === 'business' && (
              <>
                <div><label className="text-xs font-semibold text-[#344054]">Tên doanh nghiệp</label><input value={companyName} onChange={(e) => setCompanyName(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md" /></div>
                <div><label className="text-xs font-semibold text-[#344054]">Mã số thuế</label><input value={taxCode} onChange={(e) => setTaxCode(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md" /></div>
              </>
            )}
            <div className="sm:col-span-2"><label className="text-xs font-semibold text-[#344054]">Địa chỉ xuất chứng từ</label><input value={billingAddress} onChange={(e) => setBillingAddress(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md" /></div>
            <div className="sm:col-span-2"><label className="text-xs font-semibold text-[#344054]">Ghi chú triển khai</label><textarea rows={2} value={deploymentNotes} onChange={(e) => setDeploymentNotes(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md" /></div>
          </div>

          <div className="pt-4 border-t border-[#E4E7EC] space-y-3">
            <h2 className="text-sm font-bold text-[#101828]">
              {CLIENT_ENV.isDemo ? 'Phương thức thanh toán (Chỉ mô phỏng Demo)' : 'Hình thức xử lý đơn hàng'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {!CLIENT_ENV.isDemo ? (
                <>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('quote_only')}
                    className={`p-3 text-left rounded-md border ${paymentMethod === 'quote_only' ? 'border-[#155EEF] bg-[#EFF5FF] text-[#155EEF] font-semibold' : 'border-[#E4E7EC]'}`}
                  >
                    Yêu cầu báo giá &amp; Xác nhận đơn (Khuyến nghị)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('bank_transfer')}
                    className={`p-3 text-left rounded-md border ${paymentMethod === 'bank_transfer' ? 'border-[#155EEF] bg-[#EFF5FF] text-[#155EEF] font-semibold' : 'border-[#E4E7EC]'}`}
                  >
                    Chuyển khoản doanh nghiệp (Chờ hướng dẫn)
                  </button>
                </>
              ) : (
                ([
                  ['demo_sim', 'Demo Payment (Kích hoạt)'],
                  ['bank_transfer', 'Chuyển khoản (Chưa cấu hình)'],
                  ['vietqr', 'VietQR (Demo)'],
                  ['vnpay', 'VNPay (Chưa cấu hình)'],
                  ['payos', 'PayOS (Chưa cấu hình)'],
                  ['card', 'Thẻ QT (Chưa cấu hình)'],
                ] as const).map(([k, l]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPaymentMethod(k)}
                    className={`p-2.5 text-left rounded-md border ${paymentMethod === k ? 'border-[#155EEF] bg-[#EFF5FF] text-[#155EEF] font-semibold' : 'border-[#E4E7EC]'}`}
                  >
                    {l}
                  </button>
                ))
              )}
            </div>

            {CLIENT_ENV.isDemo && (
              <div className="p-3.5 bg-[#F7F9FC] border border-[#E4E7EC] rounded-md space-y-2">
                <p className="text-xs font-semibold text-[#101828]">Chọn kết quả thanh toán mô phỏng (QA Testing):</p>
                <div className="flex flex-wrap gap-2 text-xs">
                  {([
                    ['success', 'Thành công (Tạo Order + Sub/Project)'],
                    ['pending', 'Chờ xử lý'],
                    ['failed', 'Thất bại'],
                    ['cancelled', 'Đã hủy'],
                  ] as const).map(([k, l]) => (
                    <label key={k} className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="radio" checked={simOutcome === k} onChange={() => setSimOutcome(k)} className="accent-[#155EEF]" />
                      <span>{l}</span>
                    </label>
                  ))}
                </div>
                <p className="text-[11px] text-[#667085]">Không tạo mã QR ngân hàng thật và không phát sinh giao dịch tiền thật.</p>
              </div>
            )}

            <PaymentMethodPanel
              currency={currency}
              contractTotal={pricing.totalFirstPayment}
              dueNow={pricing.totalFirstPayment}
            />
          </div>

          <label className="flex items-start gap-2 text-xs text-[#344054]">
            <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} className="mt-0.5 accent-[#155EEF]" />
            <span>
              {CLIENT_ENV.isDemo
                ? 'Tôi hiểu đây là giao dịch mô phỏng (Demo Mode) và đồng ý điều khoản thử nghiệm.'
                : 'Tôi xác nhận thông tin đặt hàng chính xác và hiểu đơn hàng cần nhân sự NEXO ONE xác nhận trước khi thanh toán.'}
            </span>
          </label>
        </div>

        <aside className="lg:col-span-5 bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4">
          <h2 className="text-base font-bold text-[#081B33]">Chi tiết đơn hàng</h2>
          <div className="divide-y divide-[#E4E7EC] text-xs">
            {billableItems.map((i) => (
              <div key={i.id} className="py-2.5 flex justify-between gap-2">
                <span>{i.productName} × {i.quantity}</span>
                <span className="font-mono tabular-nums shrink-0">{formatMoney((i.unitPrice + i.setupFee) * i.quantity, currency, db.currencies)}</span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-[#E4E7EC] space-y-1.5 text-xs">
            <div className="flex justify-between"><span>Tạm tính</span><span className="font-mono tabular-nums">{formatMoney(pricing.subtotalFirstPayment + pricing.setupFeesTotal, currency, db.currencies)}</span></div>
            {pricing.discountAmount > 0 && <div className="flex justify-between text-[#16A34A]"><span>Giảm giá</span><span className="font-mono tabular-nums">-{formatMoney(pricing.discountAmount, currency, db.currencies)}</span></div>}
            <div className="flex justify-between"><span>VAT ({pricing.taxRate}%)</span><span className="font-mono tabular-nums">{formatMoney(pricing.taxAmount, currency, db.currencies)}</span></div>
            <div className="flex justify-between text-base font-bold text-[#081B33] pt-2 border-t border-[#E4E7EC]">
              <span>Tổng dự kiến ({currency})</span>
              <span className="font-mono tabular-nums text-[#155EEF]">{formatMoney(pricing.totalFirstPayment, currency, db.currencies)}</span>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md disabled:opacity-60"
          >
            {submitting
              ? 'Đang gửi và xác minh máy chủ...'
              : CLIENT_ENV.isDemo
              ? 'Xác nhận đặt hàng (Demo)'
              : 'Gửi đơn hàng chờ xác nhận'}
          </button>
        </aside>
      </form>
    </div>
  );
};

export const OrderSuccessPage: React.FC = () => {
  const [params] = useSearchParams();
  const orderCode = (params.get('order') || '').trim();
  const demoStatus = params.get('status') || 'success';

  const [loading, setLoading] = useState(!CLIENT_ENV.isDemo);
  const [result, setResult] = useState<VerifiedOrderReceiptResult | null>(null);

  React.useEffect(() => {
    if (CLIENT_ENV.isDemo) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    let receiptToken: string | null = null;
    try {
      receiptToken = orderCode ? sessionStorage.getItem(`nexo_receipt_${orderCode}`) : null;
    } catch {
      receiptToken = null;
    }
    fetchVerifiedOrderReceipt(orderCode, receiptToken)
      .then((res) => {
        if (!cancelled) setResult(res);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderCode]);

  if (loading) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-center space-y-3">
          <Clock className="w-10 h-10 mx-auto text-[#155EEF] animate-pulse" />
          <h1 className="text-lg font-bold text-[#081B33]">Đang xác minh đơn hàng từ máy chủ...</h1>
          <p className="text-xs text-[#667085]">Hệ thống đang kiểm tra trạng thái thực tế trong cơ sở dữ liệu.</p>
        </div>
      </div>
    );
  }

  const effectiveState: VerifiedOrderReceiptResult['state'] = CLIENT_ENV.isDemo
    ? demoStatus === 'success'
      ? 'verified'
      : demoStatus === 'pending'
      ? 'pending_review'
      : 'cancelled'
    : result?.state || 'not_found';

  const viewMap: Record<
    VerifiedOrderReceiptResult['state'],
    { title: string; color: string; desc: string; icon: 'ok' | 'pending' | 'err' }
  > = {
    verified: {
      title: CLIENT_ENV.isDemo ? 'Đặt hàng & Thanh toán Demo thành công' : 'Đơn hàng đã được xác minh',
      color: 'text-[#16A34A]',
      desc: 'Đơn hàng đã hoàn tất xác nhận từ máy chủ.',
      icon: 'ok',
    },
    pending_review: {
      title: 'Đã ghi nhận đơn hàng — Chờ xác nhận',
      color: 'text-[#D97706]',
      desc: 'Đơn hàng chưa ghi nhận thanh toán trực tuyến và chưa xuất hóa đơn VAT. Nhân sự NEXO ONE sẽ xác minh và phản hồi.',
      icon: 'pending',
    },
    awaiting_payment: {
      title: 'Đơn hàng đang chờ xác minh thanh toán',
      color: 'text-[#D97706]',
      desc: 'Vui lòng theo dõi hướng dẫn thanh toán từ nhân sự phụ trách.',
      icon: 'pending',
    },
    processing: {
      title: 'Đơn hàng đang được xử lý triển khai',
      color: 'text-[#155EEF]',
      desc: 'Đội ngũ vận hành đã tiếp nhận và đang triển khai đơn hàng của bạn.',
      icon: 'pending',
    },
    cancelled: {
      title: 'Đơn hàng đã hủy hoặc chưa hoàn tất',
      color: 'text-[#DC2626]',
      desc: 'Giao dịch chưa hoàn tất. Bạn có thể liên hệ hỗ trợ hoặc đặt lại.',
      icon: 'err',
    },
    unauthorized: {
      title: 'Cần xác thực quyền xem đơn hàng',
      color: 'text-[#D97706]',
      desc: result?.message || 'Không thể hiển thị thông tin đơn hàng chỉ từ đường dẫn công khai.',
      icon: 'err',
    },
    not_found: {
      title: 'Không tìm thấy đơn hàng',
      color: 'text-[#DC2626]',
      desc: result?.message || 'Mã đơn hàng không tồn tại hoặc đã hết hạn xác minh.',
      icon: 'err',
    },
    db_unavailable: {
      title: 'Chưa thể xác minh từ cơ sở dữ liệu',
      color: 'text-[#DC2626]',
      desc: result?.message || 'Hệ thống cơ sở dữ liệu máy chủ tạm thời chưa khả dụng.',
      icon: 'err',
    },
  };

  const view = viewMap[effectiveState];
  const Icon = view.icon === 'ok' ? CheckCircle2 : view.icon === 'pending' ? Clock : XCircle;

  return (
    <div className="max-w-lg mx-auto px-4 py-16">
      <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-center space-y-4">
        <Icon className={`w-12 h-12 mx-auto ${view.color}`} />
        <h1 className="text-xl font-bold text-[#081B33]">{view.title}</h1>
        {orderCode && <p className="text-sm font-mono text-[#155EEF]">Mã đơn: {orderCode}</p>}
        {typeof result?.totalFirstPayment === 'number' && result.totalFirstPayment > 0 && (
          <p className="text-xs font-mono text-[#344054]">
            Tổng dự kiến: {result.totalFirstPayment.toLocaleString('vi-VN')} {result.currency || 'VND'}
          </p>
        )}
        <p className="text-xs text-[#667085]">{view.desc}</p>
        <div className="pt-4 flex flex-wrap justify-center gap-2.5 text-xs">
          <Link to="/account/orders" className="px-4 py-2.5 font-semibold text-white bg-[#155EEF] rounded-md">
            Xem trong My Nexo
          </Link>
          <Link to="/services" className="px-4 py-2.5 font-medium border border-[#E4E7EC] rounded-md">
            Tiếp tục khám phá
          </Link>
          <Link to="/support" className="px-4 py-2.5 font-medium border border-[#E4E7EC] rounded-md">
            Liên hệ hỗ trợ
          </Link>
          <Link to="/" className="px-4 py-2.5 font-medium text-[#667085] hover:text-[#101828]">
            Trang chủ
          </Link>
        </div>
      </div>
    </div>
  );
};

export const QuoteRequestPage: React.FC = () => {
  const [params] = useSearchParams();
  const db = useNexoStore((s) => s.db);
  const createQuotation = useNexoStore((s) => s.createQuotation);
  const navigate = useNavigate();

  const resolveSelectionKey = (rawSlug: string | null): string => {
    const slug = (rawSlug || '').trim().toLowerCase();
    if (slug) {
      const eco = db.ecosystemProducts.find(
        (e) =>
          e.slug.toLowerCase() === slug ||
          e.id.toLowerCase() === slug ||
          e.code.toLowerCase() === slug
      );
      if (eco) return `eco:${eco.id}`;

      const prod = db.products.find(
        (p) =>
          p.slug.toLowerCase() === slug ||
          p.id.toLowerCase() === slug ||
          p.code.toLowerCase() === slug
      );
      if (prod) return `prod:${prod.id}`;
    }
    const fallback = db.products[0];
    return fallback ? `prod:${fallback.id}` : '';
  };

  const queryProduct = params.get('product') || params.get('service') || params.get('ecosystem');
  const [selectedKey, setSelectedKey] = useState<string>(() => resolveSelectionKey(queryProduct));
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [quoteCode, setQuoteCode] = useState('');

  React.useEffect(() => {
    if (queryProduct) {
      setSelectedKey(resolveSelectionKey(queryProduct));
    }
  }, [queryProduct, db.ecosystemProducts, db.products]);

  const selectedInfo = React.useMemo(() => {
    if (selectedKey.startsWith('eco:')) {
      const ecoId = selectedKey.slice(4);
      const eco = db.ecosystemProducts.find((e) => e.id === ecoId);
      if (eco) {
        return {
          kind: 'eco' as const,
          code: eco.code,
          name: eco.name,
          subtitle: `${eco.category} · ${eco.market}`,
          description: eco.description,
          pricingHint: eco.pricingSummary,
          linkedProductId: db.products.find((p) => p.serviceType === 'SAAS' || p.serviceType === 'CUSTOM_QUOTE')?.id || db.products[0]?.id,
          unitPrice: 0,
          setupFee: 0,
          billingCycle: 'monthly' as const,
        };
      }
    }
    const prodId = selectedKey.startsWith('prod:') ? selectedKey.slice(5) : selectedKey;
    const p = db.products.find((x) => x.id === prodId) || db.products[0];
    if (p) {
      return {
        kind: 'prod' as const,
        code: p.code,
        name: p.name,
        subtitle: `${p.subcategory} · ${p.serviceType}`,
        description: p.shortDescription,
        pricingHint: p.requiresQuote ? 'Báo giá theo yêu cầu' : undefined,
        linkedProductId: p.id,
        unitPrice: p.basePrice > 0 ? p.basePrice : 0,
        setupFee: p.setupFee,
        billingCycle: (p.serviceType === 'PROJECT' || p.serviceType === 'CUSTOM_QUOTE' ? 'project' : 'monthly') as 'project' | 'monthly',
      };
    }
    return null;
  }, [selectedKey, db.ecosystemProducts, db.products]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInfo) return;
    setErrorMsg('');

    if (!CLIENT_ENV.isDemo) {
      setSubmitting(true);
      try {
        const authHeader = await getAuthBearerHeader();
        const resp = await fetch('/api/quotes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader },
          body: JSON.stringify({
            title: `Yêu cầu tư vấn / báo giá: ${selectedInfo.name}`,
            customerName: customerName.trim(),
            customerEmail: email.trim(),
            notes: notes || `Đăng ký tư vấn ${selectedInfo.name} (${selectedInfo.code}) từ website.`,
            items: [
              {
                productId: selectedInfo.linkedProductId,
                name: selectedInfo.name,
                description: selectedInfo.description.slice(0, 400),
                quantity: 1,
                billingCycle: selectedInfo.billingCycle,
              },
            ],
          }),
        });
        const payload = (await resp.json()) as {
          ok?: boolean;
          quoteCode?: string;
          persisted?: boolean;
          data?: { quoteCode?: string; persisted?: boolean };
          message?: string;
          error?: string;
        };
        const code = payload.data?.quoteCode || payload.quoteCode;
        const persisted = payload.data?.persisted === true || payload.persisted === true;
        if (!resp.ok || !payload.ok || !code || !persisted) {
          setErrorMsg(
            payload.message ||
              payload.error ||
              'Hệ thống chưa thể lưu yêu cầu báo giá vào cơ sở dữ liệu lúc này. Vui lòng thử lại sau.'
          );
          return;
        }
        setQuoteCode(code);
        return;
      } catch {
        setErrorMsg('Không thể kết nối máy chủ báo giá. Vui lòng thử lại sau.');
        return;
      } finally {
        setSubmitting(false);
      }
    }

    createQuotation({
      title: `Yêu cầu tư vấn / báo giá: ${selectedInfo.name}`,
      customerName: customerName.trim(),
      customerEmail: email.trim(),
      items: [
        {
          id: genId('QI'),
          productId: selectedInfo.linkedProductId,
          name: selectedInfo.name,
          description: selectedInfo.description.slice(0, 120),
          quantity: 1,
          unitPrice: selectedInfo.unitPrice > 0 ? selectedInfo.unitPrice : 15000000,
          setupFee: selectedInfo.setupFee,
          billingCycle: selectedInfo.billingCycle,
          discount: 0,
        },
      ],
      notes: notes || `Đăng ký tư vấn ${selectedInfo.name} (${selectedInfo.code}) từ website.`,
    });
    navigate('/account/quotations');
  };

  if (quoteCode) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-8 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-[#16A34A] mx-auto" />
          <h1 className="text-xl font-bold text-[#081B33]">Đã lưu yêu cầu báo giá</h1>
          <p className="text-sm font-mono font-semibold text-[#155EEF]">Mã báo giá: {quoteCode}</p>
          <p className="text-xs text-[#667085]">Bộ phận tư vấn sẽ kiểm tra phạm vi và phản hồi báo giá chính thức.</p>
          <Link to="/services" className="inline-block mt-2 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
            Quay lại danh mục dịch vụ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-10 space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#081B33]">Đăng ký Tư vấn &amp; Báo giá</h1>
        <p className="text-sm text-[#667085] mt-1.5">
          Gửi nhu cầu triển khai để đội ngũ NEXO ONE rà soát phạm vi và lập báo giá chính thức.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-[#DC2626]">{errorMsg}</div>
      )}

      {selectedInfo && (
        <div className="p-4 bg-[#EFF5FF] border border-[#BFDBFE] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div>
            <p className="text-[#155EEF] font-semibold">
              Dịch vụ đã chọn tự động: <span className="font-mono">{selectedInfo.code}</span>
            </p>
            <p className="text-sm font-bold text-[#081B33] mt-0.5">{selectedInfo.name}</p>
            <p className="text-[#475467] mt-0.5">{selectedInfo.subtitle}</p>
          </div>
          {selectedInfo.pricingHint && (
            <span className="text-[11px] font-medium text-[#081B33] bg-white border border-[#BFDBFE] px-2.5 py-1 rounded-md self-start sm:self-center">
              {selectedInfo.pricingHint}
            </span>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-[#E4E7EC] rounded-lg p-6 space-y-4 text-sm">
        <div>
          <label className="text-xs font-semibold text-[#344054]">Dịch vụ / Sản phẩm quan tâm</label>
          <select
            value={selectedKey}
            onChange={(e) => setSelectedKey(e.target.value)}
            className="mt-1 w-full px-3 py-2.5 border border-[#E4E7EC] rounded-md bg-white outline-none focus:border-[#155EEF]"
          >
            <optgroup label="Hệ sinh thái NEXO ONE">
              {db.ecosystemProducts.map((eco) => (
                <option key={eco.id} value={`eco:${eco.id}`}>
                  {eco.code} — {eco.name} ({eco.productStatus})
                </option>
              ))}
            </optgroup>
            <optgroup label="Danh mục Dịch vụ &amp; Giải pháp">
              {db.products.map((p) => (
                <option key={p.id} value={`prod:${p.id}`}>
                  {p.code} — {p.name}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-[#344054]">Tên khách hàng / Doanh nghiệp *</label>
          <input
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Ví dụ: Công ty TNHH ABC / Nguyễn Minh Anh"
            className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md outline-none focus:border-[#155EEF]"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-[#344054]">Email liên hệ *</label>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="lienhe@congty.vn"
            className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md outline-none focus:border-[#155EEF]"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-[#344054]">Yêu cầu chi tiết</label>
          <textarea
            rows={4}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              selectedInfo
                ? `Mô tả nhu cầu triển khai ${selectedInfo.name}, số lượng user/chi nhánh, thời gian mong muốn...`
                : 'Mô tả phạm vi, số trang/chức năng, thời gian mong muốn...'
            }
            className="mt-1 w-full px-3 py-2 border border-[#E4E7EC] rounded-md outline-none focus:border-[#155EEF]"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md disabled:opacity-60"
        >
          {submitting
            ? 'Đang gửi yêu cầu...'
            : CLIENT_ENV.isDemo
            ? 'Gửi yêu cầu tư vấn & Tạo báo giá Demo'
            : 'Gửi yêu cầu báo giá'}
        </button>
      </form>
    </div>
  );
};
