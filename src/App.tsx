import React, { useEffect } from 'react';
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
import { PublicLayout } from './layouts/PublicLayout';
import { PortalLayout, type PortalNavItem } from './layouts/PortalLayout';
import { useNexoStore } from './stores/useNexoStore';

// Public Pages
import { HomePage } from './pages/public/HomePage';
import { ServicesPage } from './pages/public/ServicesPage';
import { ServiceDetailPage } from './pages/public/ServiceDetailPage';
import { DomainSearchPage } from './pages/public/DomainSearchPage';
import { ComparePage, PricingPage } from './pages/public/PricingComparePage';
import {
  EcosystemPage,
  IndustriesPage,
  IndustryDetailPage,
  SolutionsPage,
} from './pages/public/EcosystemIndustriesPages';
import { AiAdvisorPage } from './pages/public/AiAdvisorPage';
import { SolutionBuilderPage } from './pages/public/SolutionBuilderPage';
import { MarketplaceDetailPage, MarketplacePage } from './pages/public/MarketplacePages';
import {
  CartPage,
  CheckoutPage,
  OrderSuccessPage,
  QuoteRequestPage,
} from './pages/public/CartCheckoutPages';
import {
  AuthDemoPage,
  BlogDetailPage,
  BlogPage,
  ContactPage,
  DevelopersPage,
  KnowledgeBasePage,
  PartnersPublicPage,
  PortfolioPage,
  PromotionsPage,
  SimpleInfoPage,
  StatusPage,
  SupportCenterPage,
} from './pages/public/ResourcesSupportPages';
import { ToolDetailPage, ToolsCenterPage } from './pages/public/ToolsPages';

// Customer Portal
import {
  CustomerAssetsPage,
  CustomerDashboardPage,
  CustomerDownloadsPage,
  CustomerOrdersPage,
  CustomerSubscriptionsPage,
} from './pages/customer/CustomerPortalPages';
import {
  CustomerMarketingPage,
  CustomerProjectsPage,
  CustomerQuotationsPage,
  CustomerTicketsPage,
} from './pages/customer/CustomerOpsPages';

// Partner Portal
import { PartnerDashboardPage } from './pages/partner/PartnerPortalPages';

// Employee Workspace
import {
  WorkspaceCrmPage,
  WorkspaceDashboardPage,
  WorkspaceMarketingPage,
  WorkspaceTasksPage,
  WorkspaceTicketsPage,
} from './pages/workspace/WorkspacePages';

// Admin & Super Admin
import {
  AdminExecutiveDashboard,
  AdminOrdersPage,
  AdminPartnersPage,
} from './pages/admin/AdminExecutivePages';
import {
  AdminCatalogPage,
  AdminCmsBuilderPage,
  AdminIntegrationsPage,
  AdminSystemDemoPage,
} from './pages/admin/AdminCatalogCmsPages';
import {
  AdminContentPage,
  AdminCouponsPage,
  AdminCustomersPage,
  CustomerOrganizationPage,
} from './pages/admin/AdminDirectoryPages';

const ACCOUNT_NAV: PortalNavItem[] = [
  { label: 'Tổng quan', to: '/account', icon: LayoutDashboard, end: true },
  { label: 'Dịch vụ đang dùng', to: '/account/services', icon: Layers },
  { label: 'Tên miền', to: '/account/domains', icon: Globe },
  { label: 'Hosting', to: '/account/hosting', icon: HardDrive },
  { label: 'Cloud / VPS', to: '/account/cloud', icon: Cloud },
  { label: 'Email doanh nghiệp', to: '/account/email', icon: Mail },
  { label: 'Bản quyền phần mềm', to: '/account/licenses', icon: KeyRound },
  { label: 'Tất cả thuê bao', to: '/account/subscriptions', icon: RefreshCw },
  { label: 'Tài sản số & Gia hạn', to: '/account/assets', icon: Database },
  { label: 'Dự án triển khai', to: '/account/projects', icon: Briefcase },
  { label: 'Marketing & Duyệt bài', to: '/account/marketing', icon: Megaphone },
  { label: 'Đơn hàng', to: '/account/orders', icon: ShoppingBag },
  { label: 'Báo giá', to: '/account/quotations', icon: FileSpreadsheet },
  { label: 'Tải xuống', to: '/account/downloads', icon: Download },
  { label: 'Hỗ trợ / Ticket', to: '/account/tickets', icon: Headphones },
  { label: 'Tổ chức & Thành viên', to: '/account/organization', icon: Building2 },
];

