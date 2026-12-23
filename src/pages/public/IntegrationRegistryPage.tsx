import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink, Info, Plug, ShieldCheck } from 'lucide-react';
import {
  INDUSTRY_SOLUTIONS_25,
  INTEGRATION_REGISTRY,
  INTEGRATION_STATUS_OPTIONS,
  type EcosystemIntegrationEntry,
  type IntegrationStatus,
} from '../../data/ecosystemV2';
import { LazyImage } from '../../components/common/MotionPrimitives';
import { SmartInterlinkSection } from '../../components/common/SmartInterlinkSection';

function statusBadgeClass(status: IntegrationStatus): string {
  switch (status) {
    case 'External Link':
      return 'text-[#155EEF] bg-[#EFF5FF] border-blue-200';
    case 'Manual Fulfillment':
      return 'text-[#92400E] bg-amber-50 border-amber-200';
    case 'API Connected':
    case 'SSO Connected':
      return 'text-[#166534] bg-green-50 border-green-200';
    case 'Disabled':
    case 'Maintenance':
      return 'text-[#B91C1C] bg-red-50 border-red-200';
    default:
      return 'text-[#475467] bg-[#F2F4F7] border-[#E4E7EC]';
  }
}

function getSafeHttpsUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export const IntegrationRegistryPage: React.FC = () => {
  const [filterStatus, setFilterStatus] = useState<'ALL' | IntegrationStatus>('ALL');
  const rows =
    filterStatus === 'ALL'
      ? INTEGRATION_REGISTRY
      : INTEGRATION_REGISTRY.filter((i) => i.status === filterStatus);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <Plug className="w-4 h-4" /> Integration Registry V2.0
          </p>
          <h1 className="text-3xl font-bold text-[#081B33] mt-1">
            Danh bạ Kết nối Hệ sinh thái &amp; API
          </h1>
          <p className="text-sm text-[#667085] mt-1.5 max-w-2xl">
            Hiển thị trung thực trạng thái tích hợp (API, SSO, External Link, Manual Fulfillment, Coming Soon) của từng nền tảng liên kết với NEXO ONE. Không có SSO hoặc API nào được đánh dấu &ldquo;đã kết nối&rdquo; khi chưa được kiểm chứng thật.
          </p>
        </div>
        <Link
          to="/ecosystem"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#081B33] bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-md self-start"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Về trang Hệ sinh thái
        </Link>
      </div>

      <div className="p-3.5 bg-[#EFF5FF] border border-blue-200 rounded-lg text-xs text-[#1E3A8A] flex items-start gap-2.5">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          Các ứng dụng hệ sinh thái vận hành độc lập. NEXO ONE không lưu mật khẩu chéo và không tự động cấp phát tài khoản cho đến khi Integration Layer được cấu hình khóa API chính thức.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(['ALL', ...INTEGRATION_STATUS_OPTIONS] as const).map((st) => (
          <button
            key={st}
            onClick={() => setFilterStatus(st)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border ${
              filterStatus === st
                ? 'bg-[#081B33] text-white border-[#081B33]'
                : 'bg-white text-[#344054] border-[#E4E7EC] hover:border-[#155EEF]'
            }`}
          >
            {st === 'ALL' ? `Tất cả (${INTEGRATION_REGISTRY.length})` : st}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-x-auto">
        <table className="w-full text-xs text-left min-w-[900px]">
          <thead className="bg-[#F7F9FC] border-b border-[#E4E7EC] text-[#667085]">
            <tr>
              <th className="p-3.5">Sản phẩm / Mã</th>
              <th className="p-3.5">Danh mục</th>
              <th className="p-3.5">Trạng thái tích hợp</th>
              <th className="p-3.5">API</th>
              <th className="p-3.5">SSO</th>
              <th className="p-3.5">Mô hình giá</th>
              <th className="p-3.5 text-right">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-[#667085]">
                  Không có sản phẩm nào đang ở trạng thái <strong>{filterStatus}</strong>.
                </td>
              </tr>
            ) : (
              rows.map((item) => (
                <tr key={item.id} className="hover:bg-[#F7F9FC]/60">
                  <td className="p-3.5">
                    <Link to={`/ecosystem/${item.slug}`} className="font-bold text-[#081B33] hover:text-[#155EEF]">
                      {item.name}
                    </Link>
                    <p className="font-mono text-[11px] text-[#667085]">{item.code}</p>
                  </td>
                  <td className="p-3.5 text-[#344054]">{item.category}</td>
                  <td className="p-3.5">
                    <span className={`inline-block px-2 py-0.5 border rounded text-[11px] font-semibold ${statusBadgeClass(item.status)}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="p-3.5 font-mono text-[#667085]">
                    {item.apiEndpointConfigured ? 'Configured' : 'Not configured'}
                  </td>
                  <td className="p-3.5 font-mono text-[#667085]">
                    {item.ssoConnected ? 'Connected' : 'Not connected'}
                  </td>
                  <td className="p-3.5 text-[#344054]">{item.billingModel}</td>
                  <td className="p-3.5 text-right whitespace-nowrap">
                    <Link to={`/ecosystem/${item.slug}`} className="text-[#155EEF] font-semibold hover:underline">
                      Chi tiết →
                    </Link>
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

export const EcosystemDetailPage: React.FC = () => {
  const { slug } = useParams();
  const entry: EcosystemIntegrationEntry | undefined = INTEGRATION_REGISTRY.find((i) => i.slug === slug);

  if (!entry) {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#081B33]">404 — Không tìm thấy sản phẩm hệ sinh thái</h1>
        <p className="text-sm text-[#667085]">
          Đường dẫn <span className="font-mono">/ecosystem/{slug}</span> không tồn tại trong Integration Registry.
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <Link to="/ecosystem" className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] rounded-md">
            Xem Hệ sinh thái
          </Link>
          <Link to="/integrations" className="px-4 py-2 text-xs font-semibold text-[#081B33] bg-white border border-[#E4E7EC] rounded-md">
            Mở Integration Registry
          </Link>
        </div>
      </div>
    );
  }

  const safeUrl = getSafeHttpsUrl(entry.publicWebsiteUrl);
  const relatedIndustries = INDUSTRY_SOLUTIONS_25.filter((ind) =>
    ind.linkedEcosystemSlugs.includes(entry.slug)
  );

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-xs text-[#667085]">
        <Link to="/ecosystem" className="text-[#155EEF] hover:underline">Hệ sinh thái</Link>
        <span>/</span>
        <Link to="/integrations" className="text-[#155EEF] hover:underline">Integration Registry</Link>
        <span>/</span>
        <span className="font-mono text-[#081B33]">{entry.code}</span>
      </div>

      <div className="bg-white border border-[#E4E7EC] rounded-lg overflow-hidden">
        {entry.thumbnailUrl && (
          <div className="aspect-[16/9] max-h-[380px] w-full bg-[#081B33] border-b border-[#E4E7EC] overflow-hidden">
            <LazyImage
              src={entry.thumbnailUrl}
              alt={`${entry.name} — ${entry.category}`}
              referrerPolicy="no-referrer"
              wrapperClassName="w-full h-full"
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className={`inline-block px-2.5 py-0.5 border rounded text-xs font-semibold ${statusBadgeClass(entry.status)}`}>
              {entry.status}
            </span>
            <h1 className="text-3xl font-bold text-[#081B33] mt-2">{entry.name}</h1>
            <p className="text-sm text-[#155EEF] font-medium mt-1">{entry.category} · {entry.market}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#081B33] bg-[#F7F9FC] border border-[#E4E7EC] hover:border-[#155EEF] rounded-md"
              >
                Mở website chính thức <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <Link
              to={`/quote?product=${entry.slug}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
            >
              Đăng ký tư vấn <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <p className="text-sm text-[#344054] leading-relaxed">{entry.summary}</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-[#E4E7EC] text-xs">
          <div className="p-3.5 bg-[#F7F9FC] rounded-md border border-[#E4E7EC]">
            <p className="text-[#667085]">Kết nối API</p>
            <p className="font-bold text-[#081B33] mt-1 font-mono">
              {entry.apiEndpointConfigured ? 'Đã cấu hình' : 'Chưa cấu hình'}
            </p>
          </div>
          <div className="p-3.5 bg-[#F7F9FC] rounded-md border border-[#E4E7EC]">
            <p className="text-[#667085]">SSO / Single Sign-On</p>
            <p className="font-bold text-[#081B33] mt-1 font-mono">
              {entry.ssoConnected ? 'Đã kết nối' : 'Chưa kết nối'}
            </p>
          </div>
          <div className="p-3.5 bg-[#F7F9FC] rounded-md border border-[#E4E7EC]">
            <p className="text-[#667085]">Mô hình giá</p>
            <p className="font-bold text-[#081B33] mt-1">{entry.billingModel}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div>
            <h2 className="text-sm font-bold text-[#081B33] mb-2.5">Phạm vi &amp; Năng lực dự kiến</h2>
            <ul className="space-y-2 text-xs text-[#344054]">
              {entry.capabilities.map((cap) => (
                <li key={cap} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#00B8A9] shrink-0 mt-0.5" />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-2 text-xs text-[#344054] bg-[#F7F9FC] p-4 rounded-md border border-[#E4E7EC]">
            <p className="font-bold text-[#081B33] inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#155EEF]" /> Ghi chú minh bạch V2.0
            </p>
            <p>{entry.commercialPriceNote}</p>
            <p className="text-[#667085]"><strong>Đội phụ trách:</strong> {entry.ownerTeam}</p>
            <p className="text-[#667085]"><strong>Xác minh gần nhất:</strong> {entry.lastVerifiedNote}</p>
          </div>
        </div>
        </div>
      </div>

      {relatedIndustries.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-[#081B33]">Ngành nghề phù hợp ({relatedIndustries.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {relatedIndustries.map((ind) => (
              <Link
                key={ind.id}
                to={`/industries/${ind.slug}`}
                className="bg-white border border-[#E4E7EC] rounded-lg p-4 hover:border-[#155EEF] transition-colors"
              >
                <p className="text-[11px] font-mono text-[#667085]">{ind.code} · {ind.group}</p>
                <p className="text-sm font-bold text-[#081B33] mt-1">{ind.name}</p>
                <p className="text-xs text-[#667085] mt-1 line-clamp-2">{ind.summary}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      <SmartInterlinkSection
        contextText={`${entry.name} ${entry.category} ${entry.summary} ${entry.capabilities.join(' ')}`}
        excludeEcosystemSlug={entry.slug}
      />
    </div>
  );
};
