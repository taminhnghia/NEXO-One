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
import {
  BUSINESS_GROUP_TAXONOMY,
  DRAFT_BUNDLE_TEMPLATES,
  EXTENDED_TLD_LIST,
  PRODUCT_ATTRIBUTE_SCHEMAS,
} from '../../data/productSchemas';
import { WORKFLOW_ACTION_CLASSIFICATION } from '../../data/superstoreV31';
import { OWNER_ENV_REQUIREMENTS_V39 } from '../../data/businessEngineV35';
import { OWNER_PAYMENT_SETUP_STEPS_VI } from '../../data/paymentCore';

type CheckState = 'Ready' | 'Configuration Required' | 'Error' | 'Disabled' | 'Manual Verification Required';
type GroupKey = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
type Priority = 'P0' | 'P1' | 'P2';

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
  group: GroupKey;
  label: string;
  status: CheckState;
  evidence: string;
  lastChecked: string;
  requiredAction: string;
  priority: Priority;
  owner: string;
  environment: string;
}

const GROUP_META: Record<GroupKey, { title: string; desc: string }> = {
  A: { title: 'A. FOUNDATION', desc: 'Cấu hình nền tảng, DB integrity, Auth, Rules, API runtime & Vercel Hobby limit.' },
  B: { title: 'B. BUSINESS', desc: 'Luồng nghiệp vụ thật: chống fake 201, idempotency Firestore, Pricing V2, Renewal honesty.' },
  C: { title: 'C. CUSTOMER EXPERIENCE', desc: 'Order Success xác minh backend, My Nexo V2 không rò dữ liệu demo, Solution Builder V2.' },
  D: { title: 'D. CATALOG', desc: 'Product Master Data V2: 38 nhóm, 9 attribute schemas, 5 draft bundle templates, 23+ TLDs.' },
  E: { title: 'E. INFRASTRUCTURE', desc: 'RDAP/DoH domain check, non-provisioning guardrails, rate limit & monitoring.' },
  F: { title: 'F. COMMERCIAL', desc: 'Điều kiện mở bán thương mại chính thức (payment gateway, VAT, registrar, pháp lý).' },
};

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
          <AlertTriangle className="w-3.5 h-3.5" /> Config Required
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
          <ShieldAlert className="w-3.5 h-3.5" /> Manual Verify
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
  const checkedAt = config?.checkedAt ? new Date(config.checkedAt).toLocaleString('vi-VN') : 'Chưa chạy';
  const envLabel = config ? `${config.appEnv} / ${config.businessMode}` : 'production / precommercial';
  const hotlinePlaceholder = isPlaceholderContactValue(db.cms.hotline);
  const emailPlaceholder = isPlaceholderContactValue(db.cms.supportEmail);

  const checks: ReadinessItem[] = [
    // A. FOUNDATION
    {
      id: 'A01',
      group: 'A',
      label: 'Runtime & API Health (/api/health)',
      status: healthOk === true ? 'Ready' : healthOk === false ? 'Error' : 'Configuration Required',
      evidence: config ? `Version: ${config.version} · Runtime: ${config.runtime}` : 'Chưa có phản hồi.',
      lastChecked: checkedAt,
      requiredAction: 'Không cần thao tác khi OK.',
      priority: 'P0',
      owner: 'Engineering',
      environment: envLabel,
    },
    {
      id: 'A02',
      group: 'A',
      label: 'Giới hạn Serverless Functions Vercel Hobby (12 / 12)',
      status: 'Manual Verification Required',
      evidence: 'Hiện có đúng 12 file trong /api/ — chạm ngưỡng trần Vercel Hobby. Không được thêm endpoint serverless mới.',
      lastChecked: checkedAt,
      requiredAction: 'Duy trì ≤ 12 file trong /api/; mọi tác vụ mới phải gộp vào /api/ops.ts.',
      priority: 'P0',
      owner: 'Engineering',
      environment: 'vercel',
    },
    {
      id: 'A03',
      group: 'A',
      label: 'Firebase Client SDK & Firestore DB',
      status: ints.firebaseClient === 'configured' ? 'Ready' : 'Configuration Required',
      evidence: 'Dự án lucky-etching-j3zd3 (named DB ai-studio-nexoone-...).',
      lastChecked: checkedAt,
      requiredAction: 'Giữ nguyên project hiện tại, không tạo dự án mới.',
      priority: 'P0',
      owner: 'Owner / Infra',
      environment: envLabel,
    },
    {
      id: 'A04',
      group: 'A',
      label: 'Server-side Firebase Admin DB Persistence',
      status: ints.firebaseAdminServer === 'configured' ? 'Manual Verification Required' : 'Configuration Required',
      evidence:
        ints.firebaseAdminServer === 'configured'
          ? 'Đã có credentials — cần xác minh quyền IAM đọc/ghi.'
          : 'Thiếu Service Account IAM (Starter Tier). API trả 503 SERVER_DB_NOT_CONFIGURED trung thực.',
      lastChecked: checkedAt,
      requiredAction: 'Cấp quyền IAM hoặc nâng cấp Firebase project khi mở bán.',
      priority: 'P0',
      owner: 'Owner',
      environment: envLabel,
    },
    {
      id: 'A05',
      group: 'A',
      label: 'Hardened Firestore Rules (DRAFT_firestore.rules)',
      status: 'Manual Verification Required',
      evidence: 'Đã mở rộng rules cho suppliers, bundles, solutionConfigs, renewalRequests & kiểm tra ESLint.',
      lastChecked: checkedAt,
      requiredAction: 'Chạy Firebase Emulator test trước khi deploy đè lên live firestore.rules.',
      priority: 'P0',
      owner: 'Security / Owner',
      environment: 'firestore-rules',
    },
    {
      id: 'A06',
      group: 'A',
      label: 'OAuth Session Secret & Facebook OAuth',
      status: ints.sessionSigning === 'configured' && ints.facebookOauth === 'configured' ? 'Ready' : 'Configuration Required',
      evidence: `SESSION_SECRET: ${ints.sessionSigning || 'missing'} · Facebook OAuth: ${ints.facebookOauth || 'missing'}.`,
      lastChecked: checkedAt,
      requiredAction: 'Cấu hình SESSION_SECRET bền vững (dùng chung ký receiptToken & OAuth).',
      priority: 'P1',
      owner: 'Owner',
      environment: 'vercel',
    },

    // B. BUSINESS
    {
      id: 'B01',
      group: 'B',
      label: 'Chống giả lập Lưu DB (Zero Fake 201)',
      status: 'Ready',
      evidence: 'Contact/Leads/Quotes/Orders/Tickets chỉ trả 201 khi transaction Firestore thành công.',
      lastChecked: checkedAt,
      requiredAction: 'Duy trì trong mọi endpoint mới.',
      priority: 'P0',
      owner: 'Engineering',
      environment: envLabel,
    },
    {
      id: 'B02',
      group: 'B',
      label: 'Pricing Engine V2 & Cost/Margin Guardrails',
      status: 'Ready',
      evidence: 'Precedence contract > promotional > enterprise > partner > reseller > business > retail + cảnh báo lỗ/chiết khấu.',
      lastChecked: checkedAt,
      requiredAction: 'Không lộ costPrice/margin ra public API.',
      priority: 'P0',
      owner: 'Finance / Eng',
      environment: envLabel,
    },
    {
      id: 'B03',
      group: 'B',
      label: 'Subscription & Renewal Center Honesty',
      status: 'Ready',
      evidence: 'Đã ẩn kịch bản simOutcome ngoài Demo Mode; không tự động kéo dài ngày hết hạn.',
      lastChecked: checkedAt,
      requiredAction: 'Chỉ gia hạn sau khi xác minh giá và thanh toán thực tế.',
      priority: 'P0',
      owner: 'Product / Eng',
      environment: envLabel,
    },
    {
      id: 'B04',
      group: 'B',
      label: 'Executive Dashboard V2 & Customer 360 (RBAC)',
      status: 'Ready',
      evidence: 'Tách biệt Pipeline/Booking/Cash/Receivables/MRR/ARR + hiển thị N/A khi thiếu dữ liệu.',
      lastChecked: checkedAt,
      requiredAction: 'Kết nối query Firestore thực khi Admin SDK sẵn sàng.',
      priority: 'P1',
      owner: 'Admin / Finance',
      environment: envLabel,
    },

    // C. CUSTOMER EXPERIENCE
    {
      id: 'C01',
      group: 'C',
      label: 'Order Success xác minh bằng receiptToken / Auth',
      status: ints.sessionSigning === 'configured' ? 'Ready' : 'Configuration Required',
      evidence:
        ints.sessionSigning === 'configured'
          ? 'HMAC-SHA256 receiptToken (24h TTL, timingSafeEqual); không dùng fallback tạm thời.'
          : 'Đã bỏ fallback secret tạm thời (V2.0). Khi thiếu SESSION_SECRET, hệ thống không ký receiptToken.',
      lastChecked: checkedAt,
      requiredAction: 'Cấu hình SESSION_SECRET (>= 16 ký tự) bền vững trên môi trường production.',
      priority: 'P0',
      owner: 'Security / Eng',
      environment: envLabel,
    },
    {
      id: 'C02',
      group: 'C',
      label: 'My Nexo Customer Portal V2 (No Demo Leakage)',
      status: 'Ready',
      evidence: 'Ngoài Demo Mode chỉ gọi Firestore theo ownerUid với empty/error state trung thực.',
      lastChecked: checkedAt,
      requiredAction: 'Deploy Draft Rules để user thật đọc được đơn/quote/ticket của chính mình.',
      priority: 'P0',
      owner: 'Engineering',
      environment: envLabel,
    },
    {
      id: 'C03',
      group: 'C',
      label: 'Solution Builder V2 (Presets + TCO 12m/36m)',
      status: 'Ready',
      evidence: '5 preset ngành nghề + dự toán TCO 12/36 tháng & cảnh báo thiếu tên miền.',
      lastChecked: checkedAt,
      requiredAction: 'Hoàn tất duyệt bảng giá dịch vụ để đồng bộ giá live.',
      priority: 'P1',
      owner: 'Product',
      environment: envLabel,
    },
    {
      id: 'C04',
      group: 'C',
      label: 'Thông tin Hotline & Email hỗ trợ công khai',
      status: hotlinePlaceholder || emailPlaceholder ? 'Configuration Required' : 'Ready',
      evidence: hotlinePlaceholder || emailPlaceholder ? 'Đang có placeholder — đã tự động ẩn khỏi Header.' : `${db.cms.hotline} · ${db.cms.supportEmail}`,
      lastChecked: checkedAt,
      requiredAction: 'Cập nhật số điện thoại và email chính thức trong Admin > CMS.',
      priority: 'P1',
      owner: 'Owner',
      environment: 'cms',
    },

    // D. CATALOG
    {
      id: 'D01',
      group: 'D',
      label: 'Taxonomy 38 Nhóm nghiệp vụ (Master Data V2)',
      status: BUSINESS_GROUP_TAXONOMY.length === 38 ? 'Ready' : 'Error',
      evidence: `${BUSINESS_GROUP_TAXONOMY.length} nhóm chuẩn hóa tại src/data/productSchemas.ts.`,
      lastChecked: checkedAt,
      requiredAction: 'Ánh xạ SKU thực tế vào từng nhóm khi mở bán.',
      priority: 'P1',
      owner: 'Catalog',
      environment: 'codebase',
    },
    {
      id: 'D02',
      group: 'D',
      label: '9 Dynamic Product Attribute Schemas',
      status: Object.keys(PRODUCT_ATTRIBUTE_SCHEMAS).length === 9 ? 'Ready' : 'Error',
      evidence: `${Object.keys(PRODUCT_ATTRIBUTE_SCHEMAS).length} schema cấu hình động (domain, hosting, cloud, email, website, ssl, software, marketing, ai).`,
      lastChecked: checkedAt,
      requiredAction: 'Không cần thao tác.',
      priority: 'P1',
      owner: 'Catalog',
      environment: 'codebase',
    },
    {
      id: 'D03',
      group: 'D',
      label: '5 Draft Bundle Templates (Zero Unapproved Prices)',
      status: DRAFT_BUNDLE_TEMPLATES.every((b) => b.status === 'draft' && b.commercialPrice === null) ? 'Ready' : 'Error',
      evidence: `${DRAFT_BUNDLE_TEMPLATES.length} bundle nháp — chưa gắn giá thương mại.`,
      lastChecked: checkedAt,
      requiredAction: 'Chủ sở hữu phê duyệt giá trước khi chuyển sang active.',
      priority: 'P2',
      owner: 'Owner / Finance',
      environment: 'catalog',
    },
    {
      id: 'D04',
      group: 'D',
      label: 'Extended TLD List (23+ đuôi tên miền)',
      status: EXTENDED_TLD_LIST.length >= 23 ? 'Ready' : 'Error',
      evidence: `${EXTENDED_TLD_LIST.length} TLDs (.vn, .com.vn, .com, .asia, .ai, .dev...).`,
      lastChecked: checkedAt,
      requiredAction: 'Đồng bộ bảng giá đăng ký/gia hạn từ nhà đăng ký chính thức.',
      priority: 'P1',
      owner: 'Catalog',
      environment: 'catalog',
    },

    // E. INFRASTRUCTURE
    {
      id: 'E01',
      group: 'E',
      label: 'Live Domain Lookup (/api/domain-check)',
      status: domainCheckOk === true ? 'Ready' : domainCheckOk === false ? 'Error' : 'Configuration Required',
      evidence: 'Tra cứu RDAP / DoH trực tiếp từ máy chủ.',
      lastChecked: checkedAt,
      requiredAction: 'Duy trì hoạt động trên Vercel.',
      priority: 'P0',
      owner: 'Engineering',
      environment: envLabel,
    },
    {
      id: 'E02',
      group: 'E',
      label: 'Non-Provisioning Guardrails (Hosting/Cloud/Email)',
      status: 'Ready',
      evidence: 'Đã hiển thị banner Pre-Commercial không cấp phát tài nguyên thật.',
      lastChecked: checkedAt,
      requiredAction: 'Chỉ gỡ bỏ khi API nhà cung cấp thực tế hoạt động.',
      priority: 'P0',
      owner: 'Engineering',
      environment: envLabel,
    },
    {
      id: 'E03',
      group: 'E',
      label: 'SEO Robots Policy (noindex, nofollow)',
      status: config?.allowSeoIndexing ? 'Manual Verification Required' : 'Ready',
      evidence: config?.allowSeoIndexing ? 'Đang bật index, follow.' : 'Đang bảo vệ noindex cho giai đoạn Pre-Commercial.',
      lastChecked: checkedAt,
      requiredAction: 'Chỉ bật index khi chuyển sang tên miền thương mại chính thức.',
      priority: 'P1',
      owner: 'Marketing / Eng',
      environment: envLabel,
    },
    {
      id: 'E04',
      group: 'E',
      label: 'Distributed Rate Limit (Upstash Redis) & Sentry',
      status: ints.distributedRateLimit === 'configured' && ints.errorMonitoring === 'configured' ? 'Ready' : 'Configuration Required',
      evidence: `Redis: ${ints.distributedRateLimit || 'in-memory'} · Sentry: ${ints.errorMonitoring || 'missing'}.`,
      lastChecked: checkedAt,
      requiredAction: 'Bổ sung khi lưu lượng tăng mạnh.',
      priority: 'P2',
      owner: 'Infra',
      environment: 'vercel',
    },

    // F. COMMERCIAL
    {
      id: 'F01',
      group: 'F',
      label: 'Cổng thanh toán (VNPay / PayOS / Bank Transfer)',
      status: ints.vnpay === 'configured' || ints.payos === 'configured' ? 'Manual Verification Required' : 'Configuration Required',
      evidence: `VNPay: ${ints.vnpay || 'missing'} · PayOS: ${ints.payos || 'missing'} · Bank: ${ints.bankTransferManual || 'missing'}.`,
      lastChecked: checkedAt,
      requiredAction: 'Ký hợp đồng và kiểm thử webhook đối soát trước khi bật.',
      priority: 'P0',
      owner: 'Owner / Finance',
      environment: 'commercial',
    },
    {
      id: 'F02',
      group: 'F',
      label: 'Hóa đơn điện tử VAT & Registrar API',
      status: ints.eInvoice === 'configured' && ints.domainRegistrar === 'configured' ? 'Manual Verification Required' : 'Configuration Required',
      evidence: `E-Invoice: ${ints.eInvoice || 'missing'} · Registrar: ${ints.domainRegistrar || 'missing'}.`,
      lastChecked: checkedAt,
      requiredAction: 'Kết nối API nhà cung cấp chính thức.',
      priority: 'P0',
      owner: 'Owner / Legal',
      environment: 'commercial',
    },
    {
      id: 'F03',
      group: 'F',
      label: 'Email giao dịch tự động (SMTP / Resend)',
      status: ints.emailProvider === 'configured' ? 'Manual Verification Required' : 'Configuration Required',
      evidence: `Provider: ${ints.emailProvider || 'missing'}.`,
      lastChecked: checkedAt,
      requiredAction: 'Cấu hình EMAIL_PROVIDER_API_KEY, EMAIL_FROM và SPF/DKIM.',
      priority: 'P1',
      owner: 'Owner / Ops',
      environment: 'commercial',
    },
    {
      id: 'F04',
      group: 'F',
      label: 'Tên miền chính thức nexoone.asia, DNS & Pháp lý Bộ Công Thương',
      status: 'Manual Verification Required',
      evidence: 'Official: https://nexoone.asia · Vercel Fallback: https://nexo-one-drab.vercel.app · Cần xác minh DNS/SSL & Authorized Domains trước khi cắt chuyển.',
      lastChecked: checkedAt,
      requiredAction: 'BLOCKED_OWNER_ACTION: Xác minh DNS/SSL nexoone.asia, OAuth redirect & pháp lý trước khi tắt fallback hoặc bật indexing.',
      priority: 'P0',
      owner: 'Owner / Legal',
      environment: 'commercial',
    },
  ];

  const groupKeys: GroupKey[] = ['A', 'B', 'C', 'D', 'E', 'F'];
  const totalReady = checks.filter((c) => c.status === 'Ready').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#155EEF] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Production Readiness Center V3.9.8 · Mega 21
          </p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-1">
            Trung tâm Kiểm tra Sẵn sàng V3.9.8 (6 nhóm A–F)
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Trạng thái nghiệm thu: <strong>IMPLEMENTED - LIVE_ACCEPTANCE_PENDING</strong>. Phân loại chuẩn: <span className="font-mono">NOT_CONFIGURED | CONFIGURED_NOT_VERIFIED | SANDBOX_VERIFIED | LIVE_VERIFIED | DISABLED | ERROR</span>. Official: <span className="font-mono">https://nexoone.asia</span> · Fallback: <span className="font-mono">https://nexo-one-drab.vercel.app</span>.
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
            <p>Phát hiện placeholder trong CMS (Hotline / Email) — đã tự động ẩn khỏi Header công khai.</p>
          </div>
          <Link to="/admin/cms" className="font-semibold underline whitespace-nowrap">
            Cập nhật tại CMS →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs text-[#667085]">Phiên bản / Mode</p>
          <p className="text-base font-bold font-mono text-[#081B33] dark:text-white mt-1">
            {config?.version || 'V3.9.8'} · {config?.businessMode || 'precommercial'}
          </p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs text-[#667085]">Tổng hạng mục Ready</p>
          <p className="text-lg font-bold font-mono text-[#16A34A] mt-1">
            {totalReady} / {checks.length} Ready
          </p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs text-[#667085]">Vercel Hobby /api/</p>
          <p className="text-lg font-bold font-mono text-[#D97706] mt-1">12 / 12 (At Limit)</p>
        </div>
        <div className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-4">
          <p className="text-xs text-[#667085]">Feature Flags</p>
          <p className="text-lg font-bold font-mono text-[#155EEF] mt-1">{FEATURE_FLAG_REGISTRY.length} Flags</p>
        </div>
      </div>

      <div className="p-4 bg-[#EFF5FF] dark:bg-slate-900 border border-[#BFD7FF] dark:border-slate-700 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="space-y-0.5">
          <p className="font-bold text-[#081B33] dark:text-white">
            Owner Payment Setup Center (V3.9.8 · {OWNER_PAYMENT_SETUP_STEPS_VI.length} bước tiếng Việt)
          </p>
          <p className="text-[#475467] dark:text-slate-300">
            Cổng thanh toán, đối soát CSV dry-run, feature flags và kiểm tra sẵn sàng tài chính — giữ nguyên khóa an toàn <span className="font-mono">PAYMENT_ENABLED=false</span>, không lộ secret.
          </p>
        </div>
        <Link
          to="/admin/finance"
          className="px-3.5 py-2 font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap"
        >
          Mở Finance &amp; Payment Center →
        </Link>
      </div>

      {groupKeys.map((gk) => {
        const rows = checks.filter((c) => c.group === gk);
        const readyCount = rows.filter((r) => r.status === 'Ready').length;
        return (
          <section key={gk} className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#081B33] dark:text-white inline-flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#155EEF]" /> {GROUP_META[gk].title}
                </h2>
                <p className="text-[11px] text-[#667085] mt-0.5">{GROUP_META[gk].desc}</p>
              </div>
              <span className="text-xs font-mono font-semibold text-[#155EEF]">
                {readyCount}/{rows.length} Ready
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left min-w-[920px]">
                <thead className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-[#667085]">
                  <tr>
                    <th className="p-3">Mã / Hạng mục</th>
                    <th className="p-3">Trạng thái</th>
                    <th className="p-3">Bằng chứng &amp; Hành động cần thiết</th>
                    <th className="p-3">Ưu tiên / Owner</th>
                    <th className="p-3">Env / Kiểm tra</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
                  {rows.map((item) => (
                    <tr key={item.id} className="align-top">
                      <td className="p-3 font-semibold text-[#101828] dark:text-white">
                        <span className="font-mono text-[#667085] mr-1.5">{item.id}</span>
                        {item.label}
                      </td>
                      <td className="p-3"><StatusBadge status={item.status} /></td>
                      <td className="p-3 space-y-0.5">
                        <p className="text-[#344054] dark:text-slate-300">{item.evidence}</p>
                        <p className="text-[11px] text-[#667085]"><strong>Action:</strong> {item.requiredAction}</p>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <span className="font-mono font-bold text-[#081B33] dark:text-white">{item.priority}</span>
                        <p className="text-[11px] text-[#667085]">{item.owner}</p>
                      </td>
                      <td className="p-3 whitespace-nowrap text-[11px] text-[#667085] font-mono">
                        <p>{item.environment}</p>
                        <p>{item.lastChecked}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      {/* Feature Flags */}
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
                  <td className={`p-3 text-right font-mono font-semibold whitespace-nowrap ${badgeColor}`}>{st}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* WF001 - WF020 Classification (Mega 11 Section 14) */}
      <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
            Phân loại Automation Workflows (WF001–WF020 · Pre-Commercial Safety)
          </h2>
          <p className="text-[11px] text-[#667085] mt-0.5">
            Rate limit hiện tại chạy in-memory fallback khi thiếu Redis — chỉ phù hợp mức tiền thương mại.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 p-4 text-xs">
          {Object.entries(WORKFLOW_ACTION_CLASSIFICATION).map(([code, meta]) => (
            <div key={code} className="border border-[#E4E7EC] dark:border-slate-800 rounded-md p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-[#081B33] dark:text-white">{code}</span>
                <span className="text-[10px] font-mono text-[#155EEF]">{meta.kind}</span>
              </div>
              <p className="text-[11px] text-[#667085] mt-1">{meta.modeNote}</p>
            </div>
          ))}
        </div>
      </section>
      {/* V3.9 Owner Setup Wizard (Zero Secret Values Exposed) */}
      <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
            Owner Setup Wizard — Phân loại biến môi trường (V3.9.8 · REQUIRED_NOW / OPTIONAL_NOW / SANDBOX_ONLY / COMMERCIAL_ONLY)
          </h2>
          <p className="text-[11px] text-[#667085] mt-0.5">
            Không bao giờ in hoặc yêu cầu dán giá trị bí mật trên giao diện. payOS LIVE yêu cầu đủ 4 biến gồm <span className="font-mono">PAYOS_MERCHANT_ACCOUNT_NUMBER</span> (không dùng fallback).
          </p>
        </div>
        <table className="w-full text-xs border-collapse min-w-[640px]">
          <thead>
            <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
              <th className="p-3">Biến môi trường</th>
              <th className="p-3">Nhóm ưu tiên</th>
              <th className="p-3">Mục đích</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {OWNER_ENV_REQUIREMENTS_V39.map((req) => (
              <tr key={req.key}>
                <td className="p-3 font-mono font-semibold text-[#081B33] dark:text-white">{req.key}</td>
                <td className="p-3">
                  <span
                    className={`font-mono font-semibold ${
                      req.tier === 'REQUIRED_NOW'
                        ? 'text-[#DC2626]'
                        : req.tier === 'OPTIONAL_NOW'
                          ? 'text-[#155EEF]'
                          : 'text-[#667085]'
                    }`}
                  >
                    {req.tier}
                  </span>
                </td>
                <td className="p-3 text-[#475467] dark:text-slate-300">{req.purpose}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Mega 17: 10-Step Vietnamese Owner Setup Checklist (Read-only, Zero Secrets) */}
      <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
            Hướng dẫn 10 bước Owner Setup (Pre-Commercial → Pilot Live Acceptance)
          </h2>
          <p className="text-[11px] text-[#667085] mt-0.5">
            Project: <span className="font-mono">lucky-etching-j3zd3</span> · Named DB: <span className="font-mono">ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3</span>. Tuyệt đối không dán private key lên frontend.
          </p>
        </div>
        <ol className="divide-y divide-[#E4E7EC] dark:divide-slate-800 text-xs">
          {[
            ['1', 'Kiểm tra project Firebase hiện tại', 'Mở Firebase Console và xác nhận đúng project lucky-etching-j3zd3 cùng database ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3.'],
            ['2', 'Cấu hình biến môi trường Vercel', 'Dựa trên .env.example, đặt APP_ENV=production, BUSINESS_MODE=precommercial, REAL_PAYOUT_ENABLED=false, AUTO_SETTLEMENT_ENABLED=false, SESSION_SECRET và ORDER_RECEIPT_SECRET trên Vercel.'],
            ['3', 'Cấp Firebase Admin credentials (Server-only)', 'Tạo Service Account với quyền tối thiểu cho Firestore rồi cấu hình FIREBASE_SERVICE_ACCOUNT_JSON (hoặc 4 biến tách) trực tiếp trong Vercel Environment Variables.'],
            ['4', 'Chạy kiểm thử Firestore Rules trên Emulator', 'Cài Java + chạy Firebase Emulator với firebase.json để kiểm tra toàn bộ quyền đọc/ghi và cách ly tenant trước khi deploy rules live.'],
            ['5', 'Deploy Firestore Rules & Indexes', 'Sau khi Emulator pass 100%, chủ sở hữu tự deploy firestore.rules và database/firestore.indexes.json lên project lucky-etching-j3zd3.'],
            ['6', 'Xác minh /api/health & read/write thật', 'Kiểm tra GET /api/health?probe=db trên nexoone.asia và nexo-one-drab.vercel.app; xác nhận readVerified và writeVerified không còn ở trạng thái CONFIGURED_NOT_VERIFIED.'],
            ['7', 'Dọn asset tạm trong Git (nếu còn tracked)', 'Chạy git ls-files public/assets/aistudio trên máy local; nếu có kết quả thì chạy git rm -r --cached public/assets/aistudio và push lại.'],
            ['8', 'Cập nhật Hotline/Email chính thức & Dry-run Master Data', 'Thay các giá trị placeholder tại Admin > CMS và chạy dry-run kiểm tra Master Data trước khi nhập SKU thực tế.'],
            ['9', 'Phê duyệt giá & xuất bản Solution Packages vào DB', 'Tạo và duyệt Pricing Rules + Solution Packages thật trong Firestore (không dùng giá demo hoặc fallback tĩnh).'],
            ['10', 'Giữ khóa an toàn & nghiệm thu Pilot nội bộ', 'Duy trì noindex, nofollow, tắt thanh toán/payout thật, test đơn nội bộ có gắn cờ pilot và xác nhận loại trừ khỏi doanh thu thương mại trước khi mở pilot.'],
          ].map(([step, title, detail]) => (
            <li key={step} className="p-3.5 flex items-start gap-3">
              <span className="w-6 h-6 shrink-0 rounded-full bg-[#EFF4FF] dark:bg-slate-800 text-[#155EEF] font-mono font-bold text-[11px] flex items-center justify-center">
                {step}
              </span>
              <div>
                <p className="font-semibold text-[#101828] dark:text-white">{title}</p>
                <p className="text-[11px] text-[#667085] mt-0.5">{detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
};
