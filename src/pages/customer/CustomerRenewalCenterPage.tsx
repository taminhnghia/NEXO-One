import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw, AlertTriangle, CheckCircle2, CalendarClock } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { v11Actions } from '../../stores/useV11Store';
import { CLIENT_ENV } from '../../config/env';
import { RENEWAL_CYCLES, calculateRenewalQuote, getRenewalReminderMilestone } from '../../services/renewalService';
import { resolveRenewalAttribution } from '../../services/unifiedCommissionService';
import { daysUntil, formatDate, formatMoney } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';

export const CustomerRenewalCenterPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const activeOrgId = useNexoStore((s) => s.activeOrgId);
  const activeRole = useNexoStore((s) => s.activeRole);
  const addToast = useNexoStore((s) => s.addToast);
  const showInternal = activeRole === 'admin' || activeRole === 'super_admin' || activeRole === 'finance';
  const isDemoMode = CLIENT_ENV.isDemo;

  const subs = useMemo(
    () => (activeOrgId ? db.subscriptions.filter((s) => s.organizationId === activeOrgId) : []),
    [db.subscriptions, activeOrgId]
  );
  const renewalOrders = useMemo(
    () => (activeOrgId ? db.v11.renewalOrders.filter((r) => r.organizationId === activeOrgId) : []),
    [db.v11.renewalOrders, activeOrgId]
  );

  const [searchParams] = useSearchParams();
  const paramSubId = searchParams.get('subscriptionId') || searchParams.get('subId') || '';

  const [selectedSubId, setSelectedSubId] = useState(paramSubId || subs[0]?.id || '');
  const [cycleKey, setCycleKey] = useState('annually');
  const [couponCode, setCouponCode] = useState('');
  const [simOutcome, setSimOutcome] = useState<'paid' | 'failed'>('paid');

  useEffect(() => {
    if (paramSubId && subs.some((s) => s.id === paramSubId)) {
      setSelectedSubId(paramSubId);
    }
  }, [paramSubId, subs]);

  const selectedSub = subs.find((s) => s.id === selectedSubId) || subs[0];
  const cycle = RENEWAL_CYCLES.find((c) => c.key === cycleKey) || RENEWAL_CYCLES[3];

  const attribution = useMemo(() => {
    if (!selectedSub) return null;
    return resolveRenewalAttribution(
      db,
      selectedSub.id,
      selectedSub.organizationId,
      selectedSub.serviceType,
      new Date().toISOString()
    );
  }, [db, selectedSub]);

  const preview = useMemo(() => {
    if (!selectedSub) return null;
    const monthlyUnit =
      selectedSub.billingCycle === 'annually'
        ? Math.round(selectedSub.renewalPrice / 12)
        : selectedSub.billingCycle === 'quarterly'
        ? Math.round(selectedSub.renewalPrice / 3)
        : selectedSub.renewalPrice;
    const coupon = couponCode.trim()
      ? db.coupons.find((c) => c.code.toUpperCase() === couponCode.trim().toUpperCase() && c.status === 'active')
      : undefined;
    const rawGross = monthlyUnit * cycle.months;
    const couponDiscount = coupon
      ? coupon.discountType === 'percent'
        ? Math.min(Math.round((rawGross * coupon.value) / 100), coupon.maxDiscount || rawGross)
        : Math.min(coupon.value, rawGross)
      : 0;
    return calculateRenewalQuote({
      monthlyUnitPrice: monthlyUnit,
      monthlySupplierCost: Math.round(monthlyUnit * 0.55),
      months: cycle.months,
      discountPct: cycle.discountPct,
      couponDiscount,
      vatRate: db.taxSettings.enabled ? db.taxSettings.defaultVatRate : 0,
      commissionRatePct: attribution?.ratePct ?? 0,
    });
  }, [selectedSub, cycle, couponCode, db.coupons, db.taxSettings, attribution]);

  const reminderItems = useMemo(
    () =>
      subs
        .map((s) => ({ sub: s, days: daysUntil(s.endDate), milestone: getRenewalReminderMilestone(s.endDate) }))
        .filter((x) => x.days <= 90)
        .sort((a, b) => a.days - b.days),
    [subs]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#081B33] dark:text-white tracking-tight">Trung tâm Gia hạn Dịch vụ (Renewal Center)</h1>
        <p className="text-sm text-[#667085] dark:text-slate-400 mt-1">
          {isDemoMode
            ? 'Tạo đơn gia hạn riêng trước khi thanh toán. Thanh toán thất bại sẽ không kéo dài ngày hết hạn. Cảnh báo tự động: 90 / 60 / 30 / 15 / 7 / 3 / 1 ngày.'
            : 'Chế độ Pre-Commercial: Chỉ ghi nhận yêu cầu gia hạn (Renewal Request). Hệ thống TUYỆT ĐỐI không tự động gia hạn ngày hết hạn hoặc giả lập thanh toán thành công khi chưa xác minh giá và thanh toán thực tế.'}
        </p>
      </div>

      {!isDemoMode && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-xs text-[#92400E] flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold">Thông báo minh bạch — Chưa kết nối cổng thanh toán &amp; API nhà cung cấp</p>
            <p>
              Mọi thao tác gửi yêu cầu gia hạn sẽ được đội ngũ NEXO ONE xác minh bảng giá hiện hành, liên hệ xác nhận thanh toán và chỉ cập nhật ngày hết hạn sau khi hoàn tất gia hạn thực tế với nhà cung cấp.
            </p>
          </div>
        </div>
      )}

      {/* Reminders strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs text-[#667085]">Dịch vụ đang hoạt động</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#081B33] dark:text-white mt-1">{subs.length}</p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs text-[#667085] inline-flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B]" /> Sắp hết hạn (≤ 90 ngày)</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#F59E0B] mt-1">{reminderItems.length}</p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs text-[#667085]">Đơn gia hạn đã tạo</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#155EEF] mt-1">{renewalOrders.length}</p>
        </div>
      </div>

      {!selectedSub ? (
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-8 text-center text-sm text-[#667085]">
          Tổ chức hiện tại chưa có thuê bao nào cần gia hạn.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#101828] dark:text-white flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-[#155EEF]" /> {isDemoMode ? 'Tạo đơn gia hạn mới (Demo Payment)' : 'Gửi yêu cầu gia hạn (Renewal Request)'}
            </h2>
            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-medium text-[#344054] dark:text-slate-300 mb-1">Chọn dịch vụ</label>
                <select
                  value={selectedSub.id}
                  onChange={(e) => setSelectedSubId(e.target.value)}
                  className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
                >
                  {subs.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.productName} ({s.planName}) — Hết hạn: {formatDate(s.endDate)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#344054] dark:text-slate-300 mb-1">Chu kỳ gia hạn</label>
                  <select
                    value={cycleKey}
                    onChange={(e) => setCycleKey(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
                  >
                    {RENEWAL_CYCLES.map((c) => (
                      <option key={c.key} value={c.key}>
                        {c.label} {c.discountPct > 0 ? `(-${c.discountPct}%)` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#344054] dark:text-slate-300 mb-1">Mã giảm giá (tùy chọn)</label>
                  <input
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="VD: NEXO10"
                    className="w-full px-3 py-2 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-900"
                  />
                </div>
              </div>
              {isDemoMode && (
                <div>
                  <label className="block text-xs font-medium text-[#344054] dark:text-slate-300 mb-1">Kịch bản thanh toán Demo</label>
                  <div className="flex gap-3 text-xs">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="radio" checked={simOutcome === 'paid'} onChange={() => setSimOutcome('paid')} className="accent-[#155EEF]" />
                      Thành công (gia hạn ngay)
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="radio" checked={simOutcome === 'failed'} onChange={() => setSimOutcome('failed')} className="accent-[#DC2626]" />
                      Thất bại (giữ nguyên hạn cũ — Flow 14)
                    </label>
                  </div>
                </div>
              )}
            </div>

            {preview && (
              <div className="border-t border-[#E4E7EC] dark:border-slate-800 pt-4 space-y-1.5 text-xs">
                <div className="flex justify-between"><span>Chi phí gốc ({cycle.months} tháng)</span><span className="font-mono tabular-nums">{formatMoney(preview.grossPrice)}</span></div>
                <div className="flex justify-between text-[#00B8A9]"><span>Ưu đãi chu kỳ &amp; voucher</span><span className="font-mono tabular-nums">-{formatMoney(preview.cycleDiscount + preview.couponDiscount)}</span></div>
                <div className="flex justify-between"><span>Thuế VAT ({db.taxSettings.defaultVatRate}%)</span><span className="font-mono tabular-nums">{formatMoney(preview.taxAmount)}</span></div>
                <div className="flex justify-between text-sm font-bold text-[#081B33] dark:text-white pt-2 border-t border-[#E4E7EC] dark:border-slate-800">
                  <span>Tổng thanh toán</span>
                  <span className="font-mono tabular-nums text-[#155EEF]">{formatMoney(preview.totalPayable)}</span>
                </div>
                {showInternal && attribution && (
                  <div className="space-y-1 pt-2 border-t border-dashed border-[#E4E7EC] dark:border-slate-700 text-[11px] text-[#667085]">
                    <div className="flex justify-between">
                      <span>[Nội bộ] Giá vốn NCC: {formatMoney(preview.supplierCost)}</span>
                      <span>Lãi gộp: {formatMoney(preview.grossProfit)}</span>
                    </div>
                    <p>
                      [Chính sách hoa hồng gia hạn] Tỷ lệ: <strong className="font-mono">{attribution.ratePct}%</strong> · {attribution.reason}
                    </p>
                  </div>
                )}
              </div>
            )}

            {isDemoMode ? (
              <button
                onClick={() =>
                  v11Actions.createAndProcessRenewal({
                    subscriptionId: selectedSub.id,
                    months: cycle.months,
                    cycleLabel: cycle.label,
                    discountPct: cycle.discountPct,
                    couponCode,
                    simulatedOutcome: simOutcome,
                  })
                }
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
              >
                Xác nhận tạo đơn gia hạn &amp; Thanh toán Demo
              </button>
            ) : (
              <button
                onClick={() =>
                  addToast({
                    type: 'info',
                    title: 'Yêu cầu gia hạn cần xác minh backend',
                    message: `Dịch vụ "${selectedSub.productName}" (${cycle.label}) chưa được tự động gia hạn ngày hết hạn. Vui lòng gửi yêu cầu qua trang Liên hệ / Ticket để được xác minh giá và thanh toán thực tế.`,
                  })
                }
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#081B33] hover:bg-[#155EEF] rounded-md"
              >
                Gửi yêu cầu xác minh gia hạn (Không tự động đổi hạn)
              </button>
            )}
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#101828] dark:text-white flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#00B8A9]" /> Lịch nhắc gia hạn tự động
            </h2>
            <div className="divide-y divide-[#E4E7EC] dark:divide-slate-800 max-h-[340px] overflow-y-auto">
              {reminderItems.length === 0 ? (
                <p className="text-xs text-[#667085] py-4">Không có dịch vụ nào hết hạn trong 90 ngày tới.</p>
              ) : (
                reminderItems.map(({ sub, days, milestone }) => (
                  <div key={sub.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#101828] dark:text-white truncate">{sub.productName}</p>
                      <p className="text-[#667085] font-mono">{formatDate(sub.endDate)} · Mốc nhắc {milestone ? `${milestone} ngày` : 'Quá hạn'}</p>
                    </div>
                    <span className={`font-mono font-semibold shrink-0 ${days <= 7 ? 'text-[#DC2626]' : 'text-[#F59E0B]'}`}>
                      {days < 0 ? `${Math.abs(days)}d quá hạn` : `Còn ${days}d`}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* History */}
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800 font-bold text-sm text-[#081B33] dark:text-white flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#16A34A]" /> Lịch sử đơn gia hạn ({renewalOrders.length})
        </div>
        <table className="w-full text-xs text-left min-w-[700px]">
          <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700">
            <tr>
              <th className="p-3 font-semibold">Mã GH</th>
              <th className="p-3 font-semibold">Dịch vụ</th>
              <th className="p-3 font-semibold">Chu kỳ</th>
              <th className="p-3 font-semibold">Hạn cũ → Hạn mới</th>
              <th className="p-3 font-semibold text-right">Tổng tiền</th>
              <th className="p-3 font-semibold">Thanh toán</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {renewalOrders.map((r) => (
              <tr key={r.id}>
                <td className="p-3 font-mono font-semibold text-[#155EEF]">{r.code}</td>
                <td className="p-3 font-medium">{r.productName}</td>
                <td className="p-3">{r.cycleLabel}</td>
                <td className="p-3 font-mono">{formatDate(r.customerExpiryBefore)} → {r.paymentStatus === 'paid' ? formatDate(r.customerExpiryAfter) : 'Không đổi'}</td>
                <td className="p-3 text-right font-mono tabular-nums font-semibold">{formatMoney(r.totalAmount)}</td>
                <td className="p-3"><StatusText status={r.paymentStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
