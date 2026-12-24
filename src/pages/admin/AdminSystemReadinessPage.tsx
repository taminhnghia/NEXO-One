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

interface HealthResponse {
  ok: boolean;
  version?: string;
  databaseState?: string;
  databaseMeta?: {
    projectId?: string | null;
    databaseId?: string;
    expectedDatabaseId?: string;
    credentialSource?: string;
    canVerifyIdTokens?: boolean;
    canAccessFirestoreServerSide?: boolean;
    readVerified?: boolean;
    writeVerified?: boolean;
    projectMismatchWarning?: string | null;
    databaseMismatchWarning?: string | null;
    invalidJsonWarning?: string | null;
    invalidPrivateKeyWarning?: string | null;
  };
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
  const [health, setHealth] = useState<HealthResponse | null>(null);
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
      if (healthRes.ok) {
        setHealth((await healthRes.json()) as HealthResponse);
      } else {
        setHealth(null);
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
            <ShieldCheck className="w-4 h-4" /> Production Readiness Center V3.9.9 · Final Prompt 23 (Freeze)
          </p>
          <h1 className="text-2xl font-bold text-[#081B33] dark:text-white mt-1">
            Trung tâm Kiểm tra Sẵn sàng V3.9.9 (6 nhóm A–F · Checklist A–K)
          </h1>
          <p className="text-xs text-[#667085] mt-1">
            Trạng thái nghiệm thu: <strong>{health?.databaseState === 'READ_VERIFIED' ? 'DB_READ_VERIFIED — PENDING_LIVE_UAT' : 'IMPLEMENTED - BLOCKED_OWNER_ACTION'}</strong>. CI &amp; Emulator (G12/G15): <strong>PASSED</strong> (Run <span className="font-mono">51568846413</span> · Job <span className="font-mono">159382227500</span> · 301/301). DB state: <span className="font-mono font-semibold">{health?.databaseState || 'NOT_CONFIGURED'}</span>.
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
            {config?.version || 'V3.9.9'} · {config?.businessMode || 'precommercial'}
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
            Owner Payment Setup Center (V3.9.9 · {OWNER_PAYMENT_SETUP_STEPS_VI.length} bước tiếng Việt)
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
            Owner Setup Wizard — Phân loại biến môi trường (V3.9.9 · REQUIRED_NOW / OPTIONAL_NOW / SANDBOX_ONLY / COMMERCIAL_ONLY)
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

      {/* Mega 22/23: Unified 18-Step Vietnamese Owner Setup Wizard (Read-only, Zero Secrets) */}
      <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
            Owner Setup Wizard (18 bước thống nhất · V3.9.9 Pre-Commercial → Commercial)
          </h2>
          <p className="text-[11px] text-[#667085] mt-0.5">
            Project: <span className="font-mono">lucky-etching-j3zd3</span> · Named DB: <span className="font-mono">ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3</span>. Không bao giờ hiển thị giá trị bí mật hoặc bật thanh toán thật từ client.
          </p>
        </div>
        {(health?.databaseMeta?.databaseMismatchWarning ||
          health?.databaseMeta?.invalidJsonWarning ||
          health?.databaseMeta?.invalidPrivateKeyWarning) && (
          <div className="m-4 p-3 rounded-md border border-red-200 bg-red-50 text-xs text-[#DC2626] space-y-1">
            {health.databaseMeta.databaseMismatchWarning && <p>{health.databaseMeta.databaseMismatchWarning}</p>}
            {health.databaseMeta.invalidJsonWarning && <p>{health.databaseMeta.invalidJsonWarning}</p>}
            {health.databaseMeta.invalidPrivateKeyWarning && <p>{health.databaseMeta.invalidPrivateKeyWarning}</p>}
          </div>
        )}
        <table className="w-full text-xs border-collapse min-w-[820px]">
          <thead>
            <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
              <th className="p-3">Bước</th>
              <th className="p-3">Hạng mục</th>
              <th className="p-3">Trạng thái</th>
              <th className="p-3">Hành động & Cách xác minh</th>
              <th className="p-3">Lý do chặn / Phụ thuộc</th>
              <th className="p-3">Kiểm tra gần nhất</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {[
              ['01', 'Vercel deployment', 'NOT_VERIFIED', 'Vercel commit status SUCCESS; cần nghiệm thu chức năng trực tiếp trên URL deploy.', 'Phân biệt deploy thành công với UAT live (G17)', 'https://vercel.com/dashboard'],
              ['02', 'Official domain & SSL', 'NOT_VERIFIED', 'Kiểm tra HTTPS hợp lệ, redirect www & refresh deep-link trên nexoone.asia.', 'Phụ thuộc kiểm thử trực tiếp (G17)', 'https://nexoone.asia'],
              ['03', 'Firebase Admin', config?.integrations?.firebaseAdminServer === 'configured' ? 'CONFIGURED_NOT_VERIFIED' : 'BLOCKED_OWNER_ACTION', 'Thiết lập FIREBASE_SERVICE_ACCOUNT_JSON trên Vercel (hoặc split vars).', 'Thiếu credential Admin SDK trong runtime (G16)', 'https://console.firebase.google.com/project/lucky-etching-j3zd3/settings/serviceaccounts/adminsdk'],
              ['04', 'Named database', health?.databaseState === 'DATABASE_MISMATCH' ? 'DATABASE_MISMATCH' : health?.databaseState === 'READ_VERIFIED' ? 'READ_VERIFIED' : 'CONFIGURED_NOT_VERIFIED', 'Xác nhận DB ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3.', 'Chưa verify live DB trực tiếp (G16)', 'https://console.firebase.google.com/project/lucky-etching-j3zd3/firestore'],
              ['05', 'Database read verification', health?.databaseState === 'READ_VERIFIED' ? 'READ_VERIFIED' : 'BLOCKED_OWNER_ACTION', 'Gọi GET /api/health?probe=db sau khi cấp Admin SDK.', 'Chờ bước 03 (G16)', 'https://nexoone.asia/api/health?probe=db'],
              ['06', 'Authorized diagnostic write', 'NOT_RUN', 'Chạy create/read/delete cô lập trên collection chẩn đoán (sau khi owner duyệt).', 'Không ghi vào collection thương mại', 'https://console.firebase.google.com/project/lucky-etching-j3zd3/firestore'],
              ['07', 'Firestore Emulator (G15)', 'PASSED', 'CI Run 51568846413 · Job 159382227500: 13/13 rules tests passed (exit 0).', 'Chỉ xác minh trên Emulator, chưa deploy live rules', 'https://github.com/taminhnghia/NEXO-One/actions'],
              ['08', 'Rules & indexes approval', 'BLOCKED_OWNER_ACTION', 'Review DRAFT_firestore.rules & database/firestore.indexes.json trước khi deploy.', 'Chưa deploy rules/indexes lên live DB', 'https://console.firebase.google.com/project/lucky-etching-j3zd3/firestore/rules'],
              ['09', 'Authentication domains', 'NOT_VERIFIED', 'Thêm nexoone.asia & nexo-one-drab.vercel.app vào Auth Authorized Domains.', 'Cần chủ sở hữu kiểm tra trên Console', 'https://console.firebase.google.com/project/lucky-etching-j3zd3/authentication/settings'],
              ['10', 'Session & receipt secrets', config?.integrations?.sessionSigning === 'configured' ? 'CONFIGURED_NOT_VERIFIED' : 'BLOCKED_OWNER_ACTION', 'Đặt SESSION_SECRET, ORDER_RECEIPT_SECRET, WEBHOOK_SIGNING_SECRET trên Vercel.', 'Khóa ký chỉ lưu server-side trên Vercel', 'https://vercel.com/dashboard'],
              ['11', 'Approved master data', 'NOT_VERIFIED', 'Chạy import dry-run & duyệt SKU/giá trước khi publish.', 'Không tự seed dữ liệu thương mại giả', 'https://nexoone.asia/admin/master-data'],
              ['12', 'Merchant registration', 'BLOCKED_OWNER_ACTION', 'Hoàn tất KYC doanh nghiệp với payOS / ngân hàng.', 'Chờ phê duyệt pháp lý thương mại (G18)', 'https://my.payos.vn'],
              ['13', 'Merchant configuration', config?.integrations?.payos === 'configured' ? 'CONFIGURED_NOT_VERIFIED' : 'BLOCKED_OWNER_ACTION', 'Đặt đủ 4 biến PAYOS_* gồm PAYOS_MERCHANT_ACCOUNT_NUMBER.', 'Không chấp nhận fallback COMPANY_BANK_ACCOUNT', 'https://vercel.com/dashboard'],
              ['14', 'Webhook registration', 'NOT_RUN', 'Đăng ký /api/ops?action=payment_webhook&provider=payos trên payOS.', 'Chờ bước 12–13', 'https://my.payos.vn'],
              ['15', 'Payment provider acceptance', 'NOT_RUN', 'Test probe + giao dịch thật giá trị nhỏ có chủ sở hữu duyệt.', 'Giữ PAYMENT_ENABLED=false cho tới khi pass', 'https://nexoone.asia/admin/finance'],
              ['16', 'Business workflow UAT', 'NOT_VERIFIED', 'Nghiệm thu J01–J15 & A01–A15 trực tiếp trên URL deploy thật.', 'Unit/mock passed; live browser UAT chưa chạy', 'https://nexoone.asia/admin/readiness'],
              ['17', 'Pilot approval', 'BLOCKED_OWNER_ACTION', 'Ký duyệt PRECOMMERCIAL_PILOT_READY sau khi G16 & G17 đạt.', 'Phụ thuộc G16 & G17', 'https://nexoone.asia/admin/readiness'],
              ['18', 'Commercial approval', 'BLOCKED_OWNER_ACTION', 'Duyệt VAT, pháp lý, chính sách hoàn tiền & G18 rồi mới mở live.', 'Khóa cứng LIVE_PAYMENT_ENABLED=false', 'https://nexoone.asia/admin/finance'],
            ].map(([step, label, st, action, blocker, href]) => (
              <tr key={step} className="align-top">
                <td className="p-3 font-mono font-bold text-[#155EEF] whitespace-nowrap">STEP {step}</td>
                <td className="p-3 font-semibold text-[#101828] dark:text-white whitespace-nowrap">{label}</td>
                <td className={`p-3 font-mono text-[11px] font-semibold whitespace-nowrap ${st === 'PASSED' || st === 'READ_VERIFIED' ? 'text-[#16A34A]' : st === 'DATABASE_MISMATCH' ? 'text-[#DC2626]' : st === 'BLOCKED_OWNER_ACTION' ? 'text-[#D97706]' : 'text-[#475467]'}`}>{st}</td>
                <td className="p-3 text-[#475467] dark:text-slate-300">
                  <p>{action}</p>
                  <a href={href} target="_blank" rel="noopener noreferrer" className="text-[11px] text-[#155EEF] underline">
                    Mở trang quản trị →
                  </a>
                </td>
                <td className="p-3 text-[#667085]">{blocker}</td>
                <td className="p-3 font-mono text-[11px] text-[#667085] whitespace-nowrap">
                  {config?.checkedAt ? config.checkedAt.slice(0, 10) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Prompt 23 §06: Unified Configuration Checklist A–K (Zero Secrets Stored or Displayed) */}
      <section className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg overflow-x-auto">
        <div className="p-4 border-b border-[#E4E7EC] dark:border-slate-800">
          <h2 className="text-sm font-bold text-[#081B33] dark:text-white">
            Checklist Cấu hình Chủ sở hữu (A–K · Zero Secret Values)
          </h2>
          <p className="text-[11px] text-[#667085] mt-0.5">
            Tất cả giá trị bí mật chỉ cấu hình trên Vercel Environment Variables / Provider Console; tuyệt đối không nhập hoặc lưu trên trình duyệt.
          </p>
        </div>
        <table className="w-full text-xs border-collapse min-w-[920px]">
          <thead>
            <tr className="bg-[#F7F9FC] dark:bg-slate-800/60 border-b border-[#E4E7EC] dark:border-slate-700 text-left">
              <th className="p-3">Mục</th>
              <th className="p-3">Mức độ</th>
              <th className="p-3">Biến môi trường</th>
              <th className="p-3">Hướng dẫn &amp; Cách xác minh</th>
              <th className="p-3">Trạng thái</th>
              <th className="p-3">Hành động còn thiếu</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC] dark:divide-slate-800">
            {[
              ['A. Firebase Admin', 'Required', 'FIREBASE_SERVICE_ACCOUNT_JSON (hoặc PROJECT_ID, CLIENT_EMAIL, PRIVATE_KEY)', 'Cấp IAM tối thiểu (roles/datastore.user) và thêm vào Vercel Production. Xác minh: GET /api/health?probe=db.', config?.integrations?.firebaseAdminServer === 'configured' ? 'CONFIGURED_NOT_VERIFIED' : 'BLOCKED_OWNER_ACTION', 'Thêm credential Admin SDK lên Vercel & redeploy.', 'https://console.firebase.google.com/project/lucky-etching-j3zd3/settings/serviceaccounts/adminsdk'],
              ['B. Firebase Authentication', 'Required', '(Client SDK config sẵn)', 'Bật Google Sign-In & thêm domain nexoone.asia, www.nexoone.asia, nexo-one-drab.vercel.app. Xác minh: đăng nhập thử trên live URL.', 'NOT_VERIFIED', 'Xác nhận Authorized Domains trên Firebase Console.', 'https://console.firebase.google.com/project/lucky-etching-j3zd3/authentication/settings'],
              ['C. Named Firestore Database', 'Required', 'FIREBASE_DATABASE_ID', 'Đặt đúng ai-studio-nexoone-ac2a666b-ec39-4955-b444-a47733b4e1d3. Sai tên DB sẽ báo DATABASE_MISMATCH trên /api/health.', health?.databaseState === 'READ_VERIFIED' ? 'READ_VERIFIED' : health?.databaseState === 'DATABASE_MISMATCH' ? 'DATABASE_MISMATCH' : 'BLOCKED_OWNER_ACTION', 'Đặt FIREBASE_DATABASE_ID đúng tên & kiểm tra probe=db.', 'https://console.firebase.google.com/project/lucky-etching-j3zd3/firestore'],
              ['D. Firestore Rules & Indexes', 'Required', '(firebase.json · DRAFT_firestore.rules · database/firestore.indexes.json)', 'Emulator CI đã PASS 13/13 (Run 51568846413). Sao lưu rules live, rà soát diff rồi mới deploy thủ công khi có duyệt.', 'PASSED (Emulator) / BLOCKED_OWNER_ACTION (Live)', 'Chủ sở hữu duyệt kế hoạch deploy rules & indexes live.', 'https://console.firebase.google.com/project/lucky-etching-j3zd3/firestore/rules'],
              ['E. Session & Receipt Secrets', 'Required', 'SESSION_SECRET, ORDER_RECEIPT_SECRET', 'Tạo chuỗi ngẫu nhiên (openssl rand -hex 32) và đặt trên Vercel Production. Xác minh: /api/config/public báo sessionSigning: configured.', config?.integrations?.sessionSigning === 'configured' ? 'CONFIGURED_NOT_VERIFIED' : 'BLOCKED_OWNER_ACTION', 'Thiết lập 2 khóa ký server-side trên Vercel.', 'https://vercel.com/dashboard'],
              ['F. Official Domain Config', 'Required', 'OFFICIAL_SITE_URL, APP_URL, VERCEL_FALLBACK_URL', 'Kiểm tra HTTPS/SSL, redirect www -> apex, refresh deep-link & meta noindex trên nexoone.asia.', 'NOT_VERIFIED', 'Nghiệm thu trực tiếp domain live (G17).', 'https://nexoone.asia'],
              ['G. Vercel Environment', 'Required', 'APP_ENV, BUSINESS_MODE, 6 payment flags (=false)', 'Giữ nguyên Bun 1.4.5/bun.lock, <=12 API files, toàn bộ cờ thanh toán = false. Commit status CI/Vercel: SUCCESS.', 'NOT_VERIFIED', 'Hoàn tất UAT J01–J15 & A01–A15 trên URL deploy.', 'https://vercel.com/dashboard'],
              ['H. PayOS Merchant Config', 'Optional (Commercial)', 'PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY, PAYOS_MERCHANT_ACCOUNT_NUMBER, WEBHOOK_SIGNING_SECRET', 'Hoàn tất KYC tại payOS, đặt đủ 4 biến + đăng ký webhook /api/ops?action=payment_webhook&provider=payos. Không dùng fallback.', config?.integrations?.payos === 'configured' ? 'CONFIGURED_NOT_VERIFIED' : 'BLOCKED_OWNER_ACTION', 'Hoàn tất KYC & cấu hình đủ 4 biến (G18).', 'https://payos.vn/docs/api/'],
              ['I. Company Bank Account', 'Optional (Commercial)', 'COMPANY_BANK_ACCOUNT, VIETQR_BANK_BIN, VIETQR_ACCOUNT_NAME', 'Chỉ dùng cho chuyển khoản thủ công & đối soát maker-checker (không tự ghi nhận đã thanh toán).', config?.integrations?.bankTransferManual === 'configured' ? 'CONFIGURED_NOT_VERIFIED' : 'BLOCKED_OWNER_ACTION', 'Nhập tài khoản công ty chính thức khi mở thương mại.', 'https://vercel.com/dashboard'],
              ['J. Email Service Config', 'Optional', 'EMAIL_PROVIDER_API_KEY, EMAIL_FROM', 'Cấu hình Resend/SendGrid/SMTP kèm bản ghi SPF/DKIM để gửi xác nhận đơn hàng.', config?.integrations?.emailProvider === 'configured' ? 'CONFIGURED_NOT_VERIFIED' : 'NOT_CONFIGURED', 'Thiết lập nhà cung cấp email giao dịch.', 'https://vercel.com/dashboard'],
              ['K. Commercial Approval', 'Commercial Only', 'BUSINESS_MODE=commercial (CHỈ KHI DUYỆT)', 'Khóa cứng precommercial, noindex & tất cả payment flags = false cho tới khi G16–G18, VAT & pháp lý hoàn tất.', 'BLOCKED_OWNER_ACTION', 'Chờ phê duyệt bằng văn bản của chủ sở hữu.', 'https://nexoone.asia/admin/finance'],
            ].map(([name, req, envs, guide, st, missing, href]) => (
              <tr key={name} className="align-top">
                <td className="p-3 font-semibold text-[#101828] dark:text-white whitespace-nowrap">{name}</td>
                <td className="p-3 whitespace-nowrap font-mono text-[11px] text-[#475467]">{req}</td>
                <td className="p-3 font-mono text-[11px] text-[#081B33] dark:text-slate-200 max-w-[260px] break-words">{envs}</td>
                <td className="p-3 text-[#475467] dark:text-slate-300">
                  <p>{guide}</p>
                  <a href={href} target="_blank" rel="noopener noreferrer" className="text-[11px] text-[#155EEF] underline">
                    Mở console / tài liệu →
                  </a>
                </td>
                <td className={`p-3 font-mono text-[11px] font-semibold whitespace-nowrap ${st.includes('PASSED') || st === 'READ_VERIFIED' ? 'text-[#16A34A]' : st.includes('MISMATCH') ? 'text-[#DC2626]' : st.includes('BLOCKED') ? 'text-[#D97706]' : 'text-[#475467]'}`}>{st}</td>
                <td className="p-3 text-[#667085]">{missing}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
};
