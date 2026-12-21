import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Globe,
  Server,
  Clock,
  ShieldCheck,
  ExternalLink,
  Zap,
} from 'lucide-react';
import { DOMAIN_EXTENSIONS } from '../../utils/validators';
import { formatMoney } from '../../utils/format';
import { useNexoStore } from '../../stores/useNexoStore';
import { v11Actions } from '../../stores/useV11Store';
import { v12Actions } from '../../stores/useV12Store';
import {
  checkDomainLive,
  normalizeDomainInput,
  type DomainLookupResult,
} from '../../services/domainLookupService';
import {
  buildDomainCartItem,
  classifyHonestDomainStatus,
  getDomainExtensionMaster,
} from '../../services/domainPricingService';

type FilterTab = 'all' | 'available' | 'registered' | 'unknown';

interface DomainRow {
  domain: string;
  ext: string;
  price: number;
  loading: boolean;
  result?: DomainLookupResult;
}

function formatDateVi(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function statusMeta(row: DomainRow) {
  if (row.loading || !row.result) {
    return {
      label: 'Đang tra cứu...',
      colorClass: 'text-[#667085]',
      borderClass: 'border-[#E4E7EC]',
      icon: Loader2,
      spin: true,
    };
  }
  const honest = classifyHonestDomainStatus(row.result);
  switch (honest.status) {
    case 'no_rdap_record':
      return {
        label: honest.label,
        colorClass: 'text-[#027A48]',
        borderClass: 'border-[#A6F4C5]',
        icon: CheckCircle2,
        spin: false,
      };
    case 'dns_detected':
      return {
        label: honest.label,
        colorClass: 'text-[#0F766E]',
        borderClass: 'border-[#99F6E4]',
        icon: ShieldCheck,
        spin: false,
      };
    case 'registered':
      return {
        label: honest.label,
        colorClass: 'text-[#B42318]',
        borderClass: 'border-[#FECDCA]',
        icon: XCircle,
        spin: false,
      };
    default:
      return {
        label: honest.label,
        colorClass: 'text-[#B54708]',
        borderClass: 'border-[#FEDF89]',
        icon: AlertCircle,
        spin: false,
      };
  }
}

export const DomainSearchPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const initialQuery = params.get('q') || 'nexoone';
  const initialExt = params.get('ext') || '';

  const [input, setInput] = useState(
    initialExt && !initialQuery.includes('.') ? `${initialQuery}${initialExt}` : initialQuery
  );
  const [activeQuery, setActiveQuery] = useState(
    initialExt && !initialQuery.includes('.') ? `${initialQuery}${initialExt}` : initialQuery
  );
  const [rows, setRows] = useState<DomainRow[]>([]);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [inputError, setInputError] = useState<string | null>(null);
  const runIdRef = useRef(0);

  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const currencies = useNexoStore((s) => s.db.currencies);
  const addToCart = useNexoStore((s) => s.addToCart);
  const navigate = useNavigate();

  const resolveExtPrice = useCallback(
    (ext: string) => getDomainExtensionMaster(db.v12.domainExtensions, ext)?.registrationPrice ?? 0,
    [db.v12.domainExtensions]
  );

  const runLiveSearch = useCallback(async (rawQuery: string, options?: { fresh?: boolean }) => {
    const parsed = normalizeDomainInput(rawQuery);
    if (!parsed.baseLabel && !parsed.exactCustomDomain) {
      setInputError('Vui lòng nhập tên thương hiệu hoặc tên miền hợp lệ (ví dụ: tencongty.vn).');
      return;
    }
    setInputError(null);
    v12Actions.addDomainSearchHistory(rawQuery);

    const runId = ++runIdRef.current;
    const base = parsed.baseLabel || 'doanhnghiep';

    const preferredExt = parsed.detectedExt || '';
    const orderedExts = preferredExt
      ? [preferredExt, ...DOMAIN_EXTENSIONS.filter((e) => e !== preferredExt)]
      : [...DOMAIN_EXTENSIONS];

    const targets: DomainRow[] = [];
    if (parsed.exactCustomDomain) {
      const customExt = parsed.exactCustomDomain.slice(parsed.exactCustomDomain.indexOf('.'));
      targets.push({
        domain: parsed.exactCustomDomain,
        ext: customExt,
        price: resolveExtPrice(customExt),
        loading: true,
      });
    }

    for (const ext of orderedExts) {
      const domain = `${base}${ext}`;
      if (targets.some((t) => t.domain === domain)) continue;
      targets.push({
        domain,
        ext,
        price: resolveExtPrice(ext),
        loading: true,
      });
    }

    setRows(targets);
    setFilter('all');
    if (targets[0]) {
      setExpanded({ [targets[0].domain]: true });
    }

    // Stream results progressively as each RDAP/DNS query settles.
    await Promise.all(
      targets.map(async (item) => {
        const res = await checkDomainLive(item.domain, { fresh: options?.fresh });
        if (runIdRef.current !== runId) return;
        setRows((prev) =>
          prev.map((row) =>
            row.domain === item.domain ? { ...row, loading: false, result: res } : row
          )
        );
      })
    );
  }, []);

  useEffect(() => {
    runLiveSearch(activeQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = input.trim();
    if (!cleaned) {
      setInputError('Vui lòng nhập tên miền hoặc tên thương hiệu cần tra cứu.');
      return;
    }
    setActiveQuery(cleaned);
    const parsed = normalizeDomainInput(cleaned);
    const nextParams: Record<string, string> = {};
    if (parsed.exactCustomDomain) {
      nextParams.q = parsed.exactCustomDomain;
    } else if (parsed.baseLabel) {
      nextParams.q = parsed.baseLabel;
      if (parsed.detectedExt) nextParams.ext = parsed.detectedExt;
    }
    setParams(nextParams, { replace: true });
    runLiveSearch(cleaned);
  };

  const handleRecheckOne = async (domain: string) => {
    setRows((prev) =>
      prev.map((r) => (r.domain === domain ? { ...r, loading: true } : r))
    );
    const res = await checkDomainLive(domain, { fresh: true });
    setRows((prev) =>
      prev.map((r) => (r.domain === domain ? { ...r, loading: false, result: res } : r))
    );
  };

  const handleAdd = (domain: string, ext: string, _price: number, lookupStatus: string) => {
    const built = buildDomainCartItem(db, {
      domain,
      extension: ext,
      years: 1,
      actionType: 'register',
      lookupStatus,
    });
    addToCart(built.item);
    navigate('/cart');
  };

  const counts = useMemo(() => {
    const loading = rows.filter((r) => r.loading).length;
    const available = rows.filter(
      (r) => !r.loading && (r.result?.status === 'available' || r.result?.status === 'likely_available')
    ).length;
    const registered = rows.filter((r) => !r.loading && r.result?.status === 'registered').length;
    const unknown = rows.filter((r) => !r.loading && r.result?.status === 'unknown').length;
    return { total: rows.length, loading, available, registered, unknown };
  }, [rows]);

  const primaryRow = rows[0];

  const alternativeSuggestions = useMemo(() => {
    if (!primaryRow || primaryRow.loading || primaryRow.result?.status !== 'registered') return [];
    const parsed = normalizeDomainInput(activeQuery);
    const base = parsed.baseLabel;
    if (!base) return [];
    const candidates = [`${base}vn.com`, `${base}-group.vn`, `get${base}.com`, `${base}app.vn`];
    return candidates.filter((c) => !rows.some((r) => r.domain === c));
  }, [primaryRow, activeQuery, rows]);

  const filteredRows = useMemo(() => {
    if (filter === 'all') return rows;
    if (filter === 'available') {
      return rows.filter(
        (r) => !r.loading && (r.result?.status === 'available' || r.result?.status === 'likely_available')
      );
    }
    if (filter === 'registered') {
      return rows.filter((r) => !r.loading && r.result?.status === 'registered');
    }
    return rows.filter((r) => !r.loading && r.result?.status === 'unknown');
  }, [rows, filter]);

  const toggleExpand = (domain: string) => {
    setExpanded((prev) => ({ ...prev, [domain]: !prev[domain] }));
  };

  const isCheckingAny = counts.loading > 0;

  return (
    <div className="max-w-[1080px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#155EEF]">
            Tra cứu trực tiếp RDAP &amp; DNS
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#081B33] mt-1">
            Tra cứu Tên miền
          </h1>
          <p className="text-sm text-[#667085] mt-1.5">
            Kiểm tra trạng thái thực tế theo thời gian thực trên 11 đuôi phổ biến hoặc bất kỳ tên miền đầy đủ nào.
          </p>
        </div>
        <button
          type="button"
          disabled={isCheckingAny || rows.length === 0}
          onClick={() => runLiveSearch(activeQuery, { fresh: true })}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#081B33] bg-white border border-[#D0D5DD] hover:bg-[#F9FAFB] disabled:opacity-50 rounded-md whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isCheckingAny ? 'animate-spin' : ''}`} />
          Kiểm tra lại tất cả
        </button>
      </div>

      <form onSubmit={handleSearch} className="space-y-2">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (inputError) setInputError(null);
              }}
              placeholder="Nhập tên thương hiệu hoặc tên miền (vd: vnexpress.vn, myshop.com, brand.co)..."
              className="w-full pl-10 pr-4 py-3 text-sm bg-white border border-[#D0D5DD] rounded-md outline-none focus:border-[#155EEF] text-[#101828]"
            />
          </div>
          <button
            type="submit"
            disabled={isCheckingAny}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] disabled:opacity-60 rounded-md whitespace-nowrap"
          >
            {isCheckingAny ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Tra cứu ngay
          </button>
        </div>
        {inputError && <p className="text-xs text-[#B42318]">{inputError}</p>}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#667085]">
          <span>Thử nhanh:</span>
          {['google.com', 'vnexpress.vn', 'nexoone.io', 'mybrand2026.com'].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setInput(sample);
                setActiveQuery(sample);
                setParams({ q: sample }, { replace: true });
                runLiveSearch(sample);
              }}
              className="font-mono text-[#155EEF] hover:underline"
            >
              {sample}
            </button>
          ))}
        </div>
      </form>

      <div className="flex items-start gap-2.5 p-3.5 bg-[#F8FAFC] border border-[#E4E7EC] rounded-lg text-xs text-[#475467]">
        <Globe className="w-4 h-4 text-[#155EEF] shrink-0 mt-0.5" />
        <p>
          Kết quả được truy vấn trực tiếp từ hệ thống <strong>RDAP chính thức</strong> và <strong>Google / Cloudflare DNS-over-HTTPS</strong>. Với đuôi <strong>.vn / .com.vn</strong> hoặc tên miền chưa có bản ghi DNS, vui lòng xác nhận lần cuối với nhà đăng ký trước khi thanh toán.
        </p>
      </div>

      {/* Live summary strip */}
      {rows.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E4E7EC] pb-3">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'all', label: `Tất cả (${counts.total})` },
                { id: 'available', label: `Có thể ĐK (${counts.available})` },
                { id: 'registered', label: `Đã đăng ký (${counts.registered})` },
                { id: 'unknown', label: `Chưa rõ (${counts.unknown})` },
              ] as Array<{ id: FilterTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  filter === tab.id
                    ? 'bg-[#081B33] text-white'
                    : 'text-[#475467] hover:bg-[#F2F4F7]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-xs text-[#667085]">
            {isCheckingAny ? (
              <span className="inline-flex items-center gap-1.5 text-[#155EEF]">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Đang kiểm tra còn {counts.loading}/{counts.total} tên miền...
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[#027A48]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Đã hoàn tất tra cứu trực tiếp ({counts.total} tên miền)
              </span>
            )}
          </div>
        </div>
      )}

      {/* Results list */}
      <div className="bg-white border border-[#E4E7EC] rounded-lg divide-y divide-[#E4E7EC]">
        {filteredRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#667085]">
            Không có tên miền nào thuộc nhóm lọc này.
          </div>
        ) : (
          filteredRows.map((r, idx) => {
            const meta = statusMeta(r);
            const StatusIcon = meta.icon;
            const isOpen = Boolean(expanded[r.domain]);
            const canOrder =
              !r.loading &&
              (r.result?.status === 'available' || r.result?.status === 'likely_available');
            const isPrimary = idx === 0 && filter === 'all';

            return (
              <div
                key={r.domain}
                className={`p-4 sm:p-5 ${isPrimary ? 'bg-[#F8FAFF]' : 'bg-white'}`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className={`${isPrimary ? 'text-lg' : 'text-base'} font-bold font-mono text-[#081B33] break-all`}>
                        {r.domain}
                      </p>
                      <span className={`inline-flex items-center gap-1 text-xs font-semibold ${meta.colorClass}`}>
                        <StatusIcon className={`w-3.5 h-3.5 ${meta.spin ? 'animate-spin' : ''}`} />
                        {meta.label}
                      </span>
                      {r.result?.cached && (
                        <span className="text-[11px] text-[#667085]">(cache)</span>
                      )}
                    </div>
                    <p className="text-xs text-[#475467]">
                      {r.loading ? 'Đang gửi truy vấn RDAP / DNS-over-HTTPS...' : r.result?.message}
                    </p>
                    {!r.loading && r.result && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[11px] text-[#667085]">
                        <span>Nguồn: {r.result.source}</span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Clock className="w-3 h-3" />
                          {r.result.latencyMs}ms
                        </span>
                        {r.result.expiresAt && (
                          <span>Hết hạn: {formatDateVi(r.result.expiresAt)}</span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="text-left md:text-right mr-1">
                      <p className="text-sm font-bold font-mono tabular-nums text-[#101828]">
                        {r.price > 0 ? formatMoney(r.price, currency, currencies) : 'Báo giá'}
                      </p>
                      <p className="text-[11px] text-[#667085]">
                        {(() => {
                          const extM = getDomainExtensionMaster(db.v12.domainExtensions, r.ext);
                          return extM
                            ? `Gia hạn: ${formatMoney(extM.renewalPrice, currency, currencies)}/năm`
                            : 'Chưa có bảng giá niêm yết';
                        })()}
                      </p>
                    </div>

                    {r.loading ? (
                      <button
                        type="button"
                        disabled
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#667085] bg-[#F2F4F7] rounded-md whitespace-nowrap"
                      >
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Đang kiểm tra
                      </button>
                    ) : canOrder ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const built = buildDomainCartItem(db, {
                              domain: r.domain,
                              extension: r.ext,
                              years: 1,
                              actionType: 'register',
                              lookupStatus: r.result?.status || 'unknown',
                            });
                            const reg = v11Actions.createQuickRegistration({
                              productId: built.item.productId,
                              productCode: built.item.productCode,
                              productName: built.item.productName,
                              serviceType: 'DOMAIN',
                              planId: built.item.planId,
                              planName: built.item.planName,
                              billingCycle: 'annually',
                              quantity: 1,
                              selectedConfig: built.item.selectedConfig,
                              unitPrice: built.item.unitPrice,
                              setupFee: 0,
                              renewalPrice: built.item.renewalPrice,
                              requiresQuote: built.isQuotedOnly,
                            });
                            navigate(`/quick-register/${reg.id}`);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          {r.price > 0 ? 'Đăng ký 1 chạm' : 'Yêu cầu báo giá'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleAdd(r.domain, r.ext, r.price, r.result?.status || 'unknown')
                          }
                          title="Thêm vào giỏ hàng"
                          className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-[#081B33] bg-white border border-[#D0D5DD] hover:bg-[#F9FAFB] rounded-md whitespace-nowrap"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : r.result?.status === 'registered' ? (
                      <Link
                        to={`/contact?topic=domain&domain=${encodeURIComponent(r.domain)}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#081B33] bg-white border border-[#D0D5DD] hover:bg-[#F9FAFB] rounded-md whitespace-nowrap"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Hỏi mua lại / Chuyển về
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRecheckOne(r.domain)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#081B33] bg-white border border-[#D0D5DD] hover:bg-[#F9FAFB] rounded-md whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Thử lại
                      </button>
                    )}

                    {!r.loading && r.result && (
                      <button
                        type="button"
                        onClick={() => toggleExpand(r.domain)}
                        aria-expanded={isOpen}
                        className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-[#475467] hover:text-[#081B33] border border-[#E4E7EC] rounded-md bg-white"
                      >
                        Chi tiết
                        {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>
                </div>

                {/* Live RDAP & DNS detail inspector */}
                {isOpen && r.result && (
                  <div className="mt-4 pt-4 border-t border-[#E4E7EC] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-2">
                      <p className="font-semibold text-[#081B33] flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5 text-[#155EEF]" />
                        Thông tin đăng ký (RDAP / Trạng thái)
                      </p>
                      <dl className="grid grid-cols-[120px_1fr] gap-y-1.5 text-[#475467]">
                        <dt className="text-[#667085]">Độ tin cậy</dt>
                        <dd className="font-medium text-[#101828]">
                          {r.result.confidence === 'authoritative'
                            ? 'Chính thức từ Registry RDAP'
                            : r.result.confidence === 'dns'
                            ? 'Suy luận từ DNS trực tiếp'
                            : 'Chưa xác định'}
                        </dd>
                        <dt className="text-[#667085]">Nhà đăng ký</dt>
                        <dd className="text-[#101828] break-words">{r.result.registrar || '—'}</dd>
                        <dt className="text-[#667085]">Ngày đăng ký</dt>
                        <dd className="font-mono tabular-nums text-[#101828]">{formatDateVi(r.result.createdAt)}</dd>
                        <dt className="text-[#667085]">Ngày hết hạn</dt>
                        <dd className="font-mono tabular-nums text-[#101828]">{formatDateVi(r.result.expiresAt)}</dd>
                        <dt className="text-[#667085]">Cập nhật gần nhất</dt>
                        <dd className="font-mono tabular-nums text-[#101828]">{formatDateVi(r.result.updatedAt)}</dd>
                        {r.result.rdapStatuses && r.result.rdapStatuses.length > 0 && (
                          <>
                            <dt className="text-[#667085]">Mã EPP</dt>
                            <dd className="font-mono text-[11px] text-[#475467] break-words">
                              {r.result.rdapStatuses.join(', ')}
                            </dd>
                          </>
                        )}
                      </dl>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-[#081B33] flex items-center gap-1.5">
                          <Server className="w-3.5 h-3.5 text-[#00B8A9]" />
                          Bản ghi DNS trực tiếp
                        </p>
                        <button
                          type="button"
                          onClick={() => handleRecheckOne(r.domain)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#155EEF] hover:underline"
                        >
                          <RefreshCw className="w-3 h-3" />
                          Làm mới
                        </button>
                      </div>
                      <dl className="grid grid-cols-[120px_1fr] gap-y-1.5 text-[#475467]">
                        <dt className="text-[#667085]">Nameservers (NS)</dt>
                        <dd className="font-mono text-[11px] text-[#101828] space-y-0.5 break-all">
                          {r.result.nameservers.length > 0
                            ? r.result.nameservers.map((ns) => <div key={ns}>{ns}</div>)
                            : 'Không có bản ghi NS'}
                        </dd>
                        <dt className="text-[#667085]">Địa chỉ IP (A)</dt>
                        <dd className="font-mono text-[11px] text-[#101828] space-y-0.5 break-all">
                          {r.result.aRecords.length > 0
                            ? r.result.aRecords.map((ip) => <div key={ip}>{ip}</div>)
                            : 'Không có bản ghi A'}
                        </dd>
                        <dt className="text-[#667085]">Thời điểm kiểm tra</dt>
                        <dd className="font-mono tabular-nums text-[#667085]">
                          {new Date(r.result.checkedAt).toLocaleString('vi-VN')}
                        </dd>
                      </dl>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Alternative suggestions when primary domain is taken */}
      {alternativeSuggestions.length > 0 && (
        <div className="p-4 bg-white border border-[#E4E7EC] rounded-lg space-y-2.5">
          <p className="text-xs font-semibold text-[#081B33]">
            Tên miền <span className="font-mono">{primaryRow?.domain}</span> đã được đăng ký. Gợi ý biến thể kiểm tra ngay:
          </p>
          <div className="flex flex-wrap gap-2">
            {alternativeSuggestions.map((alt) => (
              <button
                key={alt}
                type="button"
                onClick={() => {
                  setInput(alt);
                  setActiveQuery(alt);
                  setParams({ q: alt }, { replace: true });
                  runLiveSearch(alt);
                }}
                className="px-3 py-1.5 text-xs font-mono font-medium text-[#155EEF] bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] rounded-md"
              >
                {alt}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
