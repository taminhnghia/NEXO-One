import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useNexoStore } from '../../stores/useNexoStore';
import { FEATURE_FLAG_REGISTRY, type FeatureFlagStatus } from '../../config/featureFlags';
import { isPlaceholderContactValue } from '../../config/env';

type CheckState = 'Ready' | 'Configuration Required' | 'Error' | 'Disabled' | 'Manual Verification Required';

interface PublicConfigResponse {
  ok: boolean;
  appName: string;
  version: string;
  appEnv: string;
  businessMode: string;
  appUrl: string;
  allowSeoIndexing: boolean;
  runtime: string;
  integrations: Record<string, string>;
  featureFlags: Record<string, FeatureFlagStatus>;
  checkedAt: string;
}

interface ReadinessItem {
  id: string;
  label: string;
  group: 'A' | 'B';
  status: CheckState;
  detail: string;
}

function StatusBadge({ status }: { status: CheckState }) {
  switch (status) {
    case 'Ready':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#16A34A] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5" /> Ready
        </span>
      );
    case 'Configuration Required':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D97706] whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5" /> Configuration Required
        </span>
      );
    case 'Disabled':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#667085] whitespace-nowrap">
          <Clock className="w-3.5 h-3.5" /> Disabled
        </span>
      );
    case 'Manual Verification Required':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#155EEF] whitespace-nowrap">
          <ShieldAlert className="w-3.5 h-3.5" /> Manual Verification Required
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DC2626] whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5" /> Error
        </span>
      );
  }
}

