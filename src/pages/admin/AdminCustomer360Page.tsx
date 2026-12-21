import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, FileText, Headphones, Layers, ShoppingBag, StickyNote } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { ROLE_DEFINITIONS } from '../../config/roles';
import { CLIENT_ENV } from '../../config/env';
import { StatusText } from '../../components/common/StatusText';
import { formatDate, formatMoney } from '../../utils/format';

export const AdminCustomer360Page: React.FC = () => {
  const { customerId = '' } = useParams<{ customerId: string }>();
  const db = useNexoStore((s) => s.db);
  const activeRole = useNexoStore((s) => s.activeRole);
  const roleDef = ROLE_DEFINITIONS[activeRole];
  const canViewCost = roleDef.canViewCostPrice;
  const canViewInternalNotes =
    activeRole === 'admin' ||
    activeRole === 'super_admin' ||
    activeRole === 'sales_executive' ||
    activeRole === 'technical_support' ||
    activeRole === 'finance';

  const [tab, setTab] = useState<'overview' | 'orders' | 'quotes' | 'services' | 'tickets' | 'timeline'>('overview');

  const customer = useMemo(
    () => db.customers.find((c) => c.id === customerId || c.email.toLowerCase() === decodeURIComponent(customerId).toLowerCase()),
    [db.customers, customerId]
  );

  const org = useMemo(
    () => (customer ? db.organizations.find((o) => o.name === customer.companyName || o.email === customer.email) : undefined),
    [db.organizations, customer]
  );

  const orders = useMemo(
    () =>
      customer
        ? db.orders.filter(
            (o) => o.customerEmail.toLowerCase() === customer.email.toLowerCase() || (org && o.organizationId === org.id)
          )
        : [],
    [db.orders, customer, org]
  );

  const quotes = useMemo(
    () =>
      customer
        ? db.quotations.filter(
            (q) => q.customerEmail.toLowerCase() === customer.email.toLowerCase() || (org && q.organizationId === org.id)
          )
        : [],
    [db.quotations, customer, org]
  );

  const subs = useMemo(
    () => (org ? db.subscriptions.filter((s) => s.organizationId === org.id) : []),
    [db.subscriptions, org]
  );

  const tickets = useMemo(
    () => (org ? db.tickets.filter((t) => t.organizationId === org.id) : []),
    [db.tickets, org]
  );

  if (!customer) {
    return (
      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-8 text-center space-y-3">
        <h1 className="text-lg font-bold text-[#081B33] dark:text-white">Không tìm thấy hồ sơ Customer 360</h1>
        <p className="text-xs text-[#667085]">Mã khách hàng: <span className="font-mono">{customerId}</span></p>
        <Link to="/admin/customers" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#155EEF] hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Quay lại danh sách khách hàng
        </Link>
      </div>
    );
  }

  const paidOrders = orders.filter((o) => o.paymentStatus === 'paid');
  const cashCollected = paidOrders.reduce((sum, o) => sum + o.pricing.totalFirstPayment, 0);
  const bookingValue = orders.reduce((sum, o) => sum + o.pricing.totalFirstPayment, 0);
  const receivables = Math.max(0, bookingValue - cashCollected);
  const totalCost = paidOrders.reduce(
    (sum, o) => sum + o.items.reduce((is, it) => is + (it.costPrice || 0) * it.quantity, 0),
    0
  );
  const grossMarginText =
    canViewCost && cashCollected > 0 && totalCost > 0
      ? `${(((cashCollected - totalCost) / cashCollected) * 100).toFixed(1)}%`
      : 'N/A';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link to="/admin/customers" className="inline-flex items-center gap-1 text-xs font-semibold text-[#155EEF] hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> Danh sách khách hàng
          </Link>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">
            Customer 360: {customer.fullName}
          </h1>
          <p className="text-xs text-[#667085]">
            {customer.email} · {customer.companyName} · Phân khúc: <strong>{customer.segment}</strong> · Phụ trách: {customer.accountOwner}
            {CLIENT_ENV.isDemo ? ' · (Dữ liệu Demo)' : ' · (Xem trước seed — chưa nối Admin SDK Firestore live)'}
          </p>
        </div>
        {org && (
          <div className="inline-flex items-center gap-2 px-3 py-2 bg-[#F7F9FC] dark:bg-slate-800 border border-[#E4E7EC] dark:border-slate-700 rounded-md text-xs">
            <Building2 className="w-4 h-4 text-[#155EEF]" />
            <span>MST: <strong className="font-mono">{org.taxCode}</strong> · {org.branchCount} CN</span>
          </div>
        )}
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-[11px] text-[#667085]">Booking Value</p>
          <p className="text-lg font-bold font-mono tabular-nums text-[#081B33] dark:text-white mt-1">{formatMoney(bookingValue)}</p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-[11px] text-[#667085]">Cash Collected</p>
          <p className="text-lg font-bold font-mono tabular-nums text-[#16A34A] mt-1">{formatMoney(cashCollected)}</p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-[11px] text-[#667085]">Receivables (Công nợ)</p>
          <p className="text-lg font-bold font-mono tabular-nums text-[#D97706] mt-1">{formatMoney(receivables)}</p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-[11px] text-[#667085]">Dịch vụ / Ticket</p>
          <p className="text-lg font-bold font-mono tabular-nums text-[#081B33] dark:text-white mt-1">{subs.length} / {tickets.length}</p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-[11px] text-[#667085]">Biên gộp nội bộ</p>
          <p className="text-lg font-bold font-mono tabular-nums text-[#155EEF] mt-1">
            {canViewCost ? grossMarginText : 'Giới hạn RBAC'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-4 border-b border-[#E4E7EC] dark:border-slate-800">
        {[
          { id: 'overview', label: 'Tổng quan', icon: Building2 },
          { id: 'orders', label: `Đơn hàng (${orders.length})`, icon: ShoppingBag },
          { id: 'quotes', label: `Báo giá (${quotes.length})`, icon: FileText },
          { id: 'services', label: `Thuê bao (${subs.length})`, icon: Layers },
          { id: 'tickets', label: `Tickets (${tickets.length})`, icon: Headphones },
          { id: 'timeline', label: 'Timeline & Ghi chú', icon: StickyNote },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold pb-2.5 border-b-2 transition-colors ${
                tab === t.id
                  ? 'border-[#155EEF] text-[#155EEF]'
                  : 'border-transparent text-[#667085] hover:text-[#101828]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        {tab === 'overview' && (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2">
              <p className="font-bold text-sm text-[#081B33] dark:text-white">Thông tin liên hệ</p>
              <p>Họ tên: <strong>{customer.fullName}</strong></p>
              <p>Email: <span className="font-mono">{customer.email}</span></p>
              <p>SĐT: <span className="font-mono">{customer.phone}</span></p>
              <p>Doanh nghiệp: <strong>{customer.companyName}</strong></p>
            </div>
            <div className="space-y-2">
              <p className="font-bold text-sm text-[#081B33] dark:text-white">Kiểm soát quyền xem dữ liệu nội bộ</p>
              <p className="text-[#667085]">
                Vai trò hiện tại: <strong className="font-mono">{activeRole}</strong>.
                {' '}Giá vốn &amp; biên lợi nhuận: <strong>{canViewCost ? 'Được phép xem' : 'Đã ẩn theo RBAC'}</strong>.
                {' '}Ghi chú nội bộ: <strong>{canViewInternalNotes ? 'Được phép xem' : 'Đã ẩn theo RBAC'}</strong>.
              </p>
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <table className="w-full text-xs text-left min-w-[640px]">
            <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC]">
              <tr>
                <th className="p-3">Mã đơn</th>
                <th className="p-3">Ngày tạo</th>
                <th className="p-3 text-right">Tổng tiền</th>
                <th className="p-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {orders.length === 0 ? (
                <tr><td colSpan={4} className="p-6 text-center text-[#667085]">Chưa có đơn hàng nào.</td></tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id}>
                    <td className="p-3 font-mono font-semibold text-[#155EEF]">
                      <Link to={`/admin/orders/${o.id}`} className="hover:underline">{o.code}</Link>
                    </td>
                    <td className="p-3 font-mono">{formatDate(o.createdAt)}</td>
                    <td className="p-3 text-right font-mono font-semibold">{formatMoney(o.pricing.totalFirstPayment)}</td>
                    <td className="p-3"><StatusText status={o.orderStatus} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {tab === 'quotes' && (
          <table className="w-full text-xs text-left min-w-[600px]">
            <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC]">
              <tr>
                <th className="p-3">Mã BG</th>
                <th className="p-3">Tiêu đề</th>
                <th className="p-3 text-right">Giá trị</th>
                <th className="p-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {quotes.length === 0 ? (
                <tr><td colSpan={4} className="p-6 text-center text-[#667085]">Chưa có báo giá nào.</td></tr>
              ) : (
                quotes.map((q) => (
                  <tr key={q.id}>
                    <td className="p-3 font-mono font-semibold text-[#155EEF]">{q.code}</td>
                    <td className="p-3">{q.title}</td>
                    <td className="p-3 text-right font-mono">{formatMoney(q.totalAmount)}</td>
                    <td className="p-3"><StatusText status={q.quoteStatus} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {tab === 'services' && (
          <table className="w-full text-xs text-left min-w-[620px]">
            <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC]">
              <tr>
                <th className="p-3">Dịch vụ</th>
                <th className="p-3">Gói</th>
                <th className="p-3">Hết hạn</th>
                <th className="p-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {subs.length === 0 ? (
                <tr><td colSpan={4} className="p-6 text-center text-[#667085]">Chưa có thuê bao gắn với tổ chức này.</td></tr>
              ) : (
                subs.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3 font-semibold">{s.productName}</td>
                    <td className="p-3">{s.planName} · {s.billingCycle}</td>
                    <td className="p-3 font-mono">{formatDate(s.endDate)}</td>
                    <td className="p-3"><StatusText status={s.subStatus} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {tab === 'tickets' && (
          <table className="w-full text-xs text-left min-w-[600px]">
            <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC]">
              <tr>
                <th className="p-3">Mã</th>
                <th className="p-3">Chủ đề</th>
                <th className="p-3">Ưu tiên</th>
                <th className="p-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
              {tickets.length === 0 ? (
                <tr><td colSpan={4} className="p-6 text-center text-[#667085]">Chưa có ticket hỗ trợ.</td></tr>
              ) : (
                tickets.map((t) => (
                  <tr key={t.id}>
                    <td className="p-3 font-mono font-semibold text-[#155EEF]">{t.code}</td>
                    <td className="p-3">{t.subject}</td>
                    <td className="p-3">{t.priority}</td>
                    <td className="p-3"><StatusText status={t.ticketStatus} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {tab === 'timeline' && (
          <div className="p-5 space-y-3 text-xs">
            {canViewInternalNotes ? (
              <>
                <p className="font-bold text-[#081B33] dark:text-white">Ghi chú nội bộ &amp; Nhật ký hoạt động</p>
                <div className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
                  {orders.slice(0, 5).map((o) => (
                    <div key={o.id} className="py-2">
                      <span className="font-mono text-[#667085] mr-2">{formatDate(o.createdAt)}</span>
                      <span>Đơn hàng <strong>{o.code}</strong> ({o.orderStatus} / {o.paymentStatus}) — {formatMoney(o.pricing.totalFirstPayment)}</span>
                    </div>
                  ))}
                  {orders.length === 0 && (
                    <p className="text-[#667085] py-2">Chưa có sự kiện nào được ghi nhận.</p>
                  )}
                </div>
              </>
            ) : (
              <p className="text-[#667085]">Vai trò hiện tại không có quyền xem ghi chú nội bộ và nhật ký tài khoản.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