const PARTNER_NAV: PortalNavItem[] = [
  { label: 'Tổng quan đối tác', to: '/partner', icon: LayoutDashboard, end: true },
  { label: 'Link giới thiệu', to: '/partner/links', icon: Globe },
  { label: 'Hoa hồng', to: '/partner/commissions', icon: Award },
  { label: 'Rút tiền', to: '/partner/payouts', icon: Wallet },
];

const WORKSPACE_NAV: PortalNavItem[] = [
  { label: 'Tổng quan vận hành', to: '/workspace', icon: LayoutDashboard, end: true },
  { label: 'CRM & Lead', to: '/workspace/crm', icon: TrendingUp },
  { label: 'Ticket hỗ trợ', to: '/workspace/tickets', icon: Headphones },
  { label: 'Công việc / Kanban', to: '/workspace/tasks', icon: ClipboardList },
  { label: 'Marketing Studio', to: '/workspace/marketing', icon: Megaphone },
];

const ADMIN_NAV: PortalNavItem[] = [
  { label: 'Điều hành tổng quan', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Đơn hàng & Trạng thái', to: '/admin/orders', icon: ShoppingBag },
  { label: 'Khách hàng & Tổ chức', to: '/admin/customers', icon: Users },
  { label: 'Danh mục 120 dịch vụ', to: '/admin/catalog', icon: Package },
  { label: 'Mã giảm giá', to: '/admin/coupons', icon: Tag },
  { label: 'Đối tác & Hoa hồng', to: '/admin/partners', icon: Award },
  { label: 'CMS Trang chủ', to: '/admin/cms', icon: LayoutTemplate },
  { label: 'Nội dung & Tri thức', to: '/admin/content', icon: FileText },
  { label: 'Tích hợp API', to: '/admin/integrations', icon: Plug },
  { label: 'Hệ thống & Demo DB', to: '/admin/system', icon: Activity },
];

const SUPER_ADMIN_NAV: PortalNavItem[] = [
  { label: 'Hệ thống & Audit Log', to: '/super-admin', icon: Activity, end: true },
  { label: 'Điều hành tổng quan', to: '/super-admin/executive', icon: LayoutDashboard },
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
            <Route path="/industries" element={<IndustriesPage />} />
            <Route path="/industries/:slug" element={<IndustryDetailPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/marketplace" element={<MarketplacePage />} />
            <Route path="/marketplace/:slug" element={<MarketplaceDetailPage />} />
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
            <Route path="/partners" element={<PartnersPublicPage />} />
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
            <Route path="/quote" element={<QuoteRequestPage />} />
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
            <Route path="assets" element={<CustomerAssetsPage />} />
            <Route path="projects" element={<CustomerProjectsPage />} />
            <Route path="marketing" element={<CustomerMarketingPage />} />
            <Route path="orders" element={<CustomerOrdersPage />} />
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
            <Route index element={<PartnerDashboardPage />} />
            <Route path="links" element={<PartnerDashboardPage />} />
            <Route path="commissions" element={<PartnerDashboardPage />} />
            <Route path="payouts" element={<PartnerDashboardPage />} />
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
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="catalog" element={<AdminCatalogPage />} />
            <Route path="coupons" element={<AdminCouponsPage />} />
            <Route path="partners" element={<AdminPartnersPage />} />
            <Route path="cms" element={<AdminCmsBuilderPage />} />
            <Route path="content" element={<AdminContentPage />} />
            <Route path="integrations" element={<AdminIntegrationsPage />} />
            <Route path="system" element={<AdminSystemDemoPage />} />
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
            <Route path="executive" element={<AdminExecutiveDashboard />} />
            <Route path="integrations" element={<AdminIntegrationsPage />} />
            <Route path="cms" element={<AdminCmsBuilderPage />} />
          </Route>
        </Routes>

        <ToastContainer />
        <DemoRoleSwitcher />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
