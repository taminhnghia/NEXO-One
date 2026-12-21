import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  CreditCard,
  History,
  Package,
  Plus,
  Save,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { v11Actions } from '../../stores/useV11Store';
import { ROLE_DEFINITIONS } from '../../config/roles';
import { StatusText } from '../common/StatusText';
import { formatDate, formatMoney, genId } from '../../utils/format';
import { canTransitionOrder } from '../../utils/validators';
import type { BillingCycle, Order, OrderItem, OrderStatus, ServiceType } from '../../types';

interface AdminOrderEditorDrawerProps {
  order: Order | null;
  onClose: () => void;
  onSelectOrder?: (orderId: string) => void;
}

type DrawerTab = 'overview' | 'items' | 'finance' | 'timeline';

const ORDER_STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'pending_payment', label: 'Chờ thanh toán' },
  { value: 'paid', label: 'Đã thanh toán' },
  { value: 'processing', label: 'Đang triển khai' },
  { value: 'completed', label: 'Hoàn tất' },
  { value: 'cancelled', label: 'Đã hủy' },
  { value: 'refunded', label: 'Hoàn tiền' },
  { value: 'failed', label: 'Thất bại' },
];

const PAYMENT_STATUS_OPTIONS: { value: Order['paymentStatus']; label: string }[] = [
  { value: 'pending', label: 'Chờ thu' },
  { value: 'partial', label: 'Thu một phần' },
  { value: 'paid', label: 'Đã thu đủ' },
  { value: 'failed', label: 'Thất bại' },
  { value: 'cancelled', label: 'Đã hủy' },
  { value: 'refunded', label: 'Đã hoàn tiền' },
];

const PAYMENT_METHOD_OPTIONS: { value: Order['paymentMethod']; label: string }[] = [
  { value: 'demo_sim', label: 'Demo Payment' },
  { value: 'bank_transfer', label: 'Chuyển khoản ngân hàng' },
  { value: 'vietqr', label: 'VietQR' },
  { value: 'vnpay', label: 'VNPay' },
  { value: 'payos', label: 'PayOS' },
  { value: 'card', label: 'Thẻ quốc tế' },
];

const BILLING_CYCLES: { value: BillingCycle; label: string }[] = [
  { value: 'one_time', label: 'Một lần' },
  { value: 'monthly', label: 'Hàng tháng' },
  { value: 'quarterly', label: 'Hàng quý' },
  { value: 'annually', label: 'Hàng năm' },
  { value: 'project', label: 'Theo dự án' },
];

const SERVICE_TYPES: ServiceType[] = [
  'DOMAIN',
  'HOSTING',
  'CLOUD_SERVER',
  'EMAIL_LICENSE',
  'SAAS',
  'PROJECT',
  'MARKETING_RETAINER',
  'CREATIVE_SERVICE',
  'MANAGED_SERVICE',
  'DIGITAL_DOWNLOAD',
  'CONSULTING',
  'CUSTOM_QUOTE',
];

function formatConfigText(cfg: Record<string, string | number | boolean>): string {
  return Object.entries(cfg || {})
    .map(([k, v]) => `${k}=${String(v)}`)
    .join('\n');
}

function parseConfigText(text: string): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) {
      out[line] = true;
      continue;
    }
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim();
    if (!key) continue;
    if (val === 'true') out[key] = true;
    else if (val === 'false') out[key] = false;
    else if (val !== '' && !Number.isNaN(Number(val)) && /^-?\d+(\.\d+)?$/.test(val)) out[key] = Number(val);
    else out[key] = val;
  }
  return out;
}