export const AdminSystemReadinessPage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const [config, setConfig] = useState<PublicConfigResponse | null>(null);
  const [healthOk, setHealthOk] = useState<boolean | null>(null);
  const [domainCheckOk, setDomainCheckOk] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runChecks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cfgRes, healthRes, domRes] = await Promise.all([
        fetch('/api/config/public', { cache: 'no-store' }),
        fetch('/api/health', { cache: 'no-store' }),
        fetch('/api/domain-check?domain=google.com', { cache: 'no-store' }).catch(() => null),
      ]);

      if (cfgRes.ok) {
        setConfig((await cfgRes.json()) as PublicConfigResponse);
      } else {
        setConfig(null);
      }
      setHealthOk(healthRes.ok);
      setDomainCheckOk(domRes ? domRes.ok : false);
    } catch {
      setError('Không thể kết nối tới endpoint /api/health hoặc /api/config/public.');
      setHealthOk(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runChecks().catch(() => {});
  }, [runChecks]);

  const ints = config?.integrations || {};
  const flags = config?.featureFlags || {};
  const hotlinePlaceholder = isPlaceholderContactValue(db.cms.hotline);
  const emailPlaceholder = isPlaceholderContactValue(db.cms.supportEmail);

  const checks: ReadinessItem[] = [
    // Group A — Pre-Commercial Production
    {
      id: 'A01',
      group: 'A',
      label: 'Runtime & API Health (/api/health)',
      status: healthOk === true ? 'Ready' : healthOk === false ? 'Error' : 'Configuration Required',
      detail: config ? `Runtime: ${config.runtime} · Env: ${config.appEnv} · Mode: ${config.businessMode}` : 'Chưa tải được phản hồi server.',
    },
    {
      id: 'A02',
      group: 'A',
      label: 'Public Config & Feature Flags (/api/config/public)',
      status: config?.ok ? 'Ready' : 'Error',
      detail: config ? `Quản lý ${FEATURE_FLAG_REGISTRY.length} Feature Flags (không trả về secret).` : 'Không phản hồi.',
    },
    {
      id: 'A03',
      group: 'A',
      label: 'Live Domain Lookup (/api/domain-check)',
      status: domainCheckOk === true ? 'Ready' : domainCheckOk === false ? 'Error' : 'Configuration Required',
      detail: 'Kiểm tra trực tiếp RDAP / DoH trên máy chủ.',
    },
    {
      id: 'A04',
      group: 'A',
      label: 'Firebase Client SDK & Firestore DB',
      status: ints.firebaseClient === 'configured' ? 'Ready' : 'Configuration Required',
      detail: 'Đã liên kết dự án Firebase hiện có (không tạo dự án mới).',
    },
    {
      id: 'A05',
      group: 'A',
      label: 'Firebase Auth (Email/Password & Google)',
      status: 'Manual Verification Required',
      detail: 'Cần bật Email/Password provider & thêm Authorized Domains trên Firebase Console.',
    },
    {
      id: 'A06',
      group: 'A',
      label: 'Facebook OAuth (Stateless Cookie + /auth/callback)',
      status: ints.facebookOauth === 'configured' ? 'Ready' : 'Configuration Required',
      detail:
        ints.facebookOauth === 'configured'
          ? 'Đã cấu hình FACEBOOK_CLIENT_ID & SECRET trên server.'
          : 'Thiếu FACEBOOK_CLIENT_ID / FACEBOOK_CLIENT_SECRET trên server (ẩn/khóa nút Facebook).',
    },
    {
      id: 'A07',
      group: 'A',
      label: 'OAuth Session Signing Secret',
      status: ints.sessionSigning === 'configured' ? 'Ready' : 'Configuration Required',
      detail:
        ints.sessionSigning === 'configured'
          ? 'Đã cấu hình SESSION_SECRET bền vững.'
          : 'Đang dùng secret tạm thời theo instance — nên đặt SESSION_SECRET trên Vercel.',
    },
    {
      id: 'A08',
      group: 'A',
      label: 'Hardened Firestore Rules (DRAFT_firestore.rules)',
      status: 'Manual Verification Required',
      detail: 'Đã soạn thảo & kiểm tra ESLint. Chưa deploy đè lên DB live để bảo vệ dữ liệu thật.',
    },
    {
      id: 'A09',
      group: 'A',
      label: 'Server-side Firebase Admin DB Persistence',
      status: ints.firebaseAdminServer === 'configured' ? 'Manual Verification Required' : 'Configuration Required',
      detail:
        ints.firebaseAdminServer === 'configured'
          ? 'Đã có biến môi trường — cần xác minh quyền IAM thực tế (đọc/ghi Firestore) qua bài test E2E.'
          : 'Thiếu FIREBASE_PROJECT_ID / CLIENT_EMAIL / PRIVATE_KEY (hoặc JSON). API sẽ trả 503 trung thực thay vì giả lập 201.',
    },
    {
      id: 'A10',
      group: 'A',
      label: 'Chống giả lập Lưu DB / Fake 201',
      status: 'Ready',
      detail: 'Contact, Leads, Quotes, Orders, Tickets chỉ trả HTTP 201 sau khi Firestore transaction commit thành công.',
    },
    {
      id: 'A11',
      group: 'A',
      label: 'Idempotency lưu bền vững (Firestore idempotencyKeys)',
      status: ints.firebaseAdminServer === 'configured' ? 'Ready' : 'Configuration Required',
      detail: 'Đã loại bỏ hoàn toàn RAM Map idempotency. Chặn replay trùng key & trả 409 nếu lệch payload.',
    },
    {
      id: 'A12',
      group: 'A',
      label: 'Tính giá phía máy chủ (Authoritative Pricing Engine)',
      status: 'Ready',
      detail: 'Checkout chỉ gửi ID & số lượng; server tra bảng giá approved trong Firestore, từ chối giá chưa duyệt (409 PRICE_NOT_APPROVED).',
    },
    {
      id: 'A13',
      group: 'A',
      label: 'Loại bỏ placeDemoOrder khỏi Pre-Commercial',
      status: config?.businessMode !== 'demo' ? 'Ready' : 'Configuration Required',
      detail: 'placeDemoOrder và demoPaymentAdapter chỉ chạy trong chế độ demo tường minh.',
    },
    {
      id: 'A14',
      group: 'A',
      label: 'SEO Robots Policy (Pre-Commercial noindex)',
      status: config?.allowSeoIndexing ? 'Manual Verification Required' : 'Ready',
      detail: config?.allowSeoIndexing
        ? 'Đang bật index, follow (chỉ phù hợp khi Commercial Launch).'
        : 'Đang đặt noindex, nofollow an toàn cho giai đoạn Pre-Commercial.',
    },
    {
      id: 'A15',
      group: 'A',
      label: 'AI Solution Advisor (Dual-Mode)',
      status: 'Ready',
      detail:
        ints.geminiAi === 'configured'
          ? 'Gemini API server proxy đã sẵn sàng + fallback Rule-based.'
          : 'Chạy chế độ Rule-based Engine (0 chi phí API, không yêu cầu GEMINI_API_KEY).',
    },
    {
      id: 'A16',
      group: 'A',
      label: 'Thông tin Hotline & Email hỗ trợ công khai',
      status: hotlinePlaceholder || emailPlaceholder ? 'Configuration Required' : 'Ready',
      detail:
        hotlinePlaceholder || emailPlaceholder
          ? 'Đang có placeholder trong CMS — đã tự động ẩn khỏi Header công khai. Cập nhật tại Admin > CMS.'
          : `Hotline: ${db.cms.hotline} · Email: ${db.cms.supportEmail}`,
    },
    {
      id: 'A17',
      group: 'A',
      label: 'Giới hạn Serverless Functions Vercel Hobby (13 / 12)',
      status: 'Manual Verification Required',
      detail: 'Hiện có 13 file trong /api/. Nếu dùng gói Vercel Hobby (tối đa 12 functions), cần gộp route auth/facebook hoặc nâng cấp gói.',
    },
    {
      id: 'A18',
      group: 'A',
      label: 'Rate Limiting (Distributed Redis)',
      status: ints.distributedRateLimit === 'configured' ? 'Ready' : 'Configuration Required',
      detail:
        ints.distributedRateLimit === 'configured'
          ? 'Đang bật Upstash Redis distributed rate limit.'
          : 'Đang dùng in-memory rate limit theo instance (khuyến nghị bổ sung Redis khi mở rộng).',
    },

    // Group B — Commercial Launch Blockers
    {
      id: 'B01',
      group: 'B',
      label: 'Cổng thanh toán VNPay',
      status: ints.vnpay === 'configured' ? 'Manual Verification Required' : 'Configuration Required',
      detail: 'Cần VNPAY_TMN_CODE, VNPAY_HASH_SECRET và kiểm thử webhook đối soát.',
    },
    {
      id: 'B02',
      group: 'B',
      label: 'Cổng thanh toán PayOS / VietQR tự động',
      status: ints.payos === 'configured' ? 'Manual Verification Required' : 'Configuration Required',
      detail: 'Cần PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY.',
    },
    {
      id: 'B03',
      group: 'B',
      label: 'Tài khoản ngân hàng công ty (Chuyển khoản thủ công)',
      status: ints.bankTransferManual === 'configured' ? 'Ready' : 'Configuration Required',
      detail: 'Chỉ hiển thị sau khi cấu hình đầy đủ thông tin tài khoản doanh nghiệp.',
    },
    {
      id: 'B04',
      group: 'B',
      label: 'Hóa đơn điện tử VAT (E-Invoice)',
      status: ints.eInvoice === 'configured' ? 'Manual Verification Required' : 'Configuration Required',
      detail: 'Cần EINVOICE_PROVIDER_API_KEY và mẫu hóa đơn được cơ quan thuế chấp thuận.',
    },
    {
      id: 'B05',
      group: 'B',
      label: 'Nhà đăng ký Tên miền (Registrar API)',
      status: ints.domainRegistrar === 'configured' ? 'Manual Verification Required' : 'Configuration Required',
      detail: 'Cần hợp đồng đại lý & API (VNNIC / Enom / ResellerClub...).',
    },
    {
      id: 'B06',
      group: 'B',
      label: 'Email giao dịch tự động (SMTP / Resend)',
      status: ints.emailProvider === 'configured' ? 'Manual Verification Required' : 'Configuration Required',
      detail: 'Cần EMAIL_PROVIDER_API_KEY, EMAIL_FROM và xác thực SPF/DKIM.',
    },
    {
      id: 'B07',
      group: 'B',
      label: 'Giám sát lỗi sản xuất (Sentry)',
      status: ints.errorMonitoring === 'configured' ? 'Ready' : 'Configuration Required',
      detail: 'Khuyến nghị thêm SENTRY_DSN trước khi mở bán thương mại.',
    },
    {
      id: 'B08',
      group: 'B',
      label: 'Gắn tên miền thương mại & DNS',
      status: 'Manual Verification Required',
      detail: 'Hiện tại chỉ dùng https://nexo-one-drab.vercel.app (chưa gắn domain riêng).',
    },
    {
      id: 'B09',
      group: 'B',
      label: 'Chính sách bảo mật, điều khoản & pháp lý',
      status: 'Manual Verification Required',
      detail: 'Rà soát pháp nhân, MST, địa chỉ kinh doanh và thông báo Bộ Công Thương.',
    },
    {
      id: 'B10',
      group: 'B',
      label: 'Bật SEO Indexing (index, follow)',
      status: flags.seo_public_indexing === 'enabled' ? 'Ready' : 'Disabled',
      detail: 'Chỉ bật khi chuyển BUSINESS_MODE=commercial trên tên miền chính thức.',
    },
    {
      id: 'B11',
      group: 'B',
      label: 'Tắt thanh Demo Role Switcher',
      status: flags.demo_role_switcher === 'disabled' ? 'Ready' : 'Manual Verification Required',
      detail: 'Tự động tắt ngoài môi trường dev/demo.',
    },
    {
      id: 'B12',
      group: 'B',
      label: 'Quy trình chi trả tự động Partner / Seller',
      status: flags.marketplace_seller_payouts === 'enabled' ? 'Manual Verification Required' : 'Disabled',
      detail: 'Yêu cầu kiểm duyệt kế toán và đối soát ngân hàng thực tế trước khi bật.',
    },
  ];

  const groupA = checks.filter((c) => c.group === 'A');
  const groupB = checks.filter((c) => c.group === 'B');
  const readyA = groupA.filter((c) => c.status === 'Ready').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Production Readiness Center
          </p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-1">
            Kiểm tra Sẵn sàng Vận hành &amp; Thương mại hóa
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Hiển thị trung thực trạng thái từng hạng mục từ server API. Không bao giờ lộ giá trị secret/API key.
          </p>
        </div>
        <button
          onClick={runChecks}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Kiểm tra lại
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-xs text-[#DC2626]">{error}</div>
      )}

      {(hotlinePlaceholder || emailPlaceholder) && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs text-[#92400E]">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              Phát hiện thông tin liên hệ mẫu (placeholder) trong CMS (Hotline / Email). NEXO ONE đã tự động ẩn khỏi
              Header công khai để tránh hiển thị sai cho khách hàng.
            </p>
          </div>
          <Link to="/admin/cms" className="font-semibold underline whitespace-nowrap">
            Cập nhật tại CMS →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs text-[#667085]">Business Mode</p>
          <p className="text-lg font-bold font-mono text-[#081B33] dark:text-white mt-1">
            {config?.businessMode || '—'}
          </p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs text-[#667085]">App Environment</p>
          <p className="text-lg font-bold font-mono text-[#081B33] dark:text-white mt-1">
            {config?.appEnv || '—'}
          </p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs text-[#667085]">Group A (Pre-Commercial)</p>
          <p className="text-lg font-bold font-mono text-[#16A34A] mt-1">
            {readyA} / {groupA.length} Ready
          </p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs text-[#667085]">Feature Flags</p>
          <p className="text-lg font-bold font-mono text-[#155EEF] mt-1">
            {FEATURE_FLAG_REGISTRY.length} Flags
          </p>
        </div>
      </div>

      {/* Group A */}
      <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800 flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#155EEF]" />
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
            Nhóm A — Kiểm tra Vận hành Tiền thương mại (Pre-Commercial Production)
          </h2>
        </div>
        <div className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
          {groupA.map((item) => (
            <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-semibold text-[#101828] dark:text-white">
                  <span className="font-mono text-[#667085] mr-2">{item.id}</span>
                  {item.label}
                </p>
                <p className="text-[#667085] mt-0.5">{item.detail}</p>
              </div>
              <StatusBadge status={item.status} />
            </div>
          ))}
        </div>
      </section>

      {/* Group B */}
      <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#D97706]" />
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
            Nhóm B — Điều kiện trước khi Mở bán Chính thức (Commercial Launch)
          </h2>
        </div>
        <div className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
          {groupB.map((item) => (
            <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-semibold text-[#101828] dark:text-white">
                  <span className="font-mono text-[#667085] mr-2">{item.id}</span>
                  {item.label}
                </p>
                <p className="text-[#667085] mt-0.5">{item.detail}</p>
              </div>
              <StatusBadge status={item.status} />
            </div>
          ))}
        </div>
      </section>

      {/* 24 Feature Flags Registry */}
      <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
            Bảng Feature Flags Server-side ({FEATURE_FLAG_REGISTRY.length})
          </h2>
        </div>
        <table className="w-full text-xs border-collapse min-w-[680px]">
          <thead>
            <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
              <th className="p-3">Flag Key</th>
              <th className="p-3">Nhóm</th>
              <th className="p-3">Mô tả</th>
              <th className="p-3 text-right">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {FEATURE_FLAG_REGISTRY.map((f) => {
              const st: FeatureFlagStatus = flags[f.key] || f.defaultStatus;
              const badgeColor =
                st === 'enabled'
                  ? 'text-[#16A34A]'
                  : st === 'not_configured'
                    ? 'text-[#D97706]'
                    : st === 'maintenance'
                      ? 'text-[#DC2626]'
                      : 'text-[#667085]';
              return (
                <tr key={f.key}>
                  <td className="p-3 font-mono font-semibold text-[#081B33] dark:text-white">{f.key}</td>
                  <td className="p-3 text-[#667085]">{f.group}</td>
                  <td className="p-3">
                    <p className="font-medium text-[#101828] dark:text-white">{f.label}</p>
                    <p className="text-[#667085]">{f.description}</p>
                  </td>
                  <td className={`p-3 text-right font-mono font-semibold whitespace-nowrap ${badgeColor}`}>
                    {st}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
};
