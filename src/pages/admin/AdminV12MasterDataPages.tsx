import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Copy,
  Database,
  Download,
  Edit3,
  Plus,
  RefreshCw,
  Scale,
  ShieldCheck,
  Store,
  Upload,
} from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { buildLedgerReconciliationReport, v12Actions } from '../../stores/useV12Store';
import { formatDate, formatMoney, genId } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';
import type {
  CustomerOwnershipHistoryItem,
  DomainExtensionMaster,
  ListingStatus,
  MarketplaceListing,
  RenewalAttributionPolicy,
} from '../../types/v12';

type MasterTabKey =
  | 'domainExtensions'
  | 'hostingPlans'
  | 'cloudPresets'
  | 'emailPlans'
  | 'websiteTemplates'
  | 'marketingPackages'
  | 'creativeServices'
  | 'aiServices'
  | 'reconciliation'
  | 'ownership';

const MASTER_TABS: Array<{ key: MasterTabKey; label: string }> = [
  { key: 'domainExtensions', label: 'Đuôi tên miền' },
  { key: 'hostingPlans', label: 'Hosting' },
  { key: 'cloudPresets', label: 'Cloud / VPS' },
  { key: 'emailPlans', label: 'Email' },
  { key: 'websiteTemplates', label: 'Mẫu Website' },
  { key: 'marketingPackages', label: 'Marketing' },
  { key: 'creativeServices', label: 'Creative' },
  { key: 'aiServices', label: 'AI & Automation' },
  { key: 'reconciliation', label: 'Đối soát Ledger' },
  { key: 'ownership', label: 'Chuyển giao KH' },
];

const MARKETPLACE_ADMIN_NAV = [
  { to: '/admin/marketplace/listings', label: 'Tất cả Listings' },
  { to: '/admin/marketplace/approvals', label: 'Hàng đợi duyệt' },
  { to: '/admin/marketplace/orders', label: 'Đơn hàng sàn' },
  { to: '/admin/marketplace/fees', label: 'Phí, Quyết toán & Tranh chấp' },
];