export const AdminOrderEditorDrawer: React.FC<AdminOrderEditorDrawerProps> = ({
  order,
  onClose,
  onSelectOrder,
}) => {
  const db = useNexoStore((s) => s.db);
  const activeRole = useNexoStore((s) => s.activeRole);
  const updateOrderDetails = useNexoStore((s) => s.updateOrderDetails);
  const updateOrderStatus = useNexoStore((s) => s.updateOrderStatus);
  const addToast = useNexoStore((s) => s.addToast);

  const canViewCost = ROLE_DEFINITIONS[activeRole].canViewCostPrice;
  const canEditOrder = activeRole === 'admin' || activeRole === 'super_admin' || activeRole === 'finance';

  const [tab, setTab] = useState<DrawerTab>('overview');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerType, setCustomerType] = useState<'personal' | 'business'>('business');
  const [companyName, setCompanyName] = useState('');
  const [taxCode, setTaxCode] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [deploymentNotes, setDeploymentNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<Order['paymentMethod']>('demo_sim');
  const [paymentStatus, setPaymentStatus] = useState<Order['paymentStatus']>('pending');
  const [orderStatus, setOrderStatus] = useState<OrderStatus>('pending_payment');
  const [referralPartnerId, setReferralPartnerId] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [salesOwnerId, setSalesOwnerId] = useState('');
  const [sellerName, setSellerName] = useState('');
  const [items, setItems] = useState<OrderItem[]>([]);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponCode, setCouponCode] = useState('');
  const [taxRate, setTaxRate] = useState(8);
  const [adBudgetSeparated, setAdBudgetSeparated] = useState(0);
  const [reviewNote, setReviewNote] = useState('');
  const [adjustmentMode, setAdjustmentMode] = useState(false);
  const [paymentReference, setPaymentReference] = useState('');
  const [selectedCatalogProductId, setSelectedCatalogProductId] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!order) return;
    setTab('overview');
    setCustomerName(order.customerName || '');
    setCustomerEmail(order.customerEmail || '');
    setCustomerType(order.customerType || 'business');
    setCompanyName(order.companyName || '');
    setTaxCode(order.taxCode || '');
    setBillingAddress(order.billingAddress || '');
    setDeploymentNotes(order.deploymentNotes || '');
    setPaymentMethod(order.paymentMethod);
    setPaymentStatus(order.paymentStatus);
    setOrderStatus(order.orderStatus);
    setReferralPartnerId(order.referralPartnerId || '');
    setReferralCode(order.referralCode || '');
    setSalesOwnerId(order.salesOwnerId || '');
    setSellerName(order.sellerName || '');
    setItems(structuredClone(order.items || []));
    setDiscountAmount(order.pricing?.discountAmount || 0);
    setCouponCode(order.pricing?.couponCode || '');
    setTaxRate(order.pricing?.taxRate ?? 8);
    setAdBudgetSeparated(order.pricing?.adBudgetSeparated || 0);
    setReviewNote('');
    setAdjustmentMode(false);
    setPaymentReference('');
    setSelectedCatalogProductId(db.products[0]?.id || '');
  }, [order, db.products]);

  const linkedMilestones = useMemo(
    () => (order ? db.v11.paymentSchedules.filter((pm) => pm.orderId === order.id) : []),
    [db.v11.paymentSchedules, order]
  );
  const linkedCommissions = useMemo(
    () => (order ? db.commissions.filter((c) => c.orderId === order.id) : []),
    [db.commissions, order]
  );
  const linkedSubscriptions = useMemo(
    () => (order ? db.subscriptions.filter((s) => s.orderId === order.id) : []),
    [db.subscriptions, order]
  );
  const linkedProjects = useMemo(
    () => (order ? db.projects.filter((p) => p.orderId === order.id) : []),
    [db.projects, order]
  );

  const livePricing = useMemo(() => {
    const subtotalFirst = items.reduce((s, it) => s + Math.max(0, Number(it.unitPrice) || 0) * Math.max(1, Number(it.quantity) || 1), 0);
    const setupTotal = items.reduce((s, it) => s + Math.max(0, Number(it.setupFee) || 0) * Math.max(1, Number(it.quantity) || 1), 0);
    const costTotal = items.reduce((s, it) => s + Math.max(0, Number(it.costPrice) || 0) * Math.max(1, Number(it.quantity) || 1), 0);
    const renewalEst = items.reduce(
      (s, it) =>
        it.billingCycle === 'one_time' || it.billingCycle === 'project'
          ? s
          : s + Math.max(0, Number(it.renewalPrice) || 0) * Math.max(1, Number(it.quantity) || 1),
      0
    );
    const disc = Math.max(0, Math.round(Number(discountAmount) || 0));
    const taxable = Math.max(0, subtotalFirst + setupTotal - disc);
    const vat = Math.round((taxable * Math.max(0, Number(taxRate) || 0)) / 100);
    const total = taxable + vat;
    const grossProfit = taxable - costTotal;
    const grossMargin = taxable > 0 ? (grossProfit / taxable) * 100 : 0;
    return { subtotalFirst, setupTotal, disc, taxable, vat, total, renewalEst, costTotal, grossProfit, grossMargin };
  }, [items, discountAmount, taxRate]);

  if (!order) return null;

  const isFinancialLockedWarning =
    order.orderStatus === 'paid' || order.orderStatus === 'completed' || order.orderStatus === 'refunded';

  const handleCopyLink = () => {
    const url = `${window.location.origin}/admin/orders/${order.id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    addToast({ type: 'info', title: 'Đã sao chép đường dẫn đơn hàng.' });
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleUpdateItem = (itemId: string, patch: Partial<OrderItem>) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const next = { ...it, ...patch };
        next.lineTotal =
          (Math.max(0, Number(next.unitPrice) || 0) + Math.max(0, Number(next.setupFee) || 0)) *
          Math.max(1, Number(next.quantity) || 1);
        return next;
      })
    );
  };

  const handleAddCatalogItem = () => {
    const prod = db.products.find((p) => p.id === selectedCatalogProductId);
    if (!prod) return;
    const plan = prod.plans[0];
    const unitPrice = plan?.salePrice ?? prod.basePrice;
    const setupFee = plan?.setupFee ?? prod.setupFee;
    const costPrice = plan?.costPrice ?? prod.costPrice;
    const renewalPrice = plan?.renewalPrice ?? prod.renewalPrice;
    const newItem: OrderItem = {
      id: genId('OI'),
      productId: prod.id,
      productCode: prod.code,
      productName: prod.name,
      serviceType: prod.serviceType,
      planName: plan?.name || 'Standard',
      billingCycle: plan?.billingCycle || 'annually',
      quantity: 1,
      unitPrice,
      costPrice,
      setupFee,
      renewalPrice,
      selectedConfig: {},
      selectedAddonNames: [],
      lineTotal: unitPrice + setupFee,
    };
    setItems((prev) => [...prev, newItem]);
  };

  const handleAddCustomItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: genId('OI'),
        productId: 'CUSTOM',
        productCode: 'CUSTOM-ITEM',
        productName: 'Hạng mục điều chỉnh / tùy chỉnh',
        serviceType: 'CUSTOM_QUOTE',
        planName: 'Custom',
        billingCycle: 'one_time',
        quantity: 1,
        unitPrice: 0,
        costPrice: 0,
        setupFee: 0,
        renewalPrice: 0,
        selectedConfig: {},
        selectedAddonNames: [],
        lineTotal: 0,
      },
    ]);
  };

  const handleRemoveItem = (itemId: string) => {
    if (items.length <= 1) {
      addToast({ type: 'warning', title: 'Đơn hàng cần giữ lại ít nhất 1 dòng dịch vụ.' });
      return;
    }
    setItems((prev) => prev.filter((it) => it.id !== itemId));
  };

  const handleSave = () => {
    const res = updateOrderDetails(order.id, {
      customerName,
      customerEmail,
      customerType,
      companyName,
      taxCode,
      billingAddress,
      deploymentNotes,
      paymentMethod,
      paymentStatus,
      orderStatus,
      referralPartnerId: referralPartnerId || undefined,
      referralCode: referralCode || undefined,
      salesOwnerId: salesOwnerId || undefined,
      sellerName: sellerName || undefined,
      items,
      discountAmount,
      couponCode,
      taxRate,
      adBudgetSeparated,
      reviewNote,
      adjustmentMode,
      paymentReference: paymentReference.trim() || undefined,
    });
    addToast({ type: res.ok ? 'success' : 'error', title: res.message });
    if (res.ok) {
      setReviewNote('');
      setAdjustmentMode(false);
      setPaymentReference('');
    }
  };

  const handleQuickStatus = (nextStatus: OrderStatus) => {
    const res = updateOrderStatus(order.id, nextStatus);
    addToast({ type: res.ok ? 'success' : 'error', title: res.message });
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#081B33]/45" role="dialog" aria-modal="true" aria-label={`Review đơn hàng ${order.code}`}>
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 flex flex-col w-full max-w-4xl h-full bg-white dark:bg-[#0F172A] border-l border-[#E4E7EC] dark:border-slate-700 shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4E7EC] dark:border-slate-800 bg-[#F7F9FC] dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-bold font-mono text-[#081B33] dark:text-white">{order.code}</h2>
              <StatusText status={order.orderStatus} />
              <span className="text-[11px] font-mono text-[#667085]">TT: {order.paymentStatus}</span>
              {order.isDemo && <span className="text-[10px] font-mono text-[#667085] border border-[#E4E7EC] dark:border-slate-700 px-1.5 py-0.5 rounded">Demo</span>}
            </div>
            <p className="text-xs text-[#667085]">
              Tạo: {formatDate(order.createdAt)} · Cập nhật: {formatDate(order.updatedAt)} · Khách: <strong className="text-[#101828] dark:text-white">{order.customerName}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-[#E4E7EC] dark:border-slate-700 rounded-md hover:bg-white dark:hover:bg-slate-800"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
              Link đơn
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[#667085] hover:text-[#101828] dark:hover:text-white border border-[#E4E7EC] dark:border-slate-700 rounded-md"
              aria-label="Đóng review đơn hàng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Warning strip */}
        {!canEditOrder && (
          <div className="px-5 py-2.5 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2 shrink-0">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Vai trò hiện tại chỉ có quyền xem. Hãy chuyển sang Admin / Super Admin / Finance để lưu chỉnh sửa.
          </div>
        )}
        {canEditOrder && isFinancialLockedWarning && (
          <div className="px-5 py-2.5 bg-[#EFF5FF] dark:bg-blue-950/30 border-b border-blue-200 dark:border-blue-800 text-xs text-[#081B33] dark:text-blue-200 flex items-center gap-2 shrink-0">
            <AlertTriangle className="w-4 h-4 text-[#155EEF] shrink-0" />
            Đơn đang ở trạng thái <strong>{order.orderStatus}</strong>. Mọi chỉnh sửa giá trị / trạng thái sẽ được ghi lại trong Audit Log để đối soát tài chính.
          </div>
        )}

        {/* Tabs */}
        <div className="px-5 border-b border-[#E4E7EC] dark:border-slate-800 flex items-center gap-1 overflow-x-auto shrink-0 bg-white dark:bg-[#0F172A]">
          {[
            { id: 'overview' as const, label: 'Tổng quan & Khách hàng', icon: User },
            { id: 'items' as const, label: `Dịch vụ & Giá (${items.length})`, icon: Package },
            { id: 'finance' as const, label: `Thanh toán & Hoa hồng (${linkedMilestones.length + linkedCommissions.length})`, icon: CreditCard },
            { id: 'timeline' as const, label: `Lịch sử & Ghi chú (${order.timeline.length})`, icon: History },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-3 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
                  active
                    ? 'border-[#155EEF] text-[#155EEF]'
                    : 'border-transparent text-[#667085] hover:text-[#101828] dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {tab === 'overview' && (
            <>
              {/* Parent / Child Order links */}
              {(order.parentOrderId || (order.childOrderIds && order.childOrderIds.length > 0)) && (
                <div className="p-3.5 rounded-lg border border-[#E4E7EC] dark:border-slate-700 bg-[#F7F9FC] dark:bg-slate-800/50 space-y-1.5">
                  <p className="font-semibold text-[#101828] dark:text-white">Quan hệ đơn hàng (Multi-Seller)</p>
                  {order.parentOrderId && (
                    <p>
                      Đơn gốc:{' '}
                      <button
                        type="button"
                        onClick={() => onSelectOrder?.(order.parentOrderId!)}
                        className="font-mono text-[#155EEF] underline"
                      >
                        {order.parentOrderId}
                      </button>
                    </p>
                  )}
                  {order.childOrderIds && order.childOrderIds.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      <span>Đơn con:</span>
                      {order.childOrderIds.map((cid) => (
                        <button
                          key={cid}
                          type="button"
                          onClick={() => onSelectOrder?.(cid)}
                          className="font-mono text-[#155EEF] underline"
                        >
                          {cid}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Order Status & Payment Controls */}
              <div className="border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#081B33] dark:text-white">Trạng thái &amp; Thanh toán</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#344054] dark:text-slate-300">Trạng thái đơn hàng</span>
                    <select
                      disabled={!canEditOrder}
                      value={orderStatus}
                      onChange={(e) => setOrderStatus(e.target.value as OrderStatus)}
                      className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800"
                    >
                      {ORDER_STATUS_OPTIONS.map((opt) => {
                        const allowed = opt.value === order.orderStatus || canTransitionOrder(order.orderStatus, opt.value);
                        return (
                          <option key={opt.value} value={opt.value} disabled={!allowed}>
                            {opt.label}{!allowed ? ' (không hợp lệ)' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#344054] dark:text-slate-300">Trạng thái thanh toán</span>
                    <select
                      disabled={!canEditOrder}
                      value={paymentStatus}
                      onChange={(e) => setPaymentStatus(e.target.value as Order['paymentStatus'])}
                      className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800"
                    >
                      {PAYMENT_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#344054] dark:text-slate-300">Phương thức thanh toán</span>
                    <select
                      disabled={!canEditOrder}
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as Order['paymentMethod'])}
                      className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800"
                    >
                      {PAYMENT_METHOD_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              {/* Customer & Billing Details */}
              <div className="border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#081B33] dark:text-white">Thông tin Khách hàng &amp; Xuất hóa đơn</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#344054] dark:text-slate-300">Tên khách hàng hiển thị *</span>
                    <input
                      disabled={!canEditOrder}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#344054] dark:text-slate-300">Email nhận thông tin</span>
                    <input
                      disabled={!canEditOrder}
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#344054] dark:text-slate-300">Loại khách hàng</span>
                    <select
                      disabled={!canEditOrder}
                      value={customerType}
                      onChange={(e) => setCustomerType(e.target.value as 'personal' | 'business')}
                      className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800"
                    >
                      <option value="personal">Cá nhân</option>
                      <option value="business">Doanh nghiệp</option>
                    </select>
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#344054] dark:text-slate-300">Tên công ty</span>
                    <input
                      disabled={!canEditOrder}
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#344054] dark:text-slate-300">Mã số thuế</span>
                    <input
                      disabled={!canEditOrder}
                      value={taxCode}
                      onChange={(e) => setTaxCode(e.target.value)}
                      className="w-full px-3 py-2 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#344054] dark:text-slate-300">Địa chỉ hóa đơn / giao dịch</span>
                    <input
                      disabled={!canEditOrder}
                      value={billingAddress}
                      onChange={(e) => setBillingAddress(e.target.value)}
                      className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent"
                    />
                  </label>
                  <label className="space-y-1 block sm:col-span-2">
                    <span className="font-semibold text-[#344054] dark:text-slate-300">Ghi chú triển khai / yêu cầu của khách</span>
                    <textarea
                      disabled={!canEditOrder}
                      rows={3}
                      value={deploymentNotes}
                      onChange={(e) => setDeploymentNotes(e.target.value)}
                      className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent"
                    />
                  </label>
                </div>
              </div>

              {/* Attribution & Ownership */}
              <div className="border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#081B33] dark:text-white">Ghi nhận phụ trách &amp; Đối tác giới thiệu</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#344054] dark:text-slate-300">Đối tác giới thiệu</span>
                    <select
                      disabled={!canEditOrder}
                      value={referralPartnerId}
                      onChange={(e) => {
                        const pid = e.target.value;
                        setReferralPartnerId(pid);
                        const pt = db.partners.find((x) => x.id === pid);
                        setReferralCode(pt?.referralCode || '');
                      }}
                      className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800"
                    >
                      <option value="">-- Không có --</option>
                      {db.partners.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.referralCode})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#344054] dark:text-slate-300">Mã Sales phụ trách</span>
                    <input
                      disabled={!canEditOrder}
                      value={salesOwnerId}
                      onChange={(e) => setSalesOwnerId(e.target.value)}
                      placeholder="VD: USR-EMP-SALES"
                      className="w-full px-3 py-2 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#344054] dark:text-slate-300">Nhà bán / Seller</span>
                    <input
                      disabled={!canEditOrder}
                      value={sellerName}
                      onChange={(e) => setSellerName(e.target.value)}
                      placeholder="NEXO ONE (Mặc định)"
                      className="w-full px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent"
                    />
                  </label>
                </div>
              </div>
            </>
          )}

          {tab === 'items' && (
            <>
              {/* Add item toolbar */}
              {canEditOrder && (
                <div className="p-3.5 bg-[#F7F9FC] dark:bg-slate-800/50 border border-[#E4E7EC] dark:border-slate-700 rounded-lg flex flex-wrap items-center gap-2">
                  <select
                    value={selectedCatalogProductId}
                    onChange={(e) => setSelectedCatalogProductId(e.target.value)}
                    className="flex-1 min-w-[200px] px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800"
                  >
                    {db.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.name} ({formatMoney(p.basePrice)})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddCatalogItem}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#155EEF] text-white font-semibold rounded-md"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm từ Catalog
                  </button>
                  <button
                    type="button"
                    onClick={handleAddCustomItem}
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold rounded-md"
                  >
                    <Plus className="w-3.5 h-3.5" /> Dòng tùy chỉnh
                  </button>
                </div>
              )}

              {/* Editable line items */}
              <div className="space-y-3">
                {items.map((it, idx) => (
                  <div key={it.id} className="border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-3 bg-white dark:bg-[#0F172A]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[#667085] font-semibold">#{idx + 1}</span>
                        <span className="font-mono text-[#155EEF] font-semibold">{it.productCode}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono font-bold text-[#081B33] dark:text-white">
                          Thành tiền: {formatMoney(it.lineTotal)}
                        </span>
                        {canEditOrder && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(it.id)}
                            className="p-1 text-[#667085] hover:text-[#DC2626]"
                            aria-label="Xóa dòng dịch vụ"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      <label className="sm:col-span-2 space-y-1 block">
                        <span className="text-[11px] font-semibold text-[#667085]">Tên dịch vụ</span>
                        <input
                          disabled={!canEditOrder}
                          value={it.productName}
                          onChange={(e) => handleUpdateItem(it.id, { productName: e.target.value })}
                          className="w-full px-2.5 py-1.5 border border-[#E4E7EC] dark:border-slate-700 rounded bg-transparent font-medium"
                        />
                      </label>
                      <label className="space-y-1 block">
                        <span className="text-[11px] font-semibold text-[#667085]">Gói / Plan</span>
                        <input
                          disabled={!canEditOrder}
                          value={it.planName || ''}
                          onChange={(e) => handleUpdateItem(it.id, { planName: e.target.value })}
                          className="w-full px-2.5 py-1.5 border border-[#E4E7EC] dark:border-slate-700 rounded bg-transparent"
                        />
                      </label>
                      <label className="space-y-1 block">
                        <span className="text-[11px] font-semibold text-[#667085]">Chu kỳ</span>
                        <select
                          disabled={!canEditOrder}
                          value={it.billingCycle}
                          onChange={(e) => handleUpdateItem(it.id, { billingCycle: e.target.value as BillingCycle })}
                          className="w-full px-2.5 py-1.5 border border-[#E4E7EC] dark:border-slate-700 rounded bg-white dark:bg-slate-800"
                        >
                          {BILLING_CYCLES.map((bc) => (
                            <option key={bc.value} value={bc.value}>{bc.label}</option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1 block">
                        <span className="text-[11px] font-semibold text-[#667085]">Loại dịch vụ</span>
                        <select
                          disabled={!canEditOrder}
                          value={it.serviceType}
                          onChange={(e) => handleUpdateItem(it.id, { serviceType: e.target.value as ServiceType })}
                          className="w-full px-2.5 py-1.5 border border-[#E4E7EC] dark:border-slate-700 rounded bg-white dark:bg-slate-800"
                        >
                          {SERVICE_TYPES.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1 block">
                        <span className="text-[11px] font-semibold text-[#667085]">Số lượng</span>
                        <input
                          disabled={!canEditOrder}
                          type="number"
                          min={1}
                          value={it.quantity}
                          onChange={(e) => handleUpdateItem(it.id, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                          className="w-full px-2.5 py-1.5 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded bg-transparent"
                        />
                      </label>
                      <label className="space-y-1 block">
                        <span className="text-[11px] font-semibold text-[#667085]">Đơn giá (VND)</span>
                        <input
                          disabled={!canEditOrder}
                          type="number"
                          min={0}
                          value={it.unitPrice}
                          onChange={(e) => handleUpdateItem(it.id, { unitPrice: Math.max(0, Number(e.target.value) || 0) })}
                          className="w-full px-2.5 py-1.5 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded bg-transparent"
                        />
                      </label>
                      <label className="space-y-1 block">
                        <span className="text-[11px] font-semibold text-[#667085]">Phí khởi tạo (VND)</span>
                        <input
                          disabled={!canEditOrder}
                          type="number"
                          min={0}
                          value={it.setupFee}
                          onChange={(e) => handleUpdateItem(it.id, { setupFee: Math.max(0, Number(e.target.value) || 0) })}
                          className="w-full px-2.5 py-1.5 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded bg-transparent"
                        />
                      </label>
                      <label className="space-y-1 block">
                        <span className="text-[11px] font-semibold text-[#667085]">Giá gia hạn (VND)</span>
                        <input
                          disabled={!canEditOrder}
                          type="number"
                          min={0}
                          value={it.renewalPrice}
                          onChange={(e) => handleUpdateItem(it.id, { renewalPrice: Math.max(0, Number(e.target.value) || 0) })}
                          className="w-full px-2.5 py-1.5 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded bg-transparent"
                        />
                      </label>
                      {canViewCost && (
                        <label className="space-y-1 block">
                          <span className="text-[11px] font-semibold text-[#667085]">Giá vốn (Nội bộ)</span>
                          <input
                            disabled={!canEditOrder}
                            type="number"
                            min={0}
                            value={it.costPrice}
                            onChange={(e) => handleUpdateItem(it.id, { costPrice: Math.max(0, Number(e.target.value) || 0) })}
                            className="w-full px-2.5 py-1.5 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded bg-transparent"
                          />
                        </label>
                      )}
                      <label className="sm:col-span-2 space-y-1 block">
                        <span className="text-[11px] font-semibold text-[#667085]">Cấu hình chi tiết (mỗi dòng key=value)</span>
                        <textarea
                          disabled={!canEditOrder}
                          rows={2}
                          value={formatConfigText(it.selectedConfig)}
                          onChange={(e) => handleUpdateItem(it.id, { selectedConfig: parseConfigText(e.target.value) })}
                          placeholder="VD: domain=congty.vn"
                          className="w-full px-2.5 py-1.5 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded bg-transparent"
                        />
                      </label>
                      <label className="sm:col-span-2 space-y-1 block">
                        <span className="text-[11px] font-semibold text-[#667085]">Addons (phân tách bằng dấu phẩy)</span>
                        <input
                          disabled={!canEditOrder}
                          value={(it.selectedAddonNames || []).join(', ')}
                          onChange={(e) =>
                            handleUpdateItem(it.id, {
                              selectedAddonNames: e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            })
                          }
                          className="w-full px-2.5 py-1.5 border border-[#E4E7EC] dark:border-slate-700 rounded bg-transparent"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pricing Summary & Editor */}
              <div className="border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 bg-[#F7F9FC] dark:bg-slate-800/40 space-y-4">
                <h3 className="text-sm font-bold text-[#081B33] dark:text-white">Tính lại Tổng tiền, Thuế &amp; Giảm giá</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#667085]">Mã giảm giá</span>
                    <input
                      disabled={!canEditOrder}
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value)}
                      className="w-full px-2.5 py-1.5 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded bg-white dark:bg-slate-900"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#667085]">Giảm giá (VND)</span>
                    <input
                      disabled={!canEditOrder}
                      type="number"
                      min={0}
                      value={discountAmount}
                      onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded bg-white dark:bg-slate-900"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#667085]">Thuế VAT (%)</span>
                    <input
                      disabled={!canEditOrder}
                      type="number"
                      min={0}
                      max={25}
                      value={taxRate}
                      onChange={(e) => setTaxRate(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded bg-white dark:bg-slate-900"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="font-semibold text-[#667085]">Ngân sách Ads tách riêng</span>
                    <input
                      disabled={!canEditOrder}
                      type="number"
                      min={0}
                      value={adBudgetSeparated}
                      onChange={(e) => setAdBudgetSeparated(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-2.5 py-1.5 font-mono border border-[#E4E7EC] dark:border-slate-700 rounded bg-white dark:bg-slate-900"
                    />
                  </label>
                </div>

                <div className="border-t border-[#E4E7EC] dark:border-slate-700 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5">
                  <div className="flex justify-between"><span>Tạm tính dịch vụ:</span><span className="font-mono">{formatMoney(livePricing.subtotalFirst)}</span></div>
                  <div className="flex justify-between"><span>Phí khởi tạo:</span><span className="font-mono">{formatMoney(livePricing.setupTotal)}</span></div>
                  <div className="flex justify-between"><span>Giảm giá:</span><span className="font-mono text-[#DC2626]">-{formatMoney(livePricing.disc)}</span></div>
                  <div className="flex justify-between"><span>VAT ({taxRate}%):</span><span className="font-mono">{formatMoney(livePricing.vat)}</span></div>
                  <div className="flex justify-between font-bold text-sm text-[#081B33] dark:text-white pt-1.5 border-t border-[#E4E7EC] dark:border-slate-700">
                    <span>Tổng thanh toán đầu:</span>
                    <span className="font-mono text-[#155EEF]">{formatMoney(livePricing.total)}</span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-[#E4E7EC] dark:border-slate-700">
                    <span>Ước tính gia hạn / kỳ:</span>
                    <span className="font-mono">{formatMoney(livePricing.renewalEst)}</span>
                  </div>
                  {canViewCost && (
                    <>
                      <div className="flex justify-between text-[#667085]"><span>Tổng giá vốn (nội bộ):</span><span className="font-mono">{formatMoney(livePricing.costTotal)}</span></div>
                      <div className="flex justify-between font-semibold text-[#00B8A9]">
                        <span>Lãi gộp ước tính ({livePricing.grossMargin.toFixed(1)}%):</span>
                        <span className="font-mono">{formatMoney(livePricing.grossProfit)}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'finance' && (
            <div className="space-y-4">
              {/* Payment Milestones */}
              <div className="border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="p-3.5 bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 font-bold text-sm">
                  Lịch thanh toán nhiều đợt ({linkedMilestones.length})
                </div>
                {linkedMilestones.length === 0 ? (
                  <p className="p-4 text-[#667085]">Đơn hàng này không chia đợt thanh toán.</p>
                ) : (
                  <table className="w-full text-xs border-collapse">
                    <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
                      {linkedMilestones.map((pm) => (
                        <tr key={pm.id}>
                          <td className="p-3 font-medium">{pm.label}</td>
                          <td className="p-3 text-right font-mono">{formatMoney(pm.expectedAmount)}</td>
                          <td className="p-3 text-right font-mono font-semibold">{formatMoney(pm.receivedAmount)}</td>
                          <td className="p-3"><StatusText status={pm.paymentStatus} /></td>
                          <td className="p-3 text-right">
                            {pm.paymentStatus !== 'paid' && canEditOrder && (
                              <button
                                type="button"
                                onClick={() => v11Actions.payOrderMilestone(pm.id)}
                                className="px-2.5 py-1 bg-[#155EEF] text-white rounded"
                              >
                                Thu Demo
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Linked Commissions */}
              <div className="border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-hidden">
                <div className="p-3.5 bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 font-bold text-sm">
                  Hoa hồng gắn với đơn hàng ({linkedCommissions.length})
                </div>
                {linkedCommissions.length === 0 ? (
                  <p className="p-4 text-[#667085]">Chưa phát sinh hoa hồng cho đơn hàng này.</p>
                ) : (
                  <table className="w-full text-xs border-collapse">
                    <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
                      {linkedCommissions.map((c) => (
                        <tr key={c.id}>
                          <td className="p-3 font-mono font-semibold">{c.code}</td>
                          <td className="p-3">{c.partnerName}</td>
                          <td className="p-3 font-mono">{c.rate}%</td>
                          <td className="p-3 text-right font-mono font-semibold">{formatMoney(c.commissionAmount)}</td>
                          <td className="p-3"><StatusText status={c.commissionStatus} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Provisioned Subscriptions & Projects */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-2">
                  <p className="font-bold text-sm">Thuê bao đã khởi tạo ({linkedSubscriptions.length})</p>
                  {linkedSubscriptions.length === 0 ? (
                    <p className="text-[#667085]">Chưa có thuê bao gắn với đơn này.</p>
                  ) : (
                    linkedSubscriptions.map((sub) => (
                      <div key={sub.id} className="flex justify-between items-center py-1 border-b border-[#E4E7EC] dark:border-slate-800 last:border-0">
                        <span>{sub.code} · {sub.productName}</span>
                        <StatusText status={sub.subStatus} />
                      </div>
                    ))
                  )}
                </div>
                <div className="border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4 space-y-2">
                  <p className="font-bold text-sm">Dự án triển khai ({linkedProjects.length})</p>
                  {linkedProjects.length === 0 ? (
                    <p className="text-[#667085]">Chưa có dự án gắn với đơn này.</p>
                  ) : (
                    linkedProjects.map((prj) => (
                      <div key={prj.id} className="flex justify-between items-center py-1 border-b border-[#E4E7EC] dark:border-slate-800 last:border-0">
                        <span>{prj.code} · {prj.name}</span>
                        <StatusText status={prj.stage} />
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'timeline' && (
            <div className="space-y-4">
              {order.adjustments && order.adjustments.length > 0 && (
                <div className="border border-amber-200 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20 rounded-lg p-3.5 space-y-2">
                  <p className="text-xs font-bold text-amber-900 dark:text-amber-200">Lịch sử điều chỉnh tài chính (Immutable Adjustments)</p>
                  {order.adjustments.map((adj) => (
                    <div key={adj.id} className="text-xs border-t border-amber-200/70 dark:border-amber-800/60 pt-2 flex flex-wrap justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#101828] dark:text-white">{adj.reason}</p>
                        <p className="text-[11px] font-mono text-[#667085]">
                          {adj.field}: {typeof adj.previousValue === 'number' ? formatMoney(adj.previousValue) : adj.previousValue} → {typeof adj.newValue === 'number' ? formatMoney(adj.newValue) : adj.newValue}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono text-[#667085]">{adj.actor} · {formatDate(adj.createdAt)}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="border border-[#E4E7EC] dark:border-slate-800 rounded-lg divide-y divide-[#E4E7EC] dark:divide-slate-800">
                {[...order.timeline].reverse().map((ev, i) => (
                  <div key={`${ev.time}-${i}`} className="p-3.5 flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#155EEF] shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="font-medium text-[#101828] dark:text-white">{ev.label}</p>
                      <p className="text-[11px] text-[#667085] font-mono">
                        {formatDate(ev.time)} · {ev.actor}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer with Review Note + Quick Status + Save */}
        <div className="p-4 border-t border-[#E4E7EC] dark:border-slate-800 bg-[#F7F9FC] dark:bg-slate-900 space-y-3 shrink-0">
          {canEditOrder && (
            <div className="space-y-2">
              {isFinancialLockedWarning && (
                <label className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={adjustmentMode}
                    onChange={(e) => setAdjustmentMode(e.target.checked)}
                    className="accent-[#155EEF]"
                  />
                  Bật chế độ Điều chỉnh (Adjustment) — đơn đã thanh toán sẽ lưu bản ghi Trước/Sau + lý do thay vì ghi đè âm thầm.
                </label>
              )}
              {orderStatus === 'paid' && order.orderStatus !== 'paid' && (!order.paymentRecords || order.paymentRecords.length === 0) && (
                <input
                  value={paymentReference}
                  onChange={(e) => setPaymentReference(e.target.value)}
                  placeholder="Mã tham chiếu thanh toán (bắt buộc để chuyển sang Đã thanh toán, VD: VCB-FT123456)"
                  className="w-full px-3 py-2 text-xs border border-amber-300 dark:border-amber-700 rounded-md bg-white dark:bg-slate-800 font-mono"
                />
              )}
              <input
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder={
                  isFinancialLockedWarning && adjustmentMode
                    ? 'Bắt buộc: Nhập lý do điều chỉnh tài chính (sẽ ghi Audit Log)...'
                    : 'Ghi chú review / lý do chỉnh sửa (sẽ lưu vào lịch sử đơn hàng & Audit Log)...'
                }
                className="w-full px-3 py-2 text-xs border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800"
              />
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {canEditOrder && order.orderStatus === 'pending_payment' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleQuickStatus('paid')}
                    className="px-2.5 py-1.5 text-xs font-semibold bg-[#16A34A] text-white rounded-md"
                  >
                    Xác nhận đã thu
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickStatus('cancelled')}
                    className="px-2.5 py-1.5 text-xs font-semibold border border-[#E4E7EC] dark:border-slate-700 bg-white dark:bg-slate-800 rounded-md"
                  >
                    Hủy đơn
                  </button>
                </>
              )}
              {canEditOrder && order.orderStatus === 'paid' && (
                <>
                  <button
                    type="button"
                    onClick={() => handleQuickStatus('processing')}
                    className="px-2.5 py-1.5 text-xs font-semibold border border-[#155EEF] text-[#155EEF] bg-white dark:bg-slate-800 rounded-md"
                  >
                    Chuyển đang xử lý
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickStatus('completed')}
                    className="px-2.5 py-1.5 text-xs font-semibold bg-[#155EEF] text-white rounded-md"
                  >
                    Hoàn tất
                  </button>
                </>
              )}
              {canEditOrder && order.orderStatus === 'processing' && (
                <button
                  type="button"
                  onClick={() => handleQuickStatus('completed')}
                  className="px-2.5 py-1.5 text-xs font-semibold bg-[#155EEF] text-white rounded-md"
                >
                  Hoàn tất
                </button>
              )}
              {canEditOrder && (order.orderStatus === 'paid' || order.orderStatus === 'completed' || order.orderStatus === 'processing') && (
                <button
                  type="button"
                  onClick={() => handleQuickStatus('refunded')}
                  className="px-2.5 py-1.5 text-xs font-semibold border border-[#DC2626] text-[#DC2626] bg-white dark:bg-slate-800 rounded-md"
                >
                  Hoàn tiền (đảo HH)
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-semibold border border-[#E4E7EC] dark:border-slate-700 bg-white dark:bg-slate-800 rounded-md"
              >
                Đóng
              </button>
              {canEditOrder && (
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#155EEF] text-white rounded-md hover:bg-[#2970FF]"
                >
                  <Save className="w-3.5 h-3.5" /> Lưu thay đổi
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
