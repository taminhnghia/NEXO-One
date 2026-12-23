import React, { lazy, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import {
  Activity,
  Award,
  Briefcase,
  Building2,
  ClipboardList,
  Cloud,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Globe,
  HardDrive,
  Headphones,
  KeyRound,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  Mail,
  Megaphone,
  Package,
  Plug,
  RefreshCw,
  ShoppingBag,
  Tag,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ToastContainer } from './components/common/ToastContainer';
import { DemoRoleSwitcher } from './components/common/DemoRoleSwitcher';
import { AuthProvider } from './contexts/AuthContext';
import { PublicLayout } from './layouts/PublicLayout';
import { PortalLayout, type PortalNavItem } from './layouts/PortalLayout';
import { useNexoStore } from './stores/useNexoStore';
import { applySeoRobotsPolicy, CLIENT_ENV } from './config/env';

// Keep HomePage eager for instant LCP; lazy-load all secondary route modules.
import { HomePage } from './pages/public/HomePage';

function lazyNamed<T extends Record<K, React.ComponentType<any>>, K extends keyof T>(
  loader: () => Promise<T>,
  key: K
): React.LazyExoticComponent<T[K]> {
  return lazy(async () => {
    const mod = await loader();
    return { default: mod[key] };
  });
}

// Public Pages (lazy-loaded)
const ServicesPage = lazyNamed(() => import('./pages/public/ServicesPage'), 'ServicesPage');
const ServiceDetailPage = lazyNamed(() => import('./pages/public/ServiceDetailPage'), 'ServiceDetailPage');
const DomainSearchPage = lazyNamed(() => import('./pages/public/DomainSearchPage'), 'DomainSearchPage');
const QuickRegisterPage = lazyNamed(() => import('./pages/public/QuickRegisterPage'), 'QuickRegisterPage');
const ComparePage = lazyNamed(() => import('./pages/public/PricingComparePage'), 'ComparePage');
const PricingPage = lazyNamed(() => import('./pages/public/PricingComparePage'), 'PricingPage');
const EcosystemPage = lazyNamed(() => import('./pages/public/EcosystemIndustriesPages'), 'EcosystemPage');
const IndustriesPage = lazyNamed(() => import('./pages/public/EcosystemIndustriesPages'), 'IndustriesPage');
const IndustryDetailPage = lazyNamed(() => import('./pages/public/EcosystemIndustriesPages'), 'IndustryDetailPage');
const SolutionsPage = lazyNamed(() => import('./pages/public/EcosystemIndustriesPages'), 'SolutionsPage');
const EcosystemDetailPage = lazyNamed(() => import('./pages/public/IntegrationRegistryPage'), 'EcosystemDetailPage');
const IntegrationRegistryPage = lazyNamed(() => import('./pages/public/IntegrationRegistryPage'), 'IntegrationRegistryPage');
const ReferralRedirectPage = lazyNamed(() => import('./pages/public/ReferralRedirectPage'), 'ReferralRedirectPage');
const AiAdvisorPage = lazyNamed(() => import('./pages/public/AiAdvisorPage'), 'AiAdvisorPage');
const SolutionBuilderPage = lazyNamed(() => import('./pages/public/SolutionBuilderPage'), 'SolutionBuilderPage');
const MarketplaceDetailPage = lazyNamed(() => import('./pages/public/MarketplacePages'), 'MarketplaceDetailPage');
const MarketplacePage = lazyNamed(() => import('./pages/public/MarketplacePages'), 'MarketplacePage');
const CartPage = lazyNamed(() => import('./pages/public/CartCheckoutPages'), 'CartPage');
const CheckoutPage = lazyNamed(() => import('./pages/public/CartCheckoutPages'), 'CheckoutPage');
const OrderSuccessPage = lazyNamed(() => import('./pages/public/CartCheckoutPages'), 'OrderSuccessPage');
const PaymentPendingPage = lazyNamed(() => import('./pages/public/PaymentResultPages'), 'PaymentPendingPage');
const PaymentSuccessPage = lazyNamed(() => import('./pages/public/PaymentResultPages'), 'PaymentSuccessPage');
const PaymentFailedPage = lazyNamed(() => import('./pages/public/PaymentResultPages'), 'PaymentFailedPage');
const PaymentCancelledPage = lazyNamed(() => import('./pages/public/PaymentResultPages'), 'PaymentCancelledPage');
const PaymentExpiredPage = lazyNamed(() => import('./pages/public/PaymentResultPages'), 'PaymentExpiredPage');
const QuoteRequestPage = lazyNamed(() => import('./pages/public/CartCheckoutPages'), 'QuoteRequestPage');
const AuthDemoPage = lazyNamed(() => import('./pages/public/ResourcesSupportPages'), 'AuthDemoPage');
const BlogDetailPage = lazyNamed(() => import('./pages/public/ResourcesSupportPages'), 'BlogDetailPage');
const BlogPage = lazyNamed(() => import('./pages/public/ResourcesSupportPages'), 'BlogPage');
const ContactPage = lazyNamed(() => import('./pages/public/ResourcesSupportPages'), 'ContactPage');
const DevelopersPage = lazyNamed(() => import('./pages/public/ResourcesSupportPages'), 'DevelopersPage');
const KnowledgeBasePage = lazyNamed(() => import('./pages/public/ResourcesSupportPages'), 'KnowledgeBasePage');
const PartnersPublicPage = lazyNamed(() => import('./pages/public/ResourcesSupportPages'), 'PartnersPublicPage');
const PortfolioPage = lazyNamed(() => import('./pages/public/ResourcesSupportPages'), 'PortfolioPage');
const PromotionsPage = lazyNamed(() => import('./pages/public/ResourcesSupportPages'), 'PromotionsPage');
const SimpleInfoPage = lazyNamed(() => import('./pages/public/ResourcesSupportPages'), 'SimpleInfoPage');
const StatusPage = lazyNamed(() => import('./pages/public/ResourcesSupportPages'), 'StatusPage');
const SupportCenterPage = lazyNamed(() => import('./pages/public/ResourcesSupportPages'), 'SupportCenterPage');
const ToolDetailPage = lazyNamed(() => import('./pages/public/ToolsPages'), 'ToolDetailPage');
const ToolsCenterPage = lazyNamed(() => import('./pages/public/ToolsPages'), 'ToolsCenterPage');

// Customer Portal (lazy-loaded)
const CustomerAssetsPage = lazyNamed(() => import('./pages/customer/CustomerPortalPages'), 'CustomerAssetsPage');
const CustomerDashboardPage = lazyNamed(() => import('./pages/customer/CustomerPortalPages'), 'CustomerDashboardPage');
const CustomerDownloadsPage = lazyNamed(() => import('./pages/customer/CustomerPortalPages'), 'CustomerDownloadsPage');
const CustomerOrdersPage = lazyNamed(() => import('./pages/customer/CustomerPortalPages'), 'CustomerOrdersPage');
const CustomerSubscriptionsPage = lazyNamed(() => import('./pages/customer/CustomerPortalPages'), 'CustomerSubscriptionsPage');
const CustomerMarketingPage = lazyNamed(() => import('./pages/customer/CustomerOpsPages'), 'CustomerMarketingPage');
const CustomerProjectsPage = lazyNamed(() => import('./pages/customer/CustomerOpsPages'), 'CustomerProjectsPage');
const CustomerQuotationsPage = lazyNamed(() => import('./pages/customer/CustomerOpsPages'), 'CustomerQuotationsPage');
const CustomerTicketsPage = lazyNamed(() => import('./pages/customer/CustomerOpsPages'), 'CustomerTicketsPage');
const CustomerRenewalCenterPage = lazyNamed(() => import('./pages/customer/CustomerRenewalCenterPage'), 'CustomerRenewalCenterPage');
const CustomerBillingCenterPage = lazyNamed(() => import('./pages/customer/CustomerBillingCenterPage'), 'CustomerBillingCenterPage');

// Partner Portal & Public Partner Center (lazy-loaded)
const PartnerJobsAndWorkOrdersPage = lazyNamed(() => import('./pages/partner/PartnerNetworkPortalPages'), 'PartnerJobsAndWorkOrdersPage');
const PartnerLeadsPage = lazyNamed(() => import('./pages/partner/PartnerNetworkPortalPages'), 'PartnerLeadsPage');
const PartnerOverviewV11Page = lazyNamed(() => import('./pages/partner/PartnerNetworkPortalPages'), 'PartnerOverviewV11Page');
const PartnerStoreAndTeamPage = lazyNamed(() => import('./pages/partner/PartnerNetworkPortalPages'), 'PartnerStoreAndTeamPage');
const PartnerWalletV11Page = lazyNamed(() => import('./pages/partner/PartnerNetworkPortalPages'), 'PartnerWalletV11Page');
const PartnerCenterPublicPage = lazyNamed(() => import('./pages/partner/PartnerPublicCenterPages'), 'PartnerCenterPublicPage');
const PartnerMiniStorePublicPage = lazyNamed(() => import('./pages/partner/PartnerPublicCenterPages'), 'PartnerMiniStorePublicPage');
const PartnerPublicDetailPage = lazyNamed(() => import('./pages/partner/PartnerPublicCenterPages'), 'PartnerPublicDetailPage');
const PartnerRegisterWizardPage = lazyNamed(() => import('./pages/partner/PartnerPublicCenterPages'), 'PartnerRegisterWizardPage');
const ServicePartnerDirectoryPage = lazyNamed(() => import('./pages/partner/PartnerPublicCenterPages'), 'ServicePartnerDirectoryPage');
const PartnerWebsiteBuilderPage = lazyNamed(() => import('./pages/partner/PartnerWebsiteBuilderPage'), 'PartnerWebsiteBuilderPage');

// Employee Workspace (lazy-loaded)
const WorkspaceCrmPage = lazyNamed(() => import('./pages/workspace/WorkspacePages'), 'WorkspaceCrmPage');
const WorkspaceDashboardPage = lazyNamed(() => import('./pages/workspace/WorkspacePages'), 'WorkspaceDashboardPage');
const WorkspaceMarketingPage = lazyNamed(() => import('./pages/workspace/WorkspacePages'), 'WorkspaceMarketingPage');
const WorkspaceTasksPage = lazyNamed(() => import('./pages/workspace/WorkspacePages'), 'WorkspaceTasksPage');
const WorkspaceTicketsPage = lazyNamed(() => import('./pages/workspace/WorkspacePages'), 'WorkspaceTicketsPage');

// Admin & Super Admin (lazy-loaded)
const AdminCustomer360Page = lazyNamed(() => import('./pages/admin/AdminCustomer360Page'), 'AdminCustomer360Page');
const AdminExecutiveDashboard = lazyNamed(() => import('./pages/admin/AdminExecutivePages'), 'AdminExecutiveDashboard');
const AdminOrdersPage = lazyNamed(() => import('./pages/admin/AdminExecutivePages'), 'AdminOrdersPage');
const AdminPartnersPage = lazyNamed(() => import('./pages/admin/AdminExecutivePages'), 'AdminPartnersPage');
const AdminCatalogPage = lazyNamed(() => import('./pages/admin/AdminCatalogCmsPages'), 'AdminCatalogPage');
const AdminCmsBuilderPage = lazyNamed(() => import('./pages/admin/AdminCatalogCmsPages'), 'AdminCmsBuilderPage');
const AdminIntegrationsPage = lazyNamed(() => import('./pages/admin/AdminCatalogCmsPages'), 'AdminIntegrationsPage');
const AdminSystemDemoPage = lazyNamed(() => import('./pages/admin/AdminCatalogCmsPages'), 'AdminSystemDemoPage');
const AdminContentPage = lazyNamed(() => import('./pages/admin/AdminDirectoryPages'), 'AdminContentPage');
const AdminCouponsPage = lazyNamed(() => import('./pages/admin/AdminDirectoryPages'), 'AdminCouponsPage');
const AdminCustomersPage = lazyNamed(() => import('./pages/admin/AdminDirectoryPages'), 'AdminCustomersPage');
const CustomerOrganizationPage = lazyNamed(() => import('./pages/admin/AdminDirectoryPages'), 'CustomerOrganizationPage');
const AdminCommissionRulesPage = lazyNamed(() => import('./pages/admin/AdminPartnerNetworkPages'), 'AdminCommissionRulesPage');
const AdminPartnerApplicationsPage = lazyNamed(() => import('./pages/admin/AdminPartnerNetworkPages'), 'AdminPartnerApplicationsPage');
const AdminPartnerDashboardPage = lazyNamed(() => import('./pages/admin/AdminPartnerNetworkPages'), 'AdminPartnerDashboardPage');
const AdminServiceNetworkPage = lazyNamed(() => import('./pages/admin/AdminPartnerNetworkPages'), 'AdminServiceNetworkPage');
const AdminSuppliersProfitabilityPage = lazyNamed(() => import('./pages/admin/AdminPartnerNetworkPages'), 'AdminSuppliersProfitabilityPage');
const AdminMarketplaceApprovalsPage = lazyNamed(() => import('./pages/admin/AdminV12MasterDataPages'), 'AdminMarketplaceApprovalsPage');
const AdminMarketplaceFeesPage = lazyNamed(() => import('./pages/admin/AdminV12MasterDataPages'), 'AdminMarketplaceFeesPage');
const AdminMarketplaceListingsPage = lazyNamed(() => import('./pages/admin/AdminV12MasterDataPages'), 'AdminMarketplaceListingsPage');
const AdminMarketplaceOrdersPage = lazyNamed(() => import('./pages/admin/AdminV12MasterDataPages'), 'AdminMarketplaceOrdersPage');
const AdminMasterDataPage = lazyNamed(() => import('./pages/admin/AdminV12MasterDataPages'), 'AdminMasterDataPage');
const AdminSystemReadinessPage = lazyNamed(() => import('./pages/admin/AdminSystemReadinessPage'), 'AdminSystemReadinessPage');
const AdminAutomationCenterPage = lazyNamed(() => import('./pages/admin/AdminAutomationCenterPage'), 'AdminAutomationCenterPage');
const AdminDataQualityPage = lazyNamed(() => import('./pages/admin/AdminDataQualityPage'), 'AdminDataQualityPage');
const AdminFinanceCenterPage = lazyNamed(() => import('./pages/admin/AdminFinanceCenterPage'), 'AdminFinanceCenterPage');

// Commercial Storefronts, Solutions & Marketplace (lazy-loaded)
const DomainBulkSearchPage = lazyNamed(() => import('./pages/public/DomainCenterPages'), 'DomainBulkSearchPage');
const DomainExtensionDetailPage = lazyNamed(() => import('./pages/public/DomainCenterPages'), 'DomainExtensionDetailPage');
const DomainExtensionsDirectoryPage = lazyNamed(() => import('./pages/public/DomainCenterPages'), 'DomainExtensionsDirectoryPage');
const DomainLandingPage = lazyNamed(() => import('./pages/public/DomainCenterPages'), 'DomainLandingPage');
const DomainPricingPage = lazyNamed(() => import('./pages/public/DomainCenterPages'), 'DomainPricingPage');
const DomainRenewalInfoPage = lazyNamed(() => import('./pages/public/DomainCenterPages'), 'DomainRenewalInfoPage');
const DomainTransferPage = lazyNamed(() => import('./pages/public/DomainCenterPages'), 'DomainTransferPage');
const CloudConfiguratorPage = lazyNamed(() => import('./pages/public/CloudHostingEmailPages'), 'CloudConfiguratorPage');
const CloudPlanDetailPage = lazyNamed(() => import('./pages/public/CloudHostingEmailPages'), 'CloudPlanDetailPage');
const CloudStorePage = lazyNamed(() => import('./pages/public/CloudHostingEmailPages'), 'CloudStorePage');
const EmailStorePage = lazyNamed(() => import('./pages/public/CloudHostingEmailPages'), 'EmailStorePage');
const HostingComparePage = lazyNamed(() => import('./pages/public/CloudHostingEmailPages'), 'HostingComparePage');
const HostingDetailPage = lazyNamed(() => import('./pages/public/CloudHostingEmailPages'), 'HostingDetailPage');
const HostingStorePage = lazyNamed(() => import('./pages/public/CloudHostingEmailPages'), 'HostingStorePage');
const WebsiteConfiguratorPage = lazyNamed(() => import('./pages/public/WebsiteStorePages'), 'WebsiteConfiguratorPage');
const WebsiteCustomAndMaintenancePage = lazyNamed(() => import('./pages/public/WebsiteStorePages'), 'WebsiteCustomAndMaintenancePage');
const WebsiteLandingPage = lazyNamed(() => import('./pages/public/WebsiteStorePages'), 'WebsiteLandingPage');
const WebsiteLivePreviewPage = lazyNamed(() => import('./pages/public/WebsiteStorePages'), 'WebsiteLivePreviewPage');
const WebsiteTemplateDetailPage = lazyNamed(() => import('./pages/public/WebsiteStorePages'), 'WebsiteTemplateDetailPage');
const WebsiteTemplatesStorePage = lazyNamed(() => import('./pages/public/WebsiteStorePages'), 'WebsiteTemplatesStorePage');
const AiConfiguratorPage = lazyNamed(() => import('./pages/public/SolutionsStoresPages'), 'AiConfiguratorPage');
const AiServiceDetailPage = lazyNamed(() => import('./pages/public/SolutionsStoresPages'), 'AiServiceDetailPage');
const AiServicesStorePage = lazyNamed(() => import('./pages/public/SolutionsStoresPages'), 'AiServicesStorePage');
const CreativeBriefPage = lazyNamed(() => import('./pages/public/SolutionsStoresPages'), 'CreativeBriefPage');
const CreativeDetailPage = lazyNamed(() => import('./pages/public/SolutionsStoresPages'), 'CreativeDetailPage');
const CreativeStorePage = lazyNamed(() => import('./pages/public/SolutionsStoresPages'), 'CreativeStorePage');
const ErpConfiguratorPage = lazyNamed(() => import('./pages/public/SolutionsStoresPages'), 'ErpConfiguratorPage');
const MarketingConfiguratorPage = lazyNamed(() => import('./pages/public/SolutionsStoresPages'), 'MarketingConfiguratorPage');
const MarketingPackageDetailPage = lazyNamed(() => import('./pages/public/SolutionsStoresPages'), 'MarketingPackageDetailPage');
const MarketingStorePage = lazyNamed(() => import('./pages/public/SolutionsStoresPages'), 'MarketingStorePage');
const SoftwareDetailPage = lazyNamed(() => import('./pages/public/SolutionsStoresPages'), 'SoftwareDetailPage');
const SoftwareStorePage = lazyNamed(() => import('./pages/public/SolutionsStoresPages'), 'SoftwareStorePage');
const MarketplaceSellerDetailPage = lazyNamed(() => import('./pages/public/ServiceMarketplacePages'), 'MarketplaceSellerDetailPage');
const MarketplaceSellersPage = lazyNamed(() => import('./pages/public/ServiceMarketplacePages'), 'MarketplaceSellersPage');
const MarketplaceServiceDetailPage = lazyNamed(() => import('./pages/public/ServiceMarketplacePages'), 'MarketplaceServiceDetailPage');
const MarketplaceServicesPage = lazyNamed(() => import('./pages/public/ServiceMarketplacePages'), 'MarketplaceServicesPage');
const PartnerListingEditorPage = lazyNamed(() => import('./pages/public/ServiceMarketplacePages'), 'PartnerListingEditorPage');
const PartnerListingsPage = lazyNamed(() => import('./pages/public/ServiceMarketplacePages'), 'PartnerListingsPage');
const PartnerSellerOrderDetailPage = lazyNamed(() => import('./pages/public/ServiceMarketplacePages'), 'PartnerSellerOrderDetailPage');
const PartnerSellerOrdersPage = lazyNamed(() => import('./pages/public/ServiceMarketplacePages'), 'PartnerSellerOrdersPage');

const ACCOUNT_NAV: PortalNavItem[] = [
  { label: 'Tổng quan', to: '/account', icon: LayoutDashboard, end: true },
  { label: 'Dịch vụ đang dùng', to: '/account/services', icon: Layers },
  { label: 'Tên miền', to: '/account/domains', icon: Globe },
  { label: 'Hosting', to: '/account/hosting', icon: HardDrive },
  { label: 'Cloud / VPS', to: '/account/cloud', icon: Cloud },
  { label: 'Email doanh nghiệp', to: '/account/email', icon: Mail },
  { label: 'Bản quyền phần mềm', to: '/account/licenses', icon: KeyRound },
  { label: 'Tất cả thuê bao', to: '/account/subscriptions', icon: RefreshCw },
  { label: 'Trung tâm Gia hạn', to: '/account/renewals', icon: RefreshCw },
  { label: 'Tài sản số & Gia hạn', to: '/account/assets', icon: Database },
  { label: 'Dự án triển khai', to: '/account/projects', icon: Briefcase },
  { label: 'Marketing & Duyệt bài', to: '/account/marketing', icon: Megaphone },
  { label: 'Đơn hàng', to: '/account/orders', icon: ShoppingBag },
  { label: 'Thanh toán & Hóa đơn', to: '/account/billing', icon: Wallet },
  { label: 'Báo giá', to: '/account/quotations', icon: FileSpreadsheet },
  { label: 'Tải xuống', to: '/account/downloads', icon: Download },
  { label: 'Hỗ trợ / Ticket', to: '/account/tickets', icon: Headphones },
  { label: 'Tổ chức & Thành viên', to: '/account/organization', icon: Building2 },
];

const PARTNER_NAV: PortalNavItem[] = [
  { label: 'Tổng quan đối tác', to: '/partner', icon: LayoutDashboard, end: true },
  { label: 'Lead & Bảo vệ KH', to: '/partner/leads', icon: Users },
  { label: 'Mini Store của tôi', to: '/partner/store', icon: Globe },
  { label: 'Trình tạo Mini Website', to: '/partner/website', icon: LayoutTemplate },
  { label: 'Dịch vụ Marketplace', to: '/partner/listings', icon: Package },
  { label: 'Đơn hàng bán trên sàn', to: '/partner/seller-orders', icon: ShoppingBag },
  { label: 'Bảng việc (Job Board)', to: '/partner/jobs', icon: Briefcase },
  { label: 'Work Orders & Bàn giao', to: '/partner/work-orders', icon: ClipboardList },
  { label: 'Đội ngũ Agency', to: '/partner/team', icon: Users },
  { label: 'Ví & Đối soát', to: '/partner/wallet', icon: Wallet },
  { label: 'Học viện đối tác', to: '/partner/academy', icon: Award },
  { label: 'Sales Kit', to: '/partner/sales-kit', icon: FileText },
];

const WORKSPACE_NAV: PortalNavItem[] = [
  { label: 'Tổng quan vận hành', to: '/workspace', icon: LayoutDashboard, end: true },
  { label: 'CRM & Lead', to: '/workspace/crm', icon: TrendingUp },
  { label: 'Job Board & Điều phối', to: '/workspace/job-board', icon: Briefcase },
  { label: 'Ticket hỗ trợ', to: '/workspace/tickets', icon: Headphones },
  { label: 'Công việc / Kanban', to: '/workspace/tasks', icon: ClipboardList },
  { label: 'Marketing Studio', to: '/workspace/marketing', icon: Megaphone },
];

const ADMIN_NAV: PortalNavItem[] = [
  { label: 'Điều hành tổng quan', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Đơn hàng & Đợt TT', to: '/admin/orders', icon: ShoppingBag },
  { label: 'Finance & Payment Center', to: '/admin/finance', icon: Wallet },
  { label: 'Khách hàng & Tổ chức', to: '/admin/customers', icon: Users },
  { label: 'Danh mục 120 dịch vụ', to: '/admin/catalog', icon: Package },
  { label: 'Mã giảm giá', to: '/admin/coupons', icon: Tag },
  { label: 'Partner Dashboard', to: '/admin/partner-dashboard', icon: TrendingUp },
  { label: 'Hồ sơ đối tác', to: '/admin/partner-applications', icon: ClipboardList },
  { label: 'Đối tác & Đối soát', to: '/admin/partners', icon: Award },
  { label: 'Chính sách hoa hồng', to: '/admin/commission-rules', icon: Wallet },
  { label: 'Service Network', to: '/admin/service-network', icon: Briefcase },
  { label: 'Duyệt Marketplace', to: '/admin/marketplace/approvals', icon: Package },
  { label: 'Listings Marketplace', to: '/admin/marketplace/listings', icon: Layers },
  { label: 'Đơn hàng Marketplace', to: '/admin/marketplace/orders', icon: ShoppingBag },
  { label: 'Phí & Quyết toán sàn', to: '/admin/marketplace/fees', icon: Wallet },
  { label: 'Master Data V1.2.1', to: '/admin/master-data', icon: Database },
  { label: 'Nhà cung cấp & PO', to: '/admin/suppliers', icon: Building2 },
  { label: 'Lợi nhuận dự án', to: '/admin/profitability', icon: FileSpreadsheet },
  { label: 'CMS Trang chủ', to: '/admin/cms', icon: LayoutTemplate },
  { label: 'Nội dung & Tri thức', to: '/admin/content', icon: FileText },
  { label: 'Tích hợp API', to: '/admin/integrations', icon: Plug },
  { label: 'Automation Center', to: '/admin/automation', icon: Activity },
  { label: 'Data Quality Center', to: '/admin/data-quality', icon: Database },
  { label: 'Hệ thống & Demo DB', to: '/admin/system', icon: Activity },
  { label: 'Readiness Center', to: '/admin/system/readiness', icon: Activity },
];

const SUPER_ADMIN_NAV: PortalNavItem[] = [
  { label: 'Hệ thống & Audit Log', to: '/super-admin', icon: Activity, end: true },
  { label: 'Readiness Center', to: '/super-admin/readiness', icon: Activity },
  { label: 'Finance & Payment Center', to: '/super-admin/finance', icon: Wallet },
  { label: 'Automation Center', to: '/super-admin/automation', icon: Activity },
  { label: 'Data Quality Center', to: '/super-admin/data-quality', icon: Database },
  { label: 'Điều hành tổng quan', to: '/super-admin/executive', icon: LayoutDashboard },
  { label: 'Đơn hàng & Review', to: '/super-admin/orders', icon: ShoppingBag },
  { label: 'Tích hợp & Webhook', to: '/super-admin/integrations', icon: Plug },
  { label: 'CMS & Xuất bản', to: '/super-admin/cms', icon: LayoutTemplate },
];

const RouteEffects: React.FC = () => {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const setReferralCode = useNexoStore((s) => s.setReferralCode);
  const addToast = useNexoStore((s) => s.addToast);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  useEffect(() => {
    applySeoRobotsPolicy(CLIENT_ENV.allowSeoIndexing);
  }, []);

  useEffect(() => {
    const ref = params.get('ref');
    if (ref && ref.trim()) {
      const cleanRef = ref.trim().toUpperCase();
      setReferralCode(cleanRef);
      addToast({
        type: 'info',
        title: 'Đã ghi nhận mã giới thiệu đối tác',
        message: `Mã ${cleanRef} sẽ được gắn vào đơn hàng Demo tiếp theo.`,
      });
    }
  }, [params, setReferralCode, addToast]);

  return null;
};

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <RouteEffects />
        <Routes>
          {/* Public Website, Digital Store, Resources & Tools */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/solutions" element={<SolutionsPage />} />
            <Route path="/solutions/:slug" element={<SolutionsPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/:category" element={<ServicesPage />} />
            <Route path="/services/:category/:slug" element={<ServiceDetailPage />} />
            <Route path="/products" element={<ServicesPage />} />
            <Route path="/products/:slug" element={<ServiceDetailPage />} />
            <Route path="/ecosystem" element={<EcosystemPage />} />
            <Route path="/ecosystem/:slug" element={<EcosystemDetailPage />} />
            <Route path="/integrations" element={<IntegrationRegistryPage />} />
            <Route path="/industries" element={<IndustriesPage />} />
            <Route path="/industries/:slug" element={<IndustryDetailPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/marketplace" element={<MarketplacePage />} />
            <Route path="/marketplace/services" element={<MarketplaceServicesPage />} />
            <Route path="/marketplace/services/:slug" element={<MarketplaceServiceDetailPage />} />
            <Route path="/marketplace/sellers" element={<MarketplaceSellersPage />} />
            <Route path="/marketplace/sellers/:slug" element={<MarketplaceSellerDetailPage />} />
            <Route path="/marketplace/:slug" element={<MarketplaceDetailPage />} />

            {/* Domain Center V1.2.1 */}
            <Route path="/domains" element={<DomainLandingPage />} />
            <Route path="/domains/pricing" element={<DomainPricingPage />} />
            <Route path="/domains/transfer" element={<DomainTransferPage />} />
            <Route path="/domains/renewal" element={<DomainRenewalInfoPage />} />
            <Route path="/domains/bulk-search" element={<DomainBulkSearchPage />} />
            <Route path="/domains/extensions" element={<DomainExtensionsDirectoryPage />} />
            <Route path="/domains/extensions/:extension" element={<DomainExtensionDetailPage />} />

            {/* Hosting, Cloud & Email V1.2.1 */}
            <Route path="/hosting" element={<HostingStorePage />} />
            <Route path="/hosting/compare" element={<HostingComparePage />} />
            <Route path="/hosting/:slug" element={<HostingDetailPage />} />
            <Route path="/cloud" element={<CloudStorePage />} />
            <Route path="/cloud/vps" element={<CloudStorePage filterTier="vps" />} />
            <Route path="/cloud/server" element={<CloudStorePage filterTier="server" />} />
            <Route path="/cloud/storage" element={<CloudStorePage filterTier="storage" />} />
            <Route path="/cloud/backup" element={<CloudStorePage filterTier="backup" />} />
            <Route path="/cloud/configurator" element={<CloudConfiguratorPage />} />
            <Route path="/cloud/plans/:slug" element={<CloudPlanDetailPage />} />
            <Route path="/email" element={<EmailStorePage />} />
            <Route path="/email/business" element={<EmailStorePage providerFilter="NEXO" />} />
            <Route path="/email/google-workspace" element={<EmailStorePage providerFilter="Google" />} />
            <Route path="/email/microsoft-365" element={<EmailStorePage providerFilter="Microsoft" />} />
            <Route path="/email/migration" element={<EmailStorePage mode="migration" />} />
            <Route path="/email/comparison" element={<EmailStorePage mode="comparison" />} />

            {/* Website Store & Builder V1.2.1 */}
            <Route path="/websites" element={<WebsiteLandingPage />} />
            <Route path="/websites/templates" element={<WebsiteTemplatesStorePage />} />
            <Route path="/websites/templates/:slug" element={<WebsiteTemplateDetailPage />} />
            <Route path="/websites/preview/:slug" element={<WebsiteLivePreviewPage />} />
            <Route path="/websites/builder" element={<WebsiteConfiguratorPage />} />
            <Route path="/websites/custom-design" element={<WebsiteCustomAndMaintenancePage mode="custom" />} />
            <Route path="/websites/maintenance" element={<WebsiteCustomAndMaintenancePage mode="maintenance" />} />

            {/* Digital Solutions Stores V1.2.1 */}
            <Route path="/software" element={<SoftwareStorePage />} />
            <Route path="/software/erp/configurator" element={<ErpConfiguratorPage />} />
            <Route path="/software/:slug" element={<SoftwareDetailPage />} />
            <Route path="/marketing" element={<MarketingStorePage />} />
            <Route path="/marketing/packages" element={<MarketingStorePage />} />
            <Route path="/marketing/packages/:slug" element={<MarketingPackageDetailPage />} />
            <Route path="/marketing/configurator" element={<MarketingConfiguratorPage />} />
            <Route path="/creative" element={<CreativeStorePage />} />
            <Route path="/creative/brief" element={<CreativeBriefPage />} />
            <Route path="/creative/services/:slug" element={<CreativeDetailPage />} />
            <Route path="/ai" element={<AiServicesStorePage />} />
            <Route path="/ai/configurator" element={<AiConfiguratorPage />} />
            <Route path="/ai/services/:slug" element={<AiServiceDetailPage />} />

            <Route path="/tools" element={<ToolsCenterPage />} />
            <Route path="/tools/:slug" element={<ToolDetailPage />} />
            <Route path="/ai-advisor" element={<AiAdvisorPage />} />
            <Route path="/solution-builder" element={<SolutionBuilderPage />} />
            <Route path="/domain-search" element={<DomainSearchPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/portfolio/:slug" element={<PortfolioPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />
            <Route
              path="/academy"
              element={
                <SimpleInfoPage
                  title="NEXO Academy"
                  subtitle="Thư viện khóa học ngắn, playbook vận hành số và tài liệu đào tạo nội bộ cho doanh nghiệp SME. Nội dung khóa học đang ở trạng thái Demo/Roadmap."
                  ctaLabel="Xem Knowledge Base"
                  ctaTo="/knowledge-base"
                />
              }
            />
            <Route path="/partners" element={<PartnerCenterPublicPage />} />
            <Route path="/partners/affiliate" element={<PartnerCenterPublicPage section="affiliate" />} />
            <Route path="/partners/collaborators" element={<PartnerCenterPublicPage section="collaborators" />} />
            <Route path="/partners/resellers" element={<PartnerCenterPublicPage section="resellers" />} />
            <Route path="/partners/agencies" element={<PartnerCenterPublicPage section="agencies" />} />
            <Route path="/partners/freelancers" element={<PartnerCenterPublicPage section="freelancers" />} />
            <Route path="/partners/service-providers" element={<PartnerCenterPublicPage section="service-providers" />} />
            <Route path="/partners/technology" element={<PartnerCenterPublicPage section="technology" />} />
            <Route path="/partners/regional" element={<PartnerCenterPublicPage section="regional" />} />
            <Route path="/partners/white-label" element={<PartnerCenterPublicPage section="white-label" />} />
            <Route path="/partners/benefits" element={<PartnerCenterPublicPage />} />
            <Route path="/partners/commission" element={<PartnerCenterPublicPage />} />
            <Route path="/partners/academy" element={<PartnerCenterPublicPage section="academy" />} />
            <Route path="/partners/register" element={<PartnerRegisterWizardPage />} />
            <Route path="/partners/directory" element={<ServicePartnerDirectoryPage mode="all" />} />
            <Route path="/p/:partnerSlug" element={<PartnerMiniStorePublicPage />} />
            <Route path="/store/:partnerSlug" element={<PartnerMiniStorePublicPage />} />
            <Route path="/r/:referralCode" element={<ReferralRedirectPage />} />
            <Route path="/experts" element={<ServicePartnerDirectoryPage mode="experts" />} />
            <Route path="/experts/:slug" element={<PartnerPublicDetailPage />} />
            <Route path="/agencies" element={<ServicePartnerDirectoryPage mode="agencies" />} />
            <Route path="/agencies/:slug" element={<PartnerPublicDetailPage />} />
            <Route path="/service-providers" element={<ServicePartnerDirectoryPage mode="providers" />} />
            <Route path="/service-providers/:slug" element={<PartnerPublicDetailPage />} />
            <Route path="/affiliate" element={<PartnersPublicPage />} />
            <Route
              path="/about"
              element={
                <SimpleInfoPage
                  title="Về NEXO ONE"
                  subtitle="NEXO ONE (NXO) là nền tảng All-in-One kết nối dịch vụ số, hạ tầng công nghệ, phần mềm SaaS, marketplace sản phẩm số và cổng vận hành doanh nghiệp trên một kiến trúc thống nhất. Phiên bản hiện tại là bản trình diễn Demo Mode chạy trực tiếp trên trình duyệt."
                  ctaLabel="Khám phá hệ sinh thái"
                  ctaTo="/ecosystem"
                />
              }
            />
            <Route
              path="/careers"
              element={
                <SimpleInfoPage
                  title="Tuyển dụng tại NEXO ONE"
                  subtitle="Chúng tôi xây dựng đội ngũ kỹ sư, chuyên gia giải pháp doanh nghiệp và đội ngũ triển khai chuyển đổi số. Trang tuyển dụng hiện đang ở chế độ giới thiệu Demo."
                  ctaLabel="Liên hệ với chúng tôi"
                  ctaTo="/contact"
                />
              }
            />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/support" element={<SupportCenterPage />} />
            <Route path="/knowledge-base" element={<KnowledgeBasePage />} />
            <Route path="/status" element={<StatusPage />} />
            <Route path="/developers" element={<DevelopersPage />} />
            <Route path="/promotions" element={<PromotionsPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-success" element={<OrderSuccessPage />} />
            <Route path="/payment/pending" element={<PaymentPendingPage />} />
            <Route path="/payment/success" element={<PaymentSuccessPage />} />
            <Route path="/payment/failed" element={<PaymentFailedPage />} />
            <Route path="/payment/cancelled" element={<PaymentCancelledPage />} />
            <Route path="/payment/expired" element={<PaymentExpiredPage />} />
            <Route path="/quote" element={<QuoteRequestPage />} />
            <Route path="/quick-register" element={<QuickRegisterPage />} />
            <Route path="/quick-register/:id" element={<QuickRegisterPage />} />
            <Route path="/auth/login" element={<AuthDemoPage mode="login" />} />
            <Route path="/auth/register" element={<AuthDemoPage mode="register" />} />
            <Route path="/auth/forgot-password" element={<AuthDemoPage mode="forgot" />} />
            <Route
              path="*"
              element={
                <SimpleInfoPage
                  title="404 — Không tìm thấy trang"
                  subtitle="Đường dẫn bạn truy cập không tồn tại hoặc đã được di chuyển trong hệ thống NEXO ONE."
                  ctaLabel="Quay về trang chủ"
                  ctaTo="/"
                />
              }
            />
          </Route>

          {/* Customer Portal */}
          <Route
            path="/account"
            element={
              <PortalLayout
                title="Customer Portal"
                area="account"
                navItems={ACCOUNT_NAV}
                showOrgSwitcher
              />
            }
          >
            <Route index element={<CustomerDashboardPage />} />
            <Route path="services" element={<CustomerSubscriptionsPage title="Dịch vụ đang sử dụng" />} />
            <Route path="domains" element={<CustomerSubscriptionsPage filterType="domain" title="Quản lý tên miền" />} />
            <Route path="hosting" element={<CustomerSubscriptionsPage filterType="hosting" title="Quản lý Hosting" />} />
            <Route path="cloud" element={<CustomerSubscriptionsPage filterType="cloud" title="Quản lý Cloud / VPS" />} />
            <Route path="email" element={<CustomerSubscriptionsPage filterType="email" title="Email doanh nghiệp" />} />
            <Route path="licenses" element={<CustomerSubscriptionsPage filterType="license" title="Bản quyền phần mềm" />} />
            <Route path="subscriptions" element={<CustomerSubscriptionsPage title="Tất cả thuê bao & Chu kỳ gia hạn" />} />
            <Route path="renewals" element={<CustomerRenewalCenterPage />} />
            <Route path="assets" element={<CustomerAssetsPage />} />
            <Route path="projects" element={<CustomerProjectsPage />} />
            <Route path="marketing" element={<CustomerMarketingPage />} />
            <Route path="orders" element={<CustomerOrdersPage />} />
            <Route path="billing" element={<CustomerBillingCenterPage />} />
            <Route path="quotations" element={<CustomerQuotationsPage />} />
            <Route path="downloads" element={<CustomerDownloadsPage />} />
            <Route path="tickets" element={<CustomerTicketsPage />} />
            <Route path="organization" element={<CustomerOrganizationPage />} />
          </Route>

          {/* Partner Portal */}
          <Route
            path="/partner"
            element={
              <PortalLayout
                title="Partner Portal"
                area="partner"
                navItems={PARTNER_NAV}
              />
            }
          >
            <Route index element={<PartnerOverviewV11Page />} />
            <Route path="links" element={<PartnerOverviewV11Page />} />
            <Route path="leads" element={<PartnerLeadsPage />} />
            <Route path="store" element={<PartnerStoreAndTeamPage section="store" />} />
            <Route path="website" element={<PartnerWebsiteBuilderPage />} />
            <Route path="listings" element={<PartnerListingsPage />} />
            <Route path="listings/new" element={<PartnerListingEditorPage />} />
            <Route path="listings/:id/edit" element={<PartnerListingEditorPage />} />
            <Route path="seller-orders" element={<PartnerSellerOrdersPage />} />
            <Route path="seller-orders/:id" element={<PartnerSellerOrderDetailPage />} />
            <Route path="opportunities" element={<PartnerJobsAndWorkOrdersPage tab="jobs" />} />
            <Route path="jobs" element={<PartnerJobsAndWorkOrdersPage tab="jobs" />} />
            <Route path="jobs/:id" element={<PartnerJobsAndWorkOrdersPage tab="jobs" />} />
            <Route path="proposals" element={<PartnerJobsAndWorkOrdersPage tab="jobs" />} />
            <Route path="work-orders" element={<PartnerJobsAndWorkOrdersPage tab="work-orders" />} />
            <Route path="deliverables" element={<PartnerJobsAndWorkOrdersPage tab="work-orders" />} />
            <Route path="team" element={<PartnerStoreAndTeamPage section="team" />} />
            <Route path="wallet" element={<PartnerWalletV11Page />} />
            <Route path="commissions" element={<PartnerWalletV11Page />} />
            <Route path="payouts" element={<PartnerWalletV11Page />} />
            <Route path="academy" element={<PartnerStoreAndTeamPage section="academy" />} />
            <Route path="sales-kit" element={<PartnerStoreAndTeamPage section="sales-kit" />} />
          </Route>

          {/* Employee Workspace */}
          <Route
            path="/workspace"
            element={
              <PortalLayout
                title="Employee Workspace"
                area="workspace"
                navItems={WORKSPACE_NAV}
              />
            }
          >
            <Route index element={<WorkspaceDashboardPage />} />
            <Route path="crm" element={<WorkspaceCrmPage />} />
            <Route path="job-board" element={<AdminServiceNetworkPage />} />
            <Route path="tickets" element={<WorkspaceTicketsPage />} />
            <Route path="tasks" element={<WorkspaceTasksPage />} />
            <Route path="marketing" element={<WorkspaceMarketingPage />} />
          </Route>

          {/* Admin Console */}
          <Route
            path="/admin"
            element={
              <PortalLayout
                title="Admin Console"
                area="admin"
                navItems={ADMIN_NAV}
              />
            }
          >
            <Route index element={<AdminExecutiveDashboard />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="orders/:orderId" element={<AdminOrdersPage />} />
            <Route path="finance" element={<AdminFinanceCenterPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="customers/:customerId" element={<AdminCustomer360Page />} />
            <Route path="catalog" element={<AdminCatalogPage />} />
            <Route path="coupons" element={<AdminCouponsPage />} />
            <Route path="partner-dashboard" element={<AdminPartnerDashboardPage />} />
            <Route path="partner-applications" element={<AdminPartnerApplicationsPage />} />
            <Route path="partners" element={<AdminPartnersPage />} />
            <Route path="commission-rules" element={<AdminCommissionRulesPage />} />
            <Route path="service-network" element={<AdminServiceNetworkPage />} />
            <Route path="marketplace/listings" element={<AdminMarketplaceListingsPage />} />
            <Route path="marketplace/approvals" element={<AdminMarketplaceApprovalsPage />} />
            <Route path="marketplace/orders" element={<AdminMarketplaceOrdersPage />} />
            <Route path="marketplace/fees" element={<AdminMarketplaceFeesPage />} />
            <Route path="master-data" element={<AdminMasterDataPage />} />
            <Route path="suppliers" element={<AdminSuppliersProfitabilityPage tab="suppliers" />} />
            <Route path="profitability" element={<AdminSuppliersProfitabilityPage tab="profitability" />} />
            <Route path="cms" element={<AdminCmsBuilderPage />} />
            <Route path="content" element={<AdminContentPage />} />
            <Route path="integrations" element={<AdminIntegrationsPage />} />
            <Route path="automation" element={<AdminAutomationCenterPage />} />
            <Route path="data-quality" element={<AdminDataQualityPage />} />
            <Route path="system" element={<AdminSystemDemoPage />} />
            <Route path="system/readiness" element={<AdminSystemReadinessPage />} />
          </Route>

          {/* Super Admin Console */}
          <Route
            path="/super-admin"
            element={
              <PortalLayout
                title="Super Admin Console"
                area="super_admin"
                navItems={SUPER_ADMIN_NAV}
              />
            }
          >
            <Route index element={<AdminSystemDemoPage />} />
            <Route path="readiness" element={<AdminSystemReadinessPage />} />
            <Route path="finance" element={<AdminFinanceCenterPage />} />
            <Route path="automation" element={<AdminAutomationCenterPage />} />
            <Route path="data-quality" element={<AdminDataQualityPage />} />
            <Route path="executive" element={<AdminExecutiveDashboard />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="orders/:orderId" element={<AdminOrdersPage />} />
            <Route path="integrations" element={<AdminIntegrationsPage />} />
            <Route path="cms" element={<AdminCmsBuilderPage />} />
          </Route>
        </Routes>

        <ToastContainer />
        {CLIENT_ENV.showDemoRoleSwitcher && <DemoRoleSwitcher />}
      </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