const AdminMarketplaceSubnav: React.FC<{ active: string }> = ({ active }) => (
  <div className="flex flex-wrap gap-1 p-1 bg-white border border-[#E4E7EC] rounded-lg w-fit">
    {MARKETPLACE_ADMIN_NAV.map((item) => (
      <Link
        key={item.to}
        to={item.to}
        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
          active === item.to ? 'bg-[#081B33] text-white' : 'text-[#344054] hover:bg-[#F7F9FC]'
        }`}
      >
        {item.label}
      </Link>
    ))}
  </div>
);

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// 1. ADMIN MARKETPLACE LISTINGS (/admin/marketplace/listings)
// ---------------------------------------------------------------------------
export const AdminMarketplaceListingsPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const addToast = useNexoStore((s) => s.addToast);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState<MarketplaceListing | null>(null);
  const [feeInput, setFeeInput] = useState<number>(12);
  const [noteInput, setNoteInput] = useState('');

  const filtered = useMemo(
    () =>
      db.v12.marketplaceListings.filter((l) => {
        if (statusFilter !== 'ALL' && l.listingStatus !== statusFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            l.title.toLowerCase().includes(q) ||
            l.code.toLowerCase().includes(q) ||
            l.sellerName.toLowerCase().includes(q) ||
            l.category.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [db.v12.marketplaceListings, search, statusFilter]
  );

  const openReview = (l: MarketplaceListing) => {
    setSelected(l);
    setFeeInput(l.platformFeePct);
    setNoteInput(l.reviewNote || '');
  };

  const applyDecision = (
    decision: Extract<
      ListingStatus,
      'Under Review' | 'Revision Requested' | 'Approved' | 'Published' | 'Paused' | 'Suspended' | 'Archived'
    >
  ) => {
    if (!selected) return;
    const res = v12Actions.reviewMarketplaceListing(selected.id, decision, noteInput, feeInput);
    if (!res.ok) addToast({ type: 'error', title: res.message });
    else setSelected(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] flex items-center gap-2">
            <Store className="w-6 h-6 text-[#155EEF]" /> Quản lý Marketplace Listings ({db.v12.marketplaceListings.length})
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Kiểm soát toàn bộ dịch vụ của nhà bán trước khi xuất bản ra /marketplace/services.
          </p>
        </div>
        <AdminMarketplaceSubnav active="/admin/marketplace/listings" />
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm mã, tiêu đề, nhà bán..."
          className="px-3 py-2 text-xs border border-[#D0D5DD] rounded-md bg-white flex-1 min-w-[220px]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-[#D0D5DD] rounded-md bg-white"
        >
          {['ALL', 'Draft', 'Submitted', 'Under Review', 'Revision Requested', 'Approved', 'Published', 'Paused', 'Suspended', 'Archived'].map(
            (s) => (
              <option key={s} value={s}>
                {s === 'ALL' ? 'Tất cả trạng thái' : s}
              </option>
            )
          )}
        </select>
      </div>

      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[820px]">
          <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
            <tr>
              <th className="p-3">Mã / Tiêu đề</th>
              <th className="p-3">Nhà bán</th>
              <th className="p-3">Danh mục</th>
              <th className="p-3 text-right">Giá từ</th>
              <th className="p-3 text-right">Phí sàn</th>
              <th className="p-3">Trạng thái</th>
              <th className="p-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {filtered.map((l) => {
              const minPrice = l.packages.length ? Math.min(...l.packages.map((p) => p.price)) : 0;
              return (
                <tr key={l.id} className="hover:bg-[#F7F9FC]/60">
                  <td className="p-3">
                    <p className="font-mono text-[#667085]">{l.code}</p>
                    <p className="font-semibold text-[#081B33]">{l.title}</p>
                  </td>
                  <td className="p-3">
                    <p className="font-medium text-[#101828]">{l.sellerName}</p>
                    <p className="text-[11px] text-[#667085]">{l.sellerType}</p>
                  </td>
                  <td className="p-3">{l.category}</td>
                  <td className="p-3 text-right font-mono tabular-nums">{formatMoney(minPrice)}</td>
                  <td className="p-3 text-right font-mono tabular-nums">{l.platformFeePct}%</td>
                  <td className="p-3">
                    <StatusText status={l.listingStatus} />
                  </td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => openReview(l)}
                      className="px-2.5 py-1 bg-[#155EEF] text-white font-semibold rounded hover:bg-[#2970FF]"
                    >
                      Xét duyệt
                    </button>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-[#667085]">
                  Không tìm thấy listing phù hợp.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-[#081B33]/50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E4E7EC] rounded-lg max-w-xl w-full p-6 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-4 border-b border-[#E4E7EC] pb-3">
              <div>
                <p className="font-mono text-[#155EEF]">{selected.code}</p>
                <h2 className="text-lg font-bold text-[#081B33]">{selected.title}</h2>
                <p className="text-[#667085]">Nhà bán: {selected.sellerName} ({selected.sellerType})</p>
              </div>
              <button onClick={() => setSelected(null)} className="text-[#667085] font-semibold">Đóng</button>
            </div>
            <p className="text-[#344054]">{selected.description}</p>
            <div className="grid grid-cols-3 gap-2">
              {selected.packages.map((pkg) => (
                <div key={pkg.tier} className="border border-[#E4E7EC] rounded p-2.5 bg-[#F7F9FC]">
                  <p className="font-bold text-[#081B33]">{pkg.tier}</p>
                  <p className="font-mono text-[#155EEF] font-semibold mt-0.5">{formatMoney(pkg.price)}</p>
                  <p className="text-[11px] text-[#667085]">{pkg.deliveryDays} ngày · {pkg.revisions} sửa</p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-[#101828]">Phí nền tảng (%)</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={feeInput}
                  onChange={(e) => setFeeInput(Number(e.target.value) || 0)}
                  className="mt-1 w-full px-3 py-2 font-mono border border-[#D0D5DD] rounded-md"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold text-[#101828]">Ghi chú kiểm duyệt</label>
                <input
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Lý do phê duyệt, yêu cầu bổ sung hoặc tạm ngưng..."
                  className="mt-1 w-full px-3 py-2 border border-[#D0D5DD] rounded-md"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E4E7EC]">
              <button onClick={() => applyDecision('Published')} className="px-3.5 py-2 bg-[#16A34A] text-white font-semibold rounded-md">
                Duyệt &amp; Xuất bản
              </button>
              <button onClick={() => applyDecision('Approved')} className="px-3.5 py-2 bg-[#155EEF] text-white font-semibold rounded-md">
                Duyệt (chưa xuất bản)
              </button>
              <button onClick={() => applyDecision('Revision Requested')} className="px-3.5 py-2 bg-amber-600 text-white font-semibold rounded-md">
                Yêu cầu sửa
              </button>
              <button onClick={() => applyDecision('Suspended')} className="px-3.5 py-2 bg-[#D92D20] text-white font-semibold rounded-md">
                Tạm ngưng
              </button>
              <button onClick={() => applyDecision('Archived')} className="px-3.5 py-2 border border-[#D0D5DD] rounded-md">
                Lưu trữ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. ADMIN MARKETPLACE APPROVALS QUEUE (/admin/marketplace/approvals)
// ---------------------------------------------------------------------------
export const AdminMarketplaceApprovalsPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const addToast = useNexoStore((s) => s.addToast);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [fees, setFees] = useState<Record<string, number>>({});

  const queue = db.v12.marketplaceListings.filter((l) =>
    ['Submitted', 'Under Review', 'Revision Requested', 'Approved'].includes(l.listingStatus)
  );

  const act = (
    l: MarketplaceListing,
    decision: Extract<ListingStatus, 'Published' | 'Approved' | 'Revision Requested' | 'Suspended'>
  ) => {
    const res = v12Actions.reviewMarketplaceListing(
      l.id,
      decision,
      notes[l.id] || '',
      fees[l.id] ?? l.platformFeePct
    );
    if (!res.ok) addToast({ type: 'error', title: res.message });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#00B8A9]" /> Hàng đợi phê duyệt dịch vụ ({queue.length})
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Mọi dịch vụ Partner mới tạo đều ở Draft → Submitted và bắt buộc qua Admin phê duyệt tại đây.
          </p>
        </div>
        <AdminMarketplaceSubnav active="/admin/marketplace/approvals" />
      </div>

      {queue.length === 0 ? (
        <div className="bg-white border border-[#E4E7EC] rounded-lg p-10 text-center text-xs text-[#667085]">
          <CheckCircle2 className="w-7 h-7 text-[#16A34A] mx-auto mb-2" />
          Không còn hồ sơ chờ duyệt. Xem toàn bộ danh sách tại <Link to="/admin/marketplace/listings" className="text-[#155EEF] font-semibold">Tất cả Listings</Link>.
        </div>
      ) : (
        <div className="space-y-4">
          {queue.map((l) => (
            <div key={l.id} className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[#667085]">{l.code} · {l.category} · {l.sellerType}</p>
                  <h2 className="text-base font-bold text-[#081B33]">{l.title}</h2>
                  <p className="text-[#475467] mt-1">{l.shortDescription}</p>
                  <p className="text-[11px] text-[#667085] mt-1">Nhà bán: <strong className="text-[#101828]">{l.sellerName}</strong></p>
                </div>
                <StatusText status={l.listingStatus} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 border-t border-[#E4E7EC]">
                <div>
                  <label className="font-semibold">Phí sàn (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={fees[l.id] ?? l.platformFeePct}
                    onChange={(e) => setFees((p) => ({ ...p, [l.id]: Number(e.target.value) || 0 }))}
                    className="mt-1 w-full px-2.5 py-1.5 font-mono border border-[#D0D5DD] rounded"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="font-semibold">Ghi chú kiểm duyệt</label>
                  <input
                    value={notes[l.id] || ''}
                    onChange={(e) => setNotes((p) => ({ ...p, [l.id]: e.target.value }))}
                    placeholder="Ghi chú chất lượng, phạm vi, yêu cầu chỉnh sửa..."
                    className="mt-1 w-full px-2.5 py-1.5 border border-[#D0D5DD] rounded"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button onClick={() => act(l, 'Published')} className="px-3.5 py-1.5 bg-[#16A34A] text-white font-semibold rounded">
                  Duyệt &amp; Xuất bản
                </button>
                <button onClick={() => act(l, 'Approved')} className="px-3.5 py-1.5 bg-[#155EEF] text-white font-semibold rounded">
                  Duyệt (chưa xuất bản)
                </button>
                <button onClick={() => act(l, 'Revision Requested')} className="px-3.5 py-1.5 bg-amber-600 text-white font-semibold rounded">
                  Yêu cầu chỉnh sửa
                </button>
                <button onClick={() => act(l, 'Suspended')} className="px-3.5 py-1.5 bg-[#D92D20] text-white font-semibold rounded">
                  Từ chối / Tạm ngưng
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. ADMIN MARKETPLACE ORDERS (/admin/marketplace/orders)
// ---------------------------------------------------------------------------
export const AdminMarketplaceOrdersPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const addToast = useNexoStore((s) => s.addToast);

  const totals = useMemo(() => {
    const orders = db.v12.marketplaceOrders;
    return {
      gmv: orders.reduce((s, o) => s + o.gmvAmount, 0),
      fee: orders.reduce((s, o) => s + o.platformFeeAmount, 0),
      seller: orders.reduce((s, o) => s + o.sellerPayableAmount, 0),
      affiliate: orders.reduce((s, o) => s + o.affiliateCommissionAmount, 0),
      net: orders.reduce((s, o) => s + o.netPlatformContribution, 0),
    };
  }, [db.v12.marketplaceOrders]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33]">Đơn hàng Marketplace ({db.v12.marketplaceOrders.length})</h1>
          <p className="text-xs text-[#667085] mt-1">
            Tách bạch rõ GMV, Phí nền tảng, Thực nhận nhà bán, Hoa hồng Affiliate và Đóng góp ròng của sàn.
          </p>
        </div>
        <AdminMarketplaceSubnav active="/admin/marketplace/orders" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        {[
          ['Tổng GMV', totals.gmv, 'text-[#081B33]'],
          ['Phí nền tảng', totals.fee, 'text-[#155EEF]'],
          ['Thực nhận nhà bán', totals.seller, 'text-[#16A34A]'],
          ['Hoa hồng Affiliate', totals.affiliate, 'text-amber-700'],
          ['Đóng góp ròng sàn', totals.net, 'text-[#00B8A9]'],
        ].map(([lbl, val, cls]) => (
          <div key={String(lbl)} className="bg-white border border-[#E4E7EC] rounded-lg p-4">
            <p className="text-[#667085]">{lbl}</p>
            <p className={`text-lg font-bold font-mono tabular-nums mt-1 ${cls}`}>{formatMoney(Number(val))}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[920px]">
          <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
            <tr>
              <th className="p-3">Mã / Dịch vụ</th>
              <th className="p-3">Nhà bán / Khách mua</th>
              <th className="p-3 text-right">GMV</th>
              <th className="p-3 text-right">Phí sàn</th>
              <th className="p-3 text-right">Nhà bán</th>
              <th className="p-3 text-right">Affiliate</th>
              <th className="p-3 text-right">Net sàn</th>
              <th className="p-3">Trạng thái</th>
              <th className="p-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {db.v12.marketplaceOrders.map((o) => (
              <tr key={o.id}>
                <td className="p-3">
                  <p className="font-mono text-[#155EEF]">{o.code}</p>
                  <p className="font-semibold text-[#081B33]">{o.listingTitle}</p>
                </td>
                <td className="p-3">
                  <p className="font-medium">{o.sellerName}</p>
                  <p className="text-[11px] text-[#667085]">KH: {o.buyerName}</p>
                </td>
                <td className="p-3 text-right font-mono tabular-nums">{formatMoney(o.gmvAmount)}</td>
                <td className="p-3 text-right font-mono tabular-nums">
                  {formatMoney(o.platformFeeAmount)} ({o.platformFeePct}%)
                </td>
                <td className="p-3 text-right font-mono tabular-nums text-[#16A34A]">{formatMoney(o.sellerPayableAmount)}</td>
                <td className="p-3 text-right font-mono tabular-nums">{formatMoney(o.affiliateCommissionAmount)}</td>
                <td className="p-3 text-right font-mono tabular-nums font-bold text-[#081B33]">{formatMoney(o.netPlatformContribution)}</td>
                <td className="p-3">
                  <StatusText status={o.orderStatus} />
                </td>
                <td className="p-3 text-right space-x-2 whitespace-nowrap">
                  {o.orderStatus === 'Delivered' && (
                    <button
                      onClick={() => {
                        const r = v12Actions.updateMarketplaceOrderStatus(o.id, 'Accepted', 'Admin nghiệm thu (Demo)');
                        if (!r.ok) addToast({ type: 'error', title: r.message });
                      }}
                      className="px-2 py-1 bg-[#16A34A] text-white font-semibold rounded"
                    >
                      Nghiệm thu
                    </button>
                  )}
                  {!o.disputeId && o.orderStatus !== 'Refunded' && o.orderStatus !== 'Completed' && (
                    <button
                      onClick={() =>
                        v12Actions.createDisputeCase({
                          marketplaceOrderId: o.id,
                          buyerOrgId: o.buyerOrgId,
                          sellerId: o.sellerId,
                          sellerName: o.sellerName,
                          reason: 'Tạm giữ kiểm tra chất lượng bàn giao (Demo)',
                          amountInDispute: o.sellerPayableAmount,
                        })
                      }
                      className="px-2 py-1 border border-[#D92D20] text-[#D92D20] font-semibold rounded"
                    >
                      Mở tranh chấp
                    </button>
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

// ---------------------------------------------------------------------------
// 4. ADMIN MARKETPLACE FEES, SETTLEMENTS & DISPUTES (/admin/marketplace/fees)
// ---------------------------------------------------------------------------
export const AdminMarketplaceFeesPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const addToast = useNexoStore((s) => s.addToast);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33]">Phí sàn, Quyết toán nhà bán &amp; Tranh chấp</h1>
          <p className="text-xs text-[#667085] mt-1">
            Quyết toán Demo đồng bộ idempotent vào Ví Partner &amp; Sổ cái (Partner Ledger).
          </p>
        </div>
        <AdminMarketplaceSubnav active="/admin/marketplace/fees" />
      </div>

      {/* Settlements */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC]">
          <h2 className="text-sm font-bold text-[#081B33]">Quyết toán nhà bán ({db.v12.sellerSettlements.length})</h2>
        </div>
        <table className="w-full text-xs text-left min-w-[780px]">
          <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
            <tr>
              <th className="p-3">Mã quyết toán</th>
              <th className="p-3">Nhà bán</th>
              <th className="p-3 text-right">GMV</th>
              <th className="p-3 text-right">Phí sàn</th>
              <th className="p-3 text-right">Thực chi nhà bán</th>
              <th className="p-3">Trạng thái</th>
              <th className="p-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {db.v12.sellerSettlements.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-[#667085]">Chưa có khoản quyết toán nào.</td>
              </tr>
            ) : (
              db.v12.sellerSettlements.map((s) => (
                <tr key={s.id}>
                  <td className="p-3 font-mono text-[#155EEF]">{s.code}</td>
                  <td className="p-3 font-medium">{s.sellerName}</td>
                  <td className="p-3 text-right font-mono tabular-nums">{formatMoney(s.gmvAmount)}</td>
                  <td className="p-3 text-right font-mono tabular-nums">{formatMoney(s.platformFeeAmount)}</td>
                  <td className="p-3 text-right font-mono tabular-nums font-bold text-[#16A34A]">{formatMoney(s.netPayableAmount)}</td>
                  <td className="p-3"><StatusText status={s.settlementStatus} /></td>
                  <td className="p-3 text-right">
                    {s.settlementStatus !== 'paid' && s.settlementStatus !== 'reversed' ? (
                      <button
                        onClick={() => {
                          const r = v12Actions.settleSellerPayout(s.id);
                          if (!r.ok) addToast({ type: 'error', title: r.message });
                        }}
                        className="px-2.5 py-1 bg-[#081B33] text-white font-semibold rounded"
                      >
                        Quyết toán (Demo)
                      </button>
                    ) : (
                      <span className="text-[#667085]">{s.paidAt ? formatDate(s.paidAt) : 'Hoàn tất'}</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Disputes */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC]">
          <h2 className="text-sm font-bold text-[#081B33] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" /> Hồ sơ tranh chấp ({db.v12.disputeCases.length})
          </h2>
        </div>
        <table className="w-full text-xs text-left min-w-[760px]">
          <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
            <tr>
              <th className="p-3">Mã / Nguồn</th>
              <th className="p-3">Lý do</th>
              <th className="p-3 text-right">Tạm giữ</th>
              <th className="p-3">Trạng thái</th>
              <th className="p-3 text-right">Xử lý</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {db.v12.disputeCases.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-[#667085]">Chưa có hồ sơ tranh chấp.</td>
              </tr>
            ) : (
              db.v12.disputeCases.map((d) => (
                <tr key={d.id}>
                  <td className="p-3">
                    <p className="font-mono text-[#155EEF]">{d.code}</p>
                    <p className="text-[11px] text-[#667085]">{d.marketplaceOrderId || d.workOrderId}</p>
                  </td>
                  <td className="p-3">{d.reason}</td>
                  <td className="p-3 text-right font-mono tabular-nums font-semibold">{formatMoney(d.amountInDispute)}</td>
                  <td className="p-3"><StatusText status={d.disputeStatus} /></td>
                  <td className="p-3 text-right space-x-2 whitespace-nowrap">
                    {d.disputeStatus === 'open' ? (
                      <>
                        <button
                          onClick={() => {
                            const r = v12Actions.resolveDisputeCase(d.id, 'resolved_release', 'Đã nghiệm thu và giải ngân');
                            if (!r.ok) addToast({ type: 'error', title: r.message });
                          }}
                          className="px-2 py-1 bg-[#16A34A] text-white font-semibold rounded"
                        >
                          Giải ngân
                        </button>
                        <button
                          onClick={() => {
                            const r = v12Actions.resolveDisputeCase(d.id, 'resolved_refund', 'Hoàn tiền cho khách hàng');
                            if (!r.ok) addToast({ type: 'error', title: r.message });
                          }}
                          className="px-2 py-1 bg-[#D92D20] text-white font-semibold rounded"
                        >
                          Hoàn tiền
                        </button>
                      </>
                    ) : (
                      <span className="text-[#667085]">{d.resolvedBy || 'Đã xử lý'}</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. ADMIN MASTER DATA, LEDGER RECONCILIATION & OWNERSHIP TRANSFER (/admin/master-data)
// ---------------------------------------------------------------------------
export const AdminMasterDataPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const addToast = useNexoStore((s) => s.addToast);
  const [tab, setTab] = useState<MasterTabKey>('domainExtensions');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive' | 'archived'>('all');

  // Domain Extension Editor state
  const [editingExt, setEditingExt] = useState<DomainExtensionMaster | null>(null);

  // Ownership transfer form state
  const [transferOrgId, setTransferOrgId] = useState(db.organizations[0]?.id || '');
  const [transferSubId, setTransferSubId] = useState('');
  const [transferField, setTransferField] = useState<CustomerOwnershipHistoryItem['field']>('account_manager');
  const [transferToPartnerId, setTransferToPartnerId] = useState(db.v11.partnerProfiles[0]?.id || '');
  const [transferPolicy, setTransferPolicy] = useState<RenewalAttributionPolicy>('original_partner');
  const [transferReason, setTransferReason] = useState('');

  const reconciliation = useMemo(() => buildLedgerReconciliationReport(db), [db]);

  const openNewDomainExt = () => {
    const now = new Date().toISOString();
    setEditingExt({
      id: genId('EXT'),
      code: `EXT-${db.v12.domainExtensions.length + 1}`,
      tldCode: 'NEW',
      extension: '.new',
      registry: 'Demo Registry',
      registrar: 'NEXO Partner Registrar',
      country: 'Global',
      category: 'Quốc tế',
      productIdMapping: db.products.find((p) => p.serviceType === 'DOMAIN')?.id || undefined,
      registrationPrice: 350000,
      renewalPrice: 390000,
      transferPrice: 350000,
      restorePrice: 1200000,
      registrationCost: 240000,
      renewalCost: 260000,
      transferCost: 240000,
      taxRate: 10,
      currency: 'VND',
      minYears: 1,
      maxYears: 10,
      premiumSupport: false,
      eligibilityRequirements: 'Không yêu cầu hồ sơ đặc biệt.',
      lookupProviderType: 'rdap_authoritative',
      effectiveDate: now.slice(0, 10),
      status: 'active',
      createdAt: now,
      updatedAt: now,
      isDemo: true,
    });
  };

  const handleSaveDomainExt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExt) return;
    const res = v12Actions.upsertDomainExtension(editingExt);
    if (!res.ok) addToast({ type: 'error', title: res.message });
    else setEditingExt(null);
  };

  const handleExportDomainCsv = () => {
    downloadCsv(
      'nexo-domain-extensions.csv',
      ['id', 'extension', 'category', 'productIdMapping', 'registrationPrice', 'renewalPrice', 'transferPrice', 'restorePrice', 'registrationCost', 'taxRate', 'commissionRuleId', 'status'],
      db.v12.domainExtensions.map((d) => [
        d.id,
        d.extension,
        d.category,
        d.productIdMapping || '',
        d.registrationPrice,
        d.renewalPrice,
        d.transferPrice,
        d.restorePrice,
        d.registrationCost,
        d.taxRate,
        d.commissionRuleId || '',
        d.status,
      ])
    );
    addToast({ type: 'success', title: 'Đã xuất file CSV bảng giá tên miền.' });
  };

  const handleImportDomainCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) {
        addToast({ type: 'error', title: 'File CSV không có dữ liệu hợp lệ.' });
        return;
      }
      let imported = 0;
      for (const line of lines.slice(1)) {
        const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        const extName = cols[1];
        if (!extName) continue;
        const existing = db.v12.domainExtensions.find((x) => x.id === cols[0] || x.extension === extName);
        const now = new Date().toISOString();
        const rec: DomainExtensionMaster = existing
          ? {
              ...existing,
              registrationPrice: Number(cols[4]) || existing.registrationPrice,
              renewalPrice: Number(cols[5]) || existing.renewalPrice,
              transferPrice: Number(cols[6]) || existing.transferPrice,
              restorePrice: Number(cols[7]) || existing.restorePrice,
              registrationCost: Number(cols[8]) || existing.registrationCost,
              updatedAt: now,
            }
          : {
              id: cols[0] || genId('EXT'),
              code: `IMP-${imported + 1}`,
              tldCode: extName.replace('.', '').toUpperCase(),
              extension: extName.startsWith('.') ? extName : `.${extName}`,
              registry: 'Imported Registry',
              registrar: 'NEXO Partner Registrar',
              country: 'Global',
              category: 'Quốc tế',
              productIdMapping: cols[3] || undefined,
              registrationPrice: Number(cols[4]) || 350000,
              renewalPrice: Number(cols[5]) || 390000,
              transferPrice: Number(cols[6]) || 350000,
              restorePrice: Number(cols[7]) || 1200000,
              registrationCost: Number(cols[8]) || 240000,
              renewalCost: Number(cols[8]) || 260000,
              transferCost: Number(cols[8]) || 240000,
              taxRate: Number(cols[9]) || 10,
              currency: 'VND',
              minYears: 1,
              maxYears: 10,
              premiumSupport: false,
              eligibilityRequirements: '',
              lookupProviderType: 'rdap_authoritative',
              effectiveDate: now.slice(0, 10),
              status: 'active',
              createdAt: now,
              updatedAt: now,
              isDemo: true,
            };
        const r = v12Actions.upsertDomainExtension(rec);
        if (r.ok) imported += 1;
      }
      addToast({ type: 'success', title: `Đã nhập ${imported} dòng bảng giá từ CSV.` });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const renderGenericEntityTable = (
    entityKey:
      | 'hostingPlans'
      | 'cloudPresets'
      | 'emailPlans'
      | 'websiteTemplates'
      | 'marketingPackages'
      | 'creativeServices'
      | 'aiServices'
  ) => {
    const rawList = db.v12[entityKey] as unknown as Array<Record<string, unknown>>;
    const list = rawList.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          String(item.name || '').toLowerCase().includes(q) ||
          String(item.code || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    const exportCurrent = () => {
      downloadCsv(
        `nexo-${entityKey}.csv`,
        ['id', 'code', 'name', 'status', 'price'],
        list.map((it) => [
          String(it.id || ''),
          String(it.code || ''),
          String(it.name || ''),
          String(it.status || ''),
          Number(it.monthlyPrice ?? it.basePrice ?? it.serviceFee ?? it.price ?? it.setupPrice ?? 0),
        ])
      );
      addToast({ type: 'success', title: `Đã xuất ${list.length} dòng ${entityKey}.csv` });
    };

    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2 flex-1">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã hoặc tên..."
              className="px-3 py-2 text-xs border border-[#D0D5DD] rounded-md bg-white min-w-[220px]"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="px-3 py-2 text-xs border border-[#D0D5DD] rounded-md bg-white"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Active (Đang mở)</option>
              <option value="inactive">Inactive (Tạm ẩn)</option>
              <option value="archived">Archived (Lưu trữ)</option>
            </select>
          </div>
          <button
            onClick={exportCurrent}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#D0D5DD] bg-white rounded-md hover:bg-[#F7F9FC]"
          >
            <Download className="w-3.5 h-3.5" /> Xuất CSV ({list.length})
          </button>
        </div>

        <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
          <table className="w-full text-xs text-left min-w-[700px]">
            <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
              <tr>
                <th className="p-3">Mã / Tên</th>
                <th className="p-3">Phân loại</th>
                <th className="p-3 text-right">Giá tham khảo</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {list.map((item) => {
                const price = Number(
                  item.monthlyPrice ?? item.basePrice ?? item.serviceFee ?? item.price ?? item.setupPrice ?? 0
                );
                const id = String(item.id);
                const status = String(item.status || 'active');
                return (
                  <tr key={id}>
                    <td className="p-3">
                      <p className="font-mono text-[#667085]">{String(item.code || id)}</p>
                      <p className="font-semibold text-[#081B33]">{String(item.name || '—')}</p>
                    </td>
                    <td className="p-3 text-[#475467]">
                      {String(item.category || item.tier || item.provider || item.industry || 'V1.2 Master')}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">
                      {price > 0 ? formatMoney(price) : 'Báo giá riêng'}
                    </td>
                    <td className="p-3"><StatusText status={status} /></td>
                    <td className="p-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => {
                          const r = v12Actions.duplicateMasterEntity(entityKey, id);
                          if (!r.ok) addToast({ type: 'error', title: r.message });
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 border border-[#D0D5DD] rounded hover:bg-[#F7F9FC]"
                      >
                        <Copy className="w-3 h-3" /> Nhân bản
                      </button>
                      {status !== 'active' ? (
                        <button
                          onClick={() => {
                            const r = v12Actions.setMasterEntityStatus(entityKey, id, 'active');
                            if (!r.ok) addToast({ type: 'error', title: r.message });
                          }}
                          className="px-2 py-1 bg-[#16A34A] text-white font-semibold rounded"
                        >
                          Xuất bản
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            const r = v12Actions.setMasterEntityStatus(entityKey, id, 'archived');
                            if (!r.ok) addToast({ type: 'error', title: r.message });
                          }}
                          className="px-2 py-1 border border-[#D0D5DD] text-[#667085] rounded"
                        >
                          Lưu trữ
                        </button>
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#081B33] flex items-center gap-2">
            <Database className="w-6 h-6 text-[#155EEF]" /> Master Data V1.2.1 &amp; Đối soát tài chính
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Mọi thay đổi bảng giá áp dụng ngay cho giao dịch mới, không ghi đè snapshot đơn hàng cũ.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#E4E7EC] pb-3">
        {MASTER_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => {
              setTab(t.key);
              setSearch('');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              tab === t.key ? 'bg-[#081B33] text-white' : 'bg-white border border-[#E4E7EC] text-[#344054] hover:border-[#155EEF]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: Domain Extensions */}
      {tab === 'domainExtensions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm đuôi (.vn, .com, .asia...)"
                className="px-3 py-2 text-xs border border-[#D0D5DD] rounded-md bg-white min-w-[200px]"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="px-3 py-2 text-xs border border-[#D0D5DD] rounded-md bg-white"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleExportDomainCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#D0D5DD] bg-white rounded-md"
              >
                <Download className="w-3.5 h-3.5" /> Xuất CSV
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#D0D5DD] bg-white rounded-md cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Nhập CSV
                <input type="file" accept=".csv" className="hidden" onChange={handleImportDomainCsv} />
              </label>
              <button
                onClick={openNewDomainExt}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm đuôi mới
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[920px]">
              <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
                <tr>
                  <th className="p-3">Đuôi / Product ID</th>
                  <th className="p-3 text-right">Đăng ký</th>
                  <th className="p-3 text-right">Gia hạn</th>
                  <th className="p-3 text-right">Transfer</th>
                  <th className="p-3 text-right">Khôi phục</th>
                  <th className="p-3 text-right">Giá vốn NCC</th>
                  <th className="p-3">Trạng thái</th>
                  <th className="p-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {db.v12.domainExtensions
                  .filter((d) => {
                    if (statusFilter !== 'all' && d.status !== statusFilter) return false;
                    if (search.trim()) {
                      return d.extension.toLowerCase().includes(search.trim().toLowerCase());
                    }
                    return true;
                  })
                  .map((d) => (
                    <tr key={d.id}>
                      <td className="p-3">
                        <p className="font-mono font-bold text-[#081B33]">{d.extension}</p>
                        <p className="text-[11px] font-mono text-[#667085]">{d.productIdMapping || 'Chưa gán Product ID (Yêu cầu báo giá)'}</p>
                      </td>
                      <td className="p-3 text-right font-mono tabular-nums">{formatMoney(d.registrationPrice)}</td>
                      <td className="p-3 text-right font-mono tabular-nums font-semibold text-[#155EEF]">{formatMoney(d.renewalPrice)}</td>
                      <td className="p-3 text-right font-mono tabular-nums">{formatMoney(d.transferPrice)}</td>
                      <td className="p-3 text-right font-mono tabular-nums">{formatMoney(d.restorePrice)}</td>
                      <td className="p-3 text-right font-mono tabular-nums text-[#667085]">{formatMoney(d.registrationCost)}</td>
                      <td className="p-3"><StatusText status={d.status} /></td>
                      <td className="p-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          onClick={() => setEditingExt(d)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[#155EEF] border border-[#155EEF]/30 rounded font-semibold"
                        >
                          <Edit3 className="w-3 h-3" /> Sửa
                        </button>
                        <button
                          onClick={() => v12Actions.duplicateMasterEntity('domainExtensions', d.id)}
                          className="px-2 py-1 border border-[#D0D5DD] rounded"
                        >
                          Nhân bản
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Other Master Entities */}
      {(tab === 'hostingPlans' ||
        tab === 'cloudPresets' ||
        tab === 'emailPlans' ||
        tab === 'websiteTemplates' ||
        tab === 'marketingPackages' ||
        tab === 'creativeServices' ||
        tab === 'aiServices') &&
        renderGenericEntityTable(tab)}

      {/* TAB: Ledger Reconciliation Report */}
      {tab === 'reconciliation' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E4E7EC] rounded-lg p-5 text-xs">
            <div className="flex items-center gap-3">
              <Scale className="w-5 h-5 text-[#155EEF]" />
              <div>
                <p className="font-bold text-sm text-[#081B33]">
                  Báo cáo đối soát Sổ cái Hoa hồng (Ledger Reconciliation Report)
                </p>
                <p className="text-[#667085]">
                  Tổng bút toán: <strong className="font-mono">{reconciliation.totalEntries}</strong> · Trùng Idempotency Key:{' '}
                  <strong className="font-mono">{reconciliation.duplicateIdempotencyKeys.length}</strong> · Trạng thái:{' '}
                  <strong className={reconciliation.isHealthy ? 'text-[#16A34A]' : 'text-[#D92D20]'}>
                    {reconciliation.isHealthy ? 'Khớp số liệu (Healthy)' : 'Cần rà soát'}
                  </strong>
                </p>
              </div>
            </div>
            <button
              onClick={() =>
                downloadCsv(
                  'nexo-ledger-reconciliation.csv',
                  ['partnerId', 'partnerName', 'pending', 'available', 'reserved', 'paid', 'reversed', 'adjustment', 'ledgerNetSum', 'duplicateKeys', 'legacyDiff', 'status'],
                  reconciliation.rows.map((r) => [
                    r.partnerId,
                    r.partnerName,
                    r.pendingBalance,
                    r.availableBalance,
                    r.reservedBalance,
                    r.paidBalance,
                    r.reversedBalance,
                    r.adjustmentBalance,
                    r.ledgerNetSum,
                    r.duplicateKeysCount,
                    r.legacyPartnerBalanceDiff,
                    r.status,
                  ])
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 font-semibold border border-[#D0D5DD] rounded-md"
            >
              <Download className="w-3.5 h-3.5" /> Xuất CSV đối soát
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-xs">
            {[
              ['Pending', reconciliation.totalPending],
              ['Available', reconciliation.totalAvailable],
              ['Reserved', reconciliation.totalReserved],
              ['Paid', reconciliation.totalPaid],
              ['Reversed', reconciliation.totalReversed],
              ['Adjustment', reconciliation.totalAdjustment],
            ].map(([lbl, val]) => (
              <div key={String(lbl)} className="bg-white border border-[#E4E7EC] rounded-lg p-3.5">
                <p className="text-[#667085]">{lbl}</p>
                <p className="text-sm font-bold font-mono tabular-nums text-[#081B33] mt-1">
                  {formatMoney(Number(val))}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[920px]">
              <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
                <tr>
                  <th className="p-3">Đối tác / Mã</th>
                  <th className="p-3 text-right">Pending</th>
                  <th className="p-3 text-right">Available</th>
                  <th className="p-3 text-right">Reserved</th>
                  <th className="p-3 text-right">Paid</th>
                  <th className="p-3 text-right">Reversed</th>
                  <th className="p-3 text-right">Adj</th>
                  <th className="p-3 text-right">Lệch Legacy</th>
                  <th className="p-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {reconciliation.rows.map((r) => (
                  <tr key={r.partnerId}>
                    <td className="p-3">
                      <p className="font-semibold text-[#081B33]">{r.partnerName}</p>
                      <p className="font-mono text-[11px] text-[#667085]">{r.referralCode} · {r.ledgerEntriesCount} bút toán</p>
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">{formatMoney(r.pendingBalance)}</td>
                    <td className="p-3 text-right font-mono tabular-nums">{formatMoney(r.availableBalance)}</td>
                    <td className="p-3 text-right font-mono tabular-nums">{formatMoney(r.reservedBalance)}</td>
                    <td className="p-3 text-right font-mono tabular-nums">{formatMoney(r.paidBalance)}</td>
                    <td className="p-3 text-right font-mono tabular-nums">{formatMoney(r.reversedBalance)}</td>
                    <td className="p-3 text-right font-mono tabular-nums">{formatMoney(r.adjustmentBalance)}</td>
                    <td className="p-3 text-right font-mono tabular-nums">{formatMoney(r.legacyPartnerBalanceDiff)}</td>
                    <td className="p-3">
                      <span className={r.status === 'ok' ? 'font-semibold text-[#16A34A]' : 'font-semibold text-[#D92D20]'}>
                        {r.status === 'ok' ? 'OK' : 'Cảnh báo'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: Customer Ownership & Transfer */}
      {tab === 'ownership' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#E4E7EC] rounded-lg p-5 space-y-4 text-xs">
            <div>
              <h2 className="text-sm font-bold text-[#081B33] flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-[#155EEF]" /> Chuyển giao nhân sự / đối tác phụ trách (Bảo toàn đối tác bán gốc)
              </h2>
              <p className="text-[#667085] mt-1">
                Thao tác chuyển giao chỉ cập nhật người phụ trách hiện tại; tuyệt đối không ghi đè <code>originalReferralPartnerId</code>.
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = v12Actions.transferCustomerOwnership({
                  organizationId: transferOrgId,
                  subscriptionId: transferSubId.trim() || undefined,
                  field: transferField,
                  toPartnerId: transferToPartnerId,
                  reason: transferReason,
                  effectiveDate: new Date().toISOString().slice(0, 10),
                  renewalPolicy: transferPolicy,
                });
                if (!res.ok) addToast({ type: 'error', title: res.message });
                else setTransferReason('');
              }}
              className="grid grid-cols-1 md:grid-cols-3 gap-3"
            >
              <div>
                <label className="font-semibold">Khách hàng / Tổ chức</label>
                <select value={transferOrgId} onChange={(e) => setTransferOrgId(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#D0D5DD] rounded-md bg-white">
                  {db.organizations.map((org) => (
                    <option key={org.id} value={org.id}>{org.name} ({org.id})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold">Subscription ID (tùy chọn)</label>
                <input value={transferSubId} onChange={(e) => setTransferSubId(e.target.value)} placeholder="Để trống nếu áp dụng cả tổ chức" className="mt-1 w-full px-3 py-2 border border-[#D0D5DD] rounded-md font-mono" />
              </div>
              <div>
                <label className="font-semibold">Vai trò chuyển giao</label>
                <select value={transferField} onChange={(e) => setTransferField(e.target.value as CustomerOwnershipHistoryItem['field'])} className="mt-1 w-full px-3 py-2 border border-[#D0D5DD] rounded-md bg-white">
                  <option value="account_manager">Account Manager</option>
                  <option value="service_partner">Service Partner</option>
                  <option value="renewal_partner">Renewal Partner</option>
                  <option value="csm">Customer Success Manager</option>
                </select>
              </div>
              <div>
                <label className="font-semibold">Đối tác nhận bàn giao</label>
                <select value={transferToPartnerId} onChange={(e) => setTransferToPartnerId(e.target.value)} className="mt-1 w-full px-3 py-2 border border-[#D0D5DD] rounded-md bg-white">
                  {db.v11.partnerProfiles.map((p) => (
                    <option key={p.id} value={p.id}>{p.displayName} ({p.referralCode})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold">Chính sách hoa hồng gia hạn</label>
                <select value={transferPolicy} onChange={(e) => setTransferPolicy(e.target.value as RenewalAttributionPolicy)} className="mt-1 w-full px-3 py-2 border border-[#D0D5DD] rounded-md bg-white">
                  <option value="original_partner">Giữ 100% đối tác bán gốc</option>
                  <option value="shared_commission">Chia sẻ (Original + Current AM)</option>
                  <option value="current_account_manager">Chủ sở hữu hiện tại (AM)</option>
                  <option value="no_renewal_commission">Không chi trả gia hạn</option>
                </select>
              </div>
              <div>
                <label className="font-semibold">Lý do chuyển giao (Bắt buộc) *</label>
                <input required value={transferReason} onChange={(e) => setTransferReason(e.target.value)} placeholder="VD: Bàn giao kỹ thuật khu vực..." className="mt-1 w-full px-3 py-2 border border-[#D0D5DD] rounded-md" />
              </div>
              <div className="md:col-span-3">
                <button type="submit" className="px-4 py-2 bg-[#155EEF] text-white font-semibold rounded-md">
                  Xác nhận chuyển giao phụ trách
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
            <table className="w-full text-xs text-left min-w-[820px]">
              <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC]">
                <tr>
                  <th className="p-3">Mã / Tổ chức</th>
                  <th className="p-3">Đối tác gốc (bất biến)</th>
                  <th className="p-3">AM hiện tại</th>
                  <th className="p-3">Chính sách gia hạn</th>
                  <th className="p-3">Lịch sử gần nhất</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {db.v12.customerOwnerships.map((o) => (
                  <tr key={o.id}>
                    <td className="p-3">
                      <p className="font-mono text-[#155EEF]">{o.code}</p>
                      <p className="text-[#081B33] font-semibold">{o.organizationId} {o.subscriptionId ? `· ${o.subscriptionId}` : ''}</p>
                    </td>
                    <td className="p-3 font-mono">{o.originalReferralPartnerId || '—'}</td>
                    <td className="p-3 font-mono">{o.currentAccountManagerId || '—'}</td>
                    <td className="p-3">{o.renewalPolicy}</td>
                    <td className="p-3 text-[#475467]">
                      {o.history[0]
                        ? `${formatDate(o.history[0].at)} · ${o.history[0].field} → ${o.history[0].toPartnerId} (${o.history[0].reason})`
                        : 'Chưa chuyển giao'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Edit Domain Extension */}
      {editingExt && (
        <div className="fixed inset-0 z-50 bg-[#081B33]/50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveDomainExt} className="bg-white border border-[#E4E7EC] rounded-lg max-w-lg w-full p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#E4E7EC] pb-3">
              <h2 className="text-base font-bold text-[#081B33] flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#155EEF]" /> Cấu hình giá đuôi {editingExt.extension}
              </h2>
              <button type="button" onClick={() => setEditingExt(null)} className="text-[#667085] font-semibold">Đóng</button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold">Đuôi tên miền</label>
                <input required value={editingExt.extension} onChange={(e) => setEditingExt({ ...editingExt, extension: e.target.value })} className="mt-1 w-full px-3 py-2 font-mono border border-[#D0D5DD] rounded-md" />
              </div>
              <div>
                <label className="font-semibold">Product ID mapping</label>
                <input value={editingExt.productIdMapping || ''} onChange={(e) => setEditingExt({ ...editingExt, productIdMapping: e.target.value || undefined })} placeholder="Trống = Yêu cầu báo giá" className="mt-1 w-full px-3 py-2 font-mono border border-[#D0D5DD] rounded-md" />
              </div>
              <div>
                <label className="font-semibold">Giá đăng ký (năm đầu)</label>
                <input type="number" value={editingExt.registrationPrice} onChange={(e) => setEditingExt({ ...editingExt, registrationPrice: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#D0D5DD] rounded-md" />
              </div>
              <div>
                <label className="font-semibold">Giá gia hạn / năm</label>
                <input type="number" value={editingExt.renewalPrice} onChange={(e) => setEditingExt({ ...editingExt, renewalPrice: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#D0D5DD] rounded-md" />
              </div>
              <div>
                <label className="font-semibold">Giá chuyển về (Transfer)</label>
                <input type="number" value={editingExt.transferPrice} onChange={(e) => setEditingExt({ ...editingExt, transferPrice: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#D0D5DD] rounded-md" />
              </div>
              <div>
                <label className="font-semibold">Giá khôi phục (Restore)</label>
                <input type="number" value={editingExt.restorePrice} onChange={(e) => setEditingExt({ ...editingExt, restorePrice: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#D0D5DD] rounded-md" />
              </div>
              <div>
                <label className="font-semibold">Giá vốn đăng ký NCC</label>
                <input type="number" value={editingExt.registrationCost} onChange={(e) => setEditingExt({ ...editingExt, registrationCost: Number(e.target.value) || 0 })} className="mt-1 w-full px-3 py-2 font-mono border border-[#D0D5DD] rounded-md" />
              </div>
              <div>
                <label className="font-semibold">Trạng thái</label>
                <select value={editingExt.status} onChange={(e) => setEditingExt({ ...editingExt, status: e.target.value as DomainExtensionMaster['status'] })} className="mt-1 w-full px-3 py-2 border border-[#D0D5DD] rounded-md bg-white">
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#E4E7EC]">
              <button type="button" onClick={() => setEditingExt(null)} className="px-4 py-2 border border-[#D0D5DD] rounded-md">Hủy</button>
              <button type="submit" className="px-4 py-2 bg-[#155EEF] text-white font-semibold rounded-md">Lưu bảng giá</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
