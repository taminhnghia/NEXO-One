import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, Eye, Search } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useNexoStore } from '../../stores/useNexoStore';
import { v11Actions } from '../../stores/useV11Store';
import { CLIENT_ENV } from '../../config/env';
import { getAuthBearerHeader } from '../../services/firestoreBusinessService';
import { formatDate, formatMoney, matchesSearch } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';
import { AdminOrderEditorDrawer } from '../../components/admin/AdminOrderEditorDrawer';
import { ROLE_DEFINITIONS } from '../../config/roles';
import type { CurrencyCode, OrderStatus } from '../../types';

export const AdminExecutiveDashboard: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const activeRole = useNexoStore((s) => s.activeRole);
  const canViewCost = ROLE_DEFINITIONS[activeRole].canViewCostPrice;
  const isDemoMode = CLIENT_ENV.isDemo;
  const [range, setRange] = useState<'all' | 'today' | 'week' | 'month' | 'quarter' | 'year'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [serverState, setServerState] = useState<{
    loading: boolean;
    dbStatus: 'unknown' | 'ready' | 'unconfigured' | 'error';
    message: string;
    organizationScope: string;
    primaryCurrency: string;
    mixedCurrenciesDetected: boolean;
    pageCount: number | null;
    filteredTotalOrders: number | null;
    globalTotalOrders: number | null;
    globalTotalLeads: number | null;
    totalCustomersEstimate: number | null;
    openTickets: number | null;
    activeSubscriptions: number | null;
    confirmedOrderValue: number | null;
    collectedRevenue: number | null;
    refundedAmount: number | null;
    canceledOrderValue: number | null;
    outstandingReceivables: number | null;
    mrrExclSetup: number | null;
    approvedCommissions: number | null;
    byCurrency: Record<string, { currency: string; confirmedOrderValue: number; collectedRevenue: number; refundedAmount: number; outstandingReceivables: number }>;
  }>({
    loading: !isDemoMode,
    dbStatus: 'unknown',
    message: '',
    organizationScope: 'ALL',
    primaryCurrency: 'VND',
    mixedCurrenciesDetected: false,
    pageCount: null,
    filteredTotalOrders: null,
    globalTotalOrders: null,
    globalTotalLeads: null,
    totalCustomersEstimate: null,
    openTickets: null,
    activeSubscriptions: null,
    confirmedOrderValue: null,
    collectedRevenue: null,
    refundedAmount: null,
    canceledOrderValue: null,
    outstandingReceivables: null,
    mrrExclSetup: null,
    approvedCommissions: null,
    byCurrency: {},
  });

  useEffect(() => {
    if (isDemoMode) return;
    let cancelled = false;
    setServerState((s) => ({ ...s, loading: true }));
    (async () => {
      try {
        const headers = await getAuthBearerHeader();
        const qs = new URLSearchParams({ action: 'kpis', timezone: 'Asia/Ho_Chi_Minh' });
        if (startDate) qs.set('startDate', startDate);
        if (endDate) qs.set('endDate', endDate);
        const kpiRes = await fetch(`/api/ops?${qs.toString()}`, { cache: 'no-store', headers });
        if (cancelled) return;
        if (kpiRes.status === 503) {
          setServerState((s) => ({
            ...s,
            loading: false,
            dbStatus: 'unconfigured',
            message: 'Cơ sở dữ liệu máy chủ (Firebase Admin SDK) chưa được cấu hình IAM. Không hiển thị số liệu Demo để tránh nhầm lẫn doanh thu thật.',
          }));
          return;
        }
        if (!kpiRes.ok) {
          setServerState((s) => ({
            ...s,
            loading: false,
            dbStatus: 'error',
            message: `Không đọc được tổng hợp KPI từ máy chủ (HTTP ${kpiRes.status}). Không quy lỗi thành doanh thu 0.`,
          }));
          return;
        }
        const json = (await kpiRes.json()) as {
          data?: {
            organizationScope?: string;
            primaryCurrency?: string;
            mixedCurrenciesDetected?: boolean;
            pageCount?: number;
            filteredTotalOrders?: number;
            globalTotalOrders?: number | null;
            globalTotalLeads?: number;
            totalCustomersEstimate?: number | null;
            openTickets?: number;
            activeSubscriptions?: number;
            confirmedOrderValue?: number;
            collectedRevenue?: number;
            refundedAmount?: number;
            canceledOrderValue?: number;
            outstandingReceivables?: number;
            mrrExclSetup?: number | null;
            approvedCommissions?: number;
            byCurrency?: Record<string, { currency: string; confirmedOrderValue: number; collectedRevenue: number; refundedAmount: number; outstandingReceivables: number }>;
          };
        };
        const d = json.data || {};
        setServerState({
          loading: false,
          dbStatus: 'ready',
          message: '',
          organizationScope: d.organizationScope || 'ALL',
          primaryCurrency: d.primaryCurrency || 'VND',
          mixedCurrenciesDetected: Boolean(d.mixedCurrenciesDetected),
          pageCount: typeof d.pageCount === 'number' ? d.pageCount : null,
          filteredTotalOrders: typeof d.filteredTotalOrders === 'number' ? d.filteredTotalOrders : null,
          globalTotalOrders: typeof d.globalTotalOrders === 'number' ? d.globalTotalOrders : null,
          globalTotalLeads: typeof d.globalTotalLeads === 'number' ? d.globalTotalLeads : null,
          totalCustomersEstimate: typeof d.totalCustomersEstimate === 'number' ? d.totalCustomersEstimate : null,
          openTickets: typeof d.openTickets === 'number' ? d.openTickets : null,
          activeSubscriptions: typeof d.activeSubscriptions === 'number' ? d.activeSubscriptions : null,
          confirmedOrderValue: typeof d.confirmedOrderValue === 'number' ? d.confirmedOrderValue : null,
          collectedRevenue: typeof d.collectedRevenue === 'number' ? d.collectedRevenue : null,
          refundedAmount: typeof d.refundedAmount === 'number' ? d.refundedAmount : null,
          canceledOrderValue: typeof d.canceledOrderValue === 'number' ? d.canceledOrderValue : null,
          outstandingReceivables: typeof d.outstandingReceivables === 'number' ? d.outstandingReceivables : null,
          mrrExclSetup: typeof d.mrrExclSetup === 'number' ? d.mrrExclSetup : null,
          approvedCommissions: typeof d.approvedCommissions === 'number' ? d.approvedCommissions : null,
          byCurrency: d.byCurrency || {},
        });
      } catch {
        if (!cancelled) {
          setServerState((s) => ({
            ...s,
            loading: false,
            dbStatus: 'error',
            message: 'Mất kết nối tới API /api/ops?action=kpis khi tải Executive Dashboard.',
          }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isDemoMode, startDate, endDate]);

  const metrics = useMemo(() => {
    const now = Date.now();
    const cutoffMap: Record<typeof range, number> = {
      all: 0,
      today: now - 86400000,
      week: now - 7 * 86400000,
      month: now - 30 * 86400000,
      quarter: now - 90 * 86400000,
      year: now - 365 * 86400000,
    };
    const cutoff = cutoffMap[range];
    const inRange = (iso: string) => cutoff === 0 || new Date(iso).getTime() >= cutoff;

    const scopedOrders = db.orders.filter((o) => inRange(o.createdAt));
    const paidOrders = scopedOrders.filter((o) => o.paymentStatus === 'paid');
    const bookingValue = scopedOrders.reduce((s, o) => s + o.pricing.totalFirstPayment, 0);
    const totalRevenue = paidOrders.reduce((s, o) => s + o.pricing.subtotalFirstPayment + o.pricing.setupFeesTotal - o.pricing.discountAmount, 0);
    const totalCollected = paidOrders.reduce((s, o) => s + o.pricing.totalFirstPayment, 0);
    const receivables = Math.max(0, bookingValue - totalCollected);
    const totalCost = paidOrders.reduce((s, o) => s + o.items.reduce((is, it) => is + it.costPrice * it.quantity, 0), 0);
    const hasCostBasis = paidOrders.length > 0 && totalCost > 0;
    const grossProfit = totalRevenue - totalCost;
    const grossMargin = totalRevenue > 0 && hasCostBasis ? (grossProfit / totalRevenue) * 100 : null;

    const activeSubs = db.subscriptions.filter((s) => s.subStatus === 'Active');
    const mrr = activeSubs.reduce((s, x) => s + (x.billingCycle === 'annually' ? Math.round(x.renewalPrice / 12) : x.billingCycle === 'quarterly' ? Math.round(x.renewalPrice / 3) : x.renewalPrice), 0);
    const arr = mrr * 12;
    const aov = paidOrders.length > 0 ? Math.round(totalRevenue / paidOrders.length) : null;
    const pipelineValue = db.leads.filter((l) => l.stage !== 'Won' && l.stage !== 'Lost' && inRange(l.createdAt)).reduce((s, l) => s + l.estimatedValue, 0);
    const commissionPayable = db.commissions.filter((c) => c.commissionStatus === 'Pending' || c.commissionStatus === 'Approved' || c.commissionStatus === 'Available').reduce((s, c) => s + c.commissionAmount, 0);

    const byTypeMap = new Map<string, number>();
    for (const o of paidOrders) {
      for (const it of o.items) {
        byTypeMap.set(it.serviceType, (byTypeMap.get(it.serviceType) || 0) + it.lineTotal);
      }
    }
    const byCategoryData = Array.from(byTypeMap.entries())
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const trendMap = new Map<string, number>();
    for (const o of paidOrders) {
      const m = o.createdAt.slice(0, 7);
      trendMap.set(m, (trendMap.get(m) || 0) + o.pricing.totalFirstPayment);
    }
    const trendData = Array.from(trendMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, revenue]) => ({ month, revenue }));

    return {
      bookingValue,
      totalRevenue,
      totalCollected,
      receivables,
      hasCostBasis,
      grossProfit,
      grossMargin,
      mrr,
      arr,
      aov,
      pipelineValue,
      commissionPayable,
      activeSubsCount: activeSubs.length,
      paidCount: paidOrders.length,
      scopedOrderCount: scopedOrders.length,
      byCategoryData,
      trendData,
    };
  }, [db, range]);

  if (!isDemoMode) {
    const dbReady = serverState.dbStatus === 'ready';
    const cur = serverState.primaryCurrency || 'VND';
    const fmtCurrency: CurrencyCode = cur === 'USD' ? 'USD' : 'VND';
    const fmtOrNA = (val: number | null) =>
      serverState.loading ? '...' : dbReady && val !== null ? formatMoney(val, fmtCurrency, db.currencies) : 'NOT_AVAILABLE';
    const currencyList = Object.values(serverState.byCurrency);
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Executive Dashboard V3 (Real Data Policy)</h1>
            <p className="text-xs text-[#667085] mt-1">
              Phạm vi: <strong className="font-mono">{serverState.organizationScope}</strong> · Tiền tệ chính: <strong className="font-mono">{cur}</strong> · Không cộng trộn đa tiền tệ và không thay thế KPI thiếu bằng số 0.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              aria-label="Từ ngày"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-2.5 py-1.5 border border-[#E4E7EC] rounded-md bg-white dark:bg-[#0F172A]"
            />
            <span className="text-[#667085]">→</span>
            <input
              type="date"
              aria-label="Đến ngày"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2.5 py-1.5 border border-[#E4E7EC] rounded-md bg-white dark:bg-[#0F172A]"
            />
          </div>
        </div>

        {serverState.message && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-xs text-[#92400E] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{serverState.message}</span>
          </div>
        )}

        {serverState.mixedCurrenciesDetected && (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-[#155EEF]">
            Phát hiện nhiều loại tiền tệ ({currencyList.map((c) => c.currency).join(', ')}). Các KPI chính đang hiển thị riêng theo <strong>{cur}</strong>.
          </div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { l: 'Đơn hàng (Phạm vi lọc)', v: serverState.loading ? '...' : dbReady && serverState.filteredTotalOrders !== null ? String(serverState.filteredTotalOrders) : 'NOT_AVAILABLE', s: dbReady ? `Global: ${serverState.globalTotalOrders !== null ? serverState.globalTotalOrders : 'Giới hạn RBAC'} · page=${serverState.pageCount ?? 0}` : 'Chưa kết nối Admin SDK' },
            { l: 'Khách hàng / Leads thực', v: serverState.loading ? '...' : dbReady ? `${serverState.totalCustomersEstimate !== null ? serverState.totalCustomersEstimate : 'N/A'} / ${serverState.globalTotalLeads ?? 'N/A'}` : 'NOT_AVAILABLE', s: dbReady ? 'Từ customerProfiles & leads .count()' : 'Chưa kết nối Admin SDK' },
            { l: 'Giá trị đơn đã xác nhận', v: fmtOrNA(serverState.confirmedOrderValue), s: `Đơn hủy riêng: ${fmtOrNA(serverState.canceledOrderValue)}` },
            { l: 'Thực thu (gồm Partial)', v: fmtOrNA(serverState.collectedRevenue), s: `Hoàn tiền: ${fmtOrNA(serverState.refundedAmount)}` },
            { l: 'Công nợ phải thu', v: fmtOrNA(serverState.outstandingReceivables), s: 'Confirmed - Collected - Refunded' },
            { l: 'MRR (loại trừ phí khởi tạo)', v: fmtOrNA(serverState.mrrExclSetup), s: `${serverState.activeSubscriptions ?? 'N/A'} thuê bao active` },
            { l: 'Ticket đang mở', v: serverState.loading ? '...' : dbReady && serverState.openTickets !== null ? String(serverState.openTickets) : 'NOT_AVAILABLE', s: 'open / in_progress / waiting / escalated' },
            { l: 'Hoa hồng đã duyệt', v: canViewCost ? fmtOrNA(serverState.approvedCommissions) : 'Giới hạn RBAC', s: 'REAL_PAYOUT_ENABLED=false' },
          ].map((k) => (
            <div key={k.l} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5">
              <p className="text-xs text-[#667085]">{k.l}</p>
              <p className="text-xl font-bold font-mono tabular-nums text-[#081B33] dark:text-white mt-1.5">{k.v}</p>
              <p className="text-[11px] text-[#667085] mt-1">{k.s}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Executive Dashboard V2 (Demo Mode)</h1>
          <p className="text-xs text-[#667085] mt-1">
            Tách biệt rõ Pipeline / Booking / Cash Collected / Receivables / MRR / ARR từ {metrics.scopedOrderCount} đơn trong kỳ.
          </p>
        </div>
        <select
          aria-label="Lọc khoảng thời gian"
          value={range}
          onChange={(e) => setRange(e.target.value as typeof range)}
          className="px-3 py-2 text-xs font-semibold border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-[#0F172A]"
        >
          <option value="all">Toàn thời gian</option>
          <option value="today">Hôm nay (24h)</option>
          <option value="week">7 ngày qua</option>
          <option value="month">30 ngày qua</option>
          <option value="quarter">Quý (90 ngày)</option>
          <option value="year">Năm (365 ngày)</option>
        </select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { l: 'Sales Pipeline (Lead mở)', v: formatMoney(metrics.pipelineValue), s: `${db.leads.length} tổng leads` },
          { l: 'Booking Value (Tổng đơn đặt)', v: formatMoney(metrics.bookingValue), s: `${metrics.scopedOrderCount} đơn trong kỳ` },
          { l: 'Cash Collected (Đã thu VAT)', v: formatMoney(metrics.totalCollected), s: `AOV: ${metrics.aov !== null ? formatMoney(metrics.aov) : 'N/A'}` },
          { l: 'Receivables (Phải thu)', v: formatMoney(metrics.receivables), s: `${metrics.paidCount} đơn đã thanh toán` },
          { l: 'MRR (Thuê bao Active)', v: metrics.activeSubsCount > 0 ? formatMoney(metrics.mrr) : 'N/A', s: `ARR: ${metrics.activeSubsCount > 0 ? formatMoney(metrics.arr) : 'N/A'}` },
          {
            l: 'Lợi nhuận gộp (nội bộ)',
            v: !canViewCost ? 'Giới hạn RBAC' : metrics.hasCostBasis ? formatMoney(metrics.grossProfit) : 'N/A',
            s: !canViewCost ? 'Chỉ Admin / Finance' : metrics.grossMargin !== null ? `Biên gộp: ${metrics.grossMargin.toFixed(1)}%` : 'Thiếu dữ liệu giá vốn',
          },
          { l: 'Hoa hồng phải trả', v: formatMoney(metrics.commissionPayable), s: `${db.partners.length} đối tác` },
          { l: 'Ticket đang mở / Dự án', v: `${db.tickets.filter((t) => t.ticketStatus !== 'Closed').length} / ${db.projects.length}`, s: 'Khối vận hành' },
        ].map((k) => (
          <div key={k.l} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5">
            <p className="text-xs text-[#667085]">{k.l}</p>
            <p className="text-lg sm:text-xl font-bold font-mono tabular-nums text-[#081B33] dark:text-white mt-1.5">{k.v}</p>
            <p className="text-[11px] text-[#667085] mt-1">{k.s}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5">
          <h2 className="text-sm font-bold text-[#101828] dark:text-white mb-4">Xu hướng tiền đã thu theo tháng</h2>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#667085' }} />
                <YAxis tick={{ fontSize: 11, fill: '#667085' }} />
                <Tooltip formatter={(v) => formatMoney(Number(v ?? 0))} />
                <Area type="monotone" dataKey="revenue" stroke="#155EEF" fill="#EFF5FF" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-5">
          <h2 className="text-sm font-bold text-[#101828] dark:text-white mb-4">Doanh thu theo loại dịch vụ</h2>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.byCategoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E7EC" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#667085' }} />
                <YAxis tick={{ fontSize: 11, fill: '#667085' }} />
                <Tooltip formatter={(v) => formatMoney(Number(v ?? 0))} />
                <Bar dataKey="revenue" fill="#00B8A9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminOrdersPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const updateOrderStatus = useNexoStore((s) => s.updateOrderStatus);
  const addToast = useNexoStore((s) => s.addToast);
  const navigate = useNavigate();
  const location = useLocation();
  const { orderId: routeOrderId } = useParams<{ orderId?: string }>();
  const basePath = location.pathname.startsWith('/super-admin') ? '/super-admin/orders' : '/admin/orders';

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [localOrderId, setLocalOrderId] = useState<string | null>(null);

  const activeOrderId = routeOrderId || localOrderId;
  const activeOrder = useMemo(
    () => (activeOrderId ? db.orders.find((o) => o.id === activeOrderId || o.code === activeOrderId) || null : null),
    [db.orders, activeOrderId]
  );

  const openOrder = (id: string) => {
    setLocalOrderId(id);
    if (routeOrderId) navigate(`${basePath}/${id}`);
  };

  const closeOrder = () => {
    setLocalOrderId(null);
    if (routeOrderId) navigate(basePath);
  };

  const filteredOrders = useMemo(() => {
    return db.orders.filter((o) => {
      if (statusFilter !== 'all' && o.orderStatus !== statusFilter) return false;
      if (!query.trim()) return true;
      const haystack = [
        o.code,
        o.customerName,
        o.customerEmail,
        o.companyName || '',
        o.referralCode || '',
        ...o.items.map((it) => `${it.productCode} ${it.productName}`),
      ].join(' ');
      return matchesSearch(haystack, query);
    });
  }, [db.orders, statusFilter, query]);

  const act = (id: string, status: 'paid' | 'processing' | 'completed' | 'refunded' | 'cancelled') => {
    const res = updateOrderStatus(id, status);
    addToast({ type: res.ok ? 'success' : 'error', title: res.message });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Quản lý Đơn hàng ({db.orders.length})</h1>
          <p className="text-xs text-[#667085] mt-1">Nhấn vào mã đơn hoặc nút Review / Sửa để mở chi tiết, chỉnh sửa dịch vụ, giá, thuế và ghi chú kiểm duyệt.</p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-3 bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm mã đơn, khách hàng, email, dịch vụ, mã đối tác..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-transparent"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'all')}
          className="px-3 py-2 text-xs border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-white dark:bg-slate-800"
        >
          <option value="all">Tất cả trạng thái ({db.orders.length})</option>
          <option value="pending_payment">Chờ thanh toán</option>
          <option value="paid">Đã thanh toán</option>
          <option value="processing">Đang triển khai</option>
          <option value="completed">Hoàn tất</option>
          <option value="cancelled">Đã hủy</option>
          <option value="refunded">Hoàn tiền</option>
          <option value="failed">Thất bại</option>
        </select>
        <span className="text-xs text-[#667085] font-mono">Hiển thị: {filteredOrders.length} đơn</span>
      </div>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <table className="w-full text-xs border-collapse min-w-[860px]">
          <thead>
            <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
              <th className="p-3 font-semibold">Mã đơn</th>
              <th className="p-3 font-semibold">Khách hàng</th>
              <th className="p-3 font-semibold">Dịch vụ</th>
              <th className="p-3 font-semibold">Ngày</th>
              <th className="p-3 font-semibold text-right">Tổng tiền</th>
              <th className="p-3 font-semibold">Trạng thái</th>
              <th className="p-3 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-[#667085]">
                  Không tìm thấy đơn hàng nào khớp bộ lọc.
                </td>
              </tr>
            ) : (
              filteredOrders.slice(0, 60).map((o) => (
                <tr key={o.id} className="hover:bg-[#F7F9FC]/70 dark:hover:bg-slate-800/40">
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => openOrder(o.id)}
                      className="font-mono font-semibold text-[#155EEF] hover:underline text-left"
                    >
                      {o.code}
                    </button>
                  </td>
                  <td className="p-3">
                    <p className="font-medium text-[#101828] dark:text-white">{o.customerName}</p>
                    <p className="text-[11px] text-[#667085]">{o.customerEmail}</p>
                  </td>
                  <td className="p-3 text-[#344054] dark:text-slate-300">
                    {o.items.length} mục{o.items[0] ? ` · ${o.items[0].productName}` : ''}
                  </td>
                  <td className="p-3 font-mono whitespace-nowrap">{formatDate(o.createdAt)}</td>
                  <td className="p-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">{formatMoney(o.pricing.totalFirstPayment)}</td>
                  <td className="p-3">
                    <div className="space-y-0.5">
                      <StatusText status={o.orderStatus} />
                      <p className="text-[10px] font-mono text-[#667085]">TT: {o.paymentStatus}</p>
                    </div>
                  </td>
                  <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openOrder(o.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#155EEF] text-[#155EEF] rounded hover:bg-[#EFF5FF] dark:hover:bg-blue-950/30 font-medium"
                    >
                      <Eye className="w-3 h-3" /> Review / Sửa
                    </button>
                    {o.orderStatus === 'pending_payment' && <button onClick={() => act(o.id, 'paid')} className="px-2 py-1 bg-[#16A34A] text-white rounded">Xác nhận thu</button>}
                    {o.orderStatus === 'paid' && <button onClick={() => act(o.id, 'completed')} className="px-2 py-1 bg-[#155EEF] text-white rounded">Hoàn tất</button>}
                    {(o.orderStatus === 'paid' || o.orderStatus === 'completed') && <button onClick={() => act(o.id, 'refunded')} className="px-2 py-1 border border-[#DC2626] text-[#DC2626] rounded">Hoàn tiền</button>}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <AdminOrderEditorDrawer order={activeOrder} onClose={closeOrder} onSelectOrder={openOrder} />

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800 font-bold text-sm">Lịch thanh toán nhiều đợt / Milestones (40% · 30% · 20% · 10%)</div>
        <table className="w-full text-xs border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
              <th className="p-3">Đơn hàng</th>
              <th className="p-3">Đợt thanh toán</th>
              <th className="p-3 text-right">Dự kiến</th>
              <th className="p-3 text-right">Đã thu</th>
              <th className="p-3">Trạng thái</th>
              <th className="p-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {db.v11.paymentSchedules.slice(0, 12).map((pm) => {
              const ord = db.orders.find((o) => o.id === pm.orderId);
              return (
                <tr key={pm.id}>
                  <td className="p-3 font-mono text-[#155EEF]">{ord?.code || pm.orderId}</td>
                  <td className="p-3">{pm.label}</td>
                  <td className="p-3 text-right font-mono tabular-nums">{formatMoney(pm.expectedAmount)}</td>
                  <td className="p-3 text-right font-mono tabular-nums font-semibold">{formatMoney(pm.receivedAmount)}</td>
                  <td className="p-3"><StatusText status={pm.paymentStatus} /></td>
                  <td className="p-3 text-right">
                    {pm.paymentStatus !== 'paid' && (
                      <button onClick={() => v11Actions.payOrderMilestone(pm.id)} className="px-2.5 py-1 bg-[#155EEF] text-white rounded">Thu Demo</button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const AdminPartnersPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const updateCommission = useNexoStore((s) => s.updateCommissionStatus);
  const updatePayout = useNexoStore((s) => s.updatePayoutStatus);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#081B33] dark:text-white">Đối tác, Hoa hồng &amp; Đối soát</h1>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800 font-bold text-sm">Hoa hồng cần duyệt ({db.commissions.length})</div>
        <table className="w-full text-xs border-collapse min-w-[700px]">
          <thead>
            <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
              <th className="p-3">Mã HH / Đơn</th>
              <th className="p-3">Đối tác</th>
              <th className="p-3 text-right">Hoa hồng</th>
              <th className="p-3">Trạng thái</th>
              <th className="p-3 text-right">Duyệt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {db.commissions.slice(0, 15).map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-mono">{c.code} · {c.orderCode}</td>
                <td className="p-3">{c.partnerName}</td>
                <td className="p-3 text-right font-mono font-semibold">{formatMoney(c.commissionAmount)}</td>
                <td className="p-3"><StatusText status={c.commissionStatus} /></td>
                <td className="p-3 text-right space-x-1.5">
                  {c.commissionStatus === 'Pending' && <button onClick={() => updateCommission(c.id, 'Approved')} className="px-2.5 py-1 bg-[#16A34A] text-white rounded">Duyệt HH</button>}
                  {c.commissionStatus === 'Approved' && <button onClick={() => updateCommission(c.id, 'Paid')} className="px-2.5 py-1 bg-[#155EEF] text-white rounded">Đánh dấu đã trả</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800 font-bold text-sm">Yêu cầu đối soát ({db.payoutRequests.length})</div>
        <table className="w-full text-xs border-collapse min-w-[600px]">
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {db.payoutRequests.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-mono font-semibold">{p.code}</td>
                <td className="p-3">{p.partnerName}</td>
                <td className="p-3 font-mono font-semibold">{formatMoney(p.amount)}</td>
                <td className="p-3"><StatusText status={p.payoutStatus} /></td>
                <td className="p-3 text-right space-x-1.5">
                  {p.payoutStatus === 'pending' && (
                    <>
                      <button onClick={() => updatePayout(p.id, 'paid')} className="px-2.5 py-1 bg-[#16A34A] text-white rounded">Xác nhận chi trả</button>
                      <button onClick={() => updatePayout(p.id, 'rejected')} className="px-2.5 py-1 border border-[#DC2626] text-[#DC2626] rounded">Từ chối (hoàn số dư)</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
