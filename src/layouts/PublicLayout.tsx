import React, { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  Globe,
  Server,
  Mail,
  Layout,
  Code2,
  Building2,
  Cpu,
  TrendingUp,
  Palette,
  ShoppingBag,
  ShieldCheck,
  Package,
} from 'lucide-react';
import { NexoLogo } from '../components/common/NexoLogo';
import { GlobalSearchModal } from '../components/common/GlobalSearchModal';
import { useNexoStore } from '../stores/useNexoStore';
import { useAuth } from '../contexts/AuthContext';
import { useDict } from '../data/translations';
import { ROLE_DEFINITIONS } from '../config/roles';
import type { CurrencyCode, Locale } from '../types';

export const CATEGORY_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Globe,
  Server,
  Mail,
  Layout,
  Code2,
  Building2,
  Cpu,
  TrendingUp,
  Palette,
  ShoppingBag,
  ShieldCheck,
  Package,
};

export const PublicLayout: React.FC = () => {
  const [megaOpen, setMegaOpen] = useState<'services' | 'solutions' | 'resources' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');

  const locale = useNexoStore((s) => s.locale);
  const setLocale = useNexoStore((s) => s.setLocale);
  const currency = useNexoStore((s) => s.currency);
  const setCurrency = useNexoStore((s) => s.setCurrency);
  const cart = useNexoStore((s) => s.cart);
  const activeRole = useNexoStore((s) => s.activeRole);
  const db = useNexoStore((s) => s.db);
  const setSearchOpen = useNexoStore((s) => s.setSearchOpen);
  const addToast = useNexoStore((s) => s.addToast);
  const { member, isSuperAdmin } = useAuth();
  const dict = useDict(locale);
  const navigate = useNavigate();

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const roleDef = ROLE_DEFINITIONS[activeRole];

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.includes('@')) {
      addToast({ type: 'error', title: 'Vui lòng nhập địa chỉ email hợp lệ.' });
      return;
    }
    addToast({ type: 'success', title: 'Đã ghi nhận đăng ký bản tin (Demo).' });
    setNewsletterEmail('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-[#344054]">
      <GlobalSearchModal />

      {/* Tier 1: Utility Top Bar */}
      <div className="no-print bg-[#081B33] text-slate-200 text-xs">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-4 overflow-x-auto">
          <div className="flex items-center gap-4 whitespace-nowrap shrink-0">
            <span>Hotline: {db.cms.hotline}</span>
            <span className="text-slate-600" aria-hidden="true">|</span>
            <span>{db.cms.supportEmail}</span>
          </div>
          <div className="flex items-center gap-4 whitespace-nowrap shrink-0">
            <Link to="/support" className="hover:text-white transition-colors">
              {dict.nav.supportCenter}
            </Link>
            <Link to="/status" className="hover:text-white transition-colors">
              {dict.nav.systemStatus}
            </Link>
            <select
              aria-label="Ngôn ngữ"
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
              className="bg-transparent text-slate-200 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] outline-none"
            >
              <option value="vi" className="text-[#101828]">VI</option>
              <option value="en" className="text-[#101828]">EN</option>
              <option value="zh" className="text-[#101828]">ZH</option>
              <option value="ja" className="text-[#101828]">JA</option>
            </select>
            <select
              aria-label="Tiền tệ"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="bg-transparent text-slate-200 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] outline-none"
            >
              {db.currencies.map((c) => (
                <option key={c.code} value={c.code} className="text-[#101828]">
                  {c.code}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Tier 2: Main Sticky Header */}
      <header
        className="no-print sticky top-0 z-40 bg-white border-b border-[#E4E7EC]"
        onMouseLeave={() => setMegaOpen(null)}
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0" aria-label="NEXO ONE Trang chủ">
            <NexoLogo variant="horizontal" theme="light" />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-[#344054]">
            <button
              onMouseEnter={() => setMegaOpen('solutions')}
              onClick={() => navigate('/solutions')}
              className="inline-flex items-center gap-1 hover:text-[#155EEF] transition-colors whitespace-nowrap shrink-0 py-2"
            >
              {dict.nav.solutions}
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <button
              onMouseEnter={() => setMegaOpen('services')}
              onClick={() => navigate('/services')}
              className="inline-flex items-center gap-1 hover:text-[#155EEF] transition-colors whitespace-nowrap shrink-0 py-2"
            >
              {dict.nav.services}
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <Link to="/ecosystem" className="hover:text-[#155EEF] transition-colors whitespace-nowrap shrink-0 py-2">
              {dict.nav.products}
            </Link>
            <Link to="/industries" className="hover:text-[#155EEF] transition-colors whitespace-nowrap shrink-0 py-2">
              {dict.nav.industries}
            </Link>
            <Link to="/marketplace" className="hover:text-[#155EEF] transition-colors whitespace-nowrap shrink-0 py-2">
              {dict.nav.marketplace}
            </Link>
            <Link to="/pricing" className="hover:text-[#155EEF] transition-colors whitespace-nowrap shrink-0 py-2">
              {dict.nav.pricing}
            </Link>
            <button
              onMouseEnter={() => setMegaOpen('resources')}
              onClick={() => navigate('/tools')}
              className="inline-flex items-center gap-1 hover:text-[#155EEF] transition-colors whitespace-nowrap shrink-0 py-2"
            >
              {dict.nav.resources}
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <Link to="/partners" className="hover:text-[#155EEF] transition-colors whitespace-nowrap shrink-0 py-2">
              {dict.nav.partners}
            </Link>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setSearchOpen(true)}
              className="p-2 text-[#344054] hover:text-[#155EEF] hover:bg-[#F7F9FC] rounded-md transition-colors"
              aria-label="Tìm kiếm toàn trang"
            >
              <Search className="w-4 h-4" />
            </button>
            <Link
              to="/cart"
              className="relative p-2 text-[#344054] hover:text-[#155EEF] hover:bg-[#F7F9FC] rounded-md transition-colors"
              aria-label="Giỏ hàng"
            >
              <ShoppingCart className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 text-[10px] font-semibold bg-[#155EEF] text-white rounded-full flex items-center justify-center font-mono tabular-nums">
                  {cartCount}
                </span>
              )}
            </Link>
            <Link
              to={member ? '/auth/login' : activeRole === 'visitor' ? '/auth/login' : roleDef.defaultRoute}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#344054] hover:text-[#155EEF] whitespace-nowrap shrink-0"
            >
              {member ? (
                <span className="truncate max-w-[140px]">
                  {isSuperAdmin ? 'Super Admin' : member.displayName}
                </span>
              ) : activeRole === 'visitor' ? (
                dict.nav.login
              ) : roleDef.group === 'admin' ? (
                'Admin'
              ) : roleDef.group === 'staff' ? (
                'Workspace'
              ) : roleDef.group === 'partner' ? (
                'Partner'
              ) : (
                'Portal'
              )}
            </Link>
            <Link
              to="/solution-builder"
              className="hidden sm:inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {dict.nav.getStarted}
            </Link>
            <button
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden p-2 text-[#344054] hover:bg-[#F7F9FC] rounded-md"
              aria-label="Mở menu di động"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mega Menu Dropdowns */}
        {megaOpen === 'services' && (
          <div className="hidden lg:block absolute inset-x-0 top-full bg-white border-b border-[#E4E7EC] shadow-md">
            <div className="max-w-[1280px] mx-auto px-6 py-6 grid grid-cols-4 gap-5">
              {db.categories.filter((c) => c.isVisible).map((c) => {
                const Icon = CATEGORY_ICON_MAP[c.icon] || Package;
                return (
                  <Link
                    key={c.id}
                    to={`/services/${c.slug}`}
                    onClick={() => setMegaOpen(null)}
                    className="flex items-start gap-3 p-2.5 rounded-md hover:bg-[#EFF5FF] transition-colors"
                  >
                    <Icon className="w-4 h-4 text-[#155EEF] mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#101828]">{c.name}</p>
                      <p className="text-xs text-[#667085] mt-0.5 line-clamp-2">{c.description}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {megaOpen === 'solutions' && (
          <div className="hidden lg:block absolute inset-x-0 top-full bg-white border-b border-[#E4E7EC] shadow-md">
            <div className="max-w-[1280px] mx-auto px-6 py-6 grid grid-cols-3 gap-6">
              <div>
                <p className="text-xs font-semibold text-[#667085] mb-3">Theo quy mô & nhu cầu</p>
                <div className="space-y-2 text-sm">
                  <Link to="/pricing" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">5 gói giải pháp doanh nghiệp</Link>
                  <Link to="/solution-builder" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">Tự cấu hình giải pháp (Builder)</Link>
                  <Link to="/ai-advisor" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">AI Solution Advisor (Rule-based Demo)</Link>
                  <Link to="/compare" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">So sánh sản phẩm & dịch vụ</Link>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#667085] mb-3">Hạ tầng & Vận hành</p>
                <div className="space-y-2 text-sm">
                  <Link to="/domain-search" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">Tìm kiếm tên miền</Link>
                  <Link to="/ecosystem" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">Hệ sinh thái NEXO ONE ({db.ecosystemProducts.length} sản phẩm)</Link>
                  <Link to="/account/assets" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">Quản lý tài sản số & gia hạn</Link>
                </div>
              </div>
              <div className="bg-[#F7F9FC] border border-[#E4E7EC] rounded-md p-4">
                <p className="text-sm font-semibold text-[#101828]">Chưa biết bắt đầu từ đâu?</p>
                <p className="text-xs text-[#667085] mt-1">
                  Nhập quy mô và mục tiêu, bộ tư vấn theo quy tắc sẽ đề xuất lộ trình và dự toán phù hợp.
                </p>
                <Link
                  to="/ai-advisor"
                  onClick={() => setMegaOpen(null)}
                  className="inline-flex items-center gap-1 mt-3 text-xs font-semibold text-[#155EEF] hover:underline"
                >
                  Mở AI Solution Advisor <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {megaOpen === 'resources' && (
          <div className="hidden lg:block absolute inset-x-0 top-full bg-white border-b border-[#E4E7EC] shadow-md">
            <div className="max-w-[1280px] mx-auto px-6 py-6 grid grid-cols-3 gap-6 text-sm">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#667085] mb-2">Công cụ & Tri thức</p>
                <Link to="/tools" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">20 Công cụ miễn phí</Link>
                <Link to="/blog" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">Blog & Góc nhìn</Link>
                <Link to="/academy" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">NEXO Academy</Link>
                <Link to="/portfolio" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">Portfolio & Case Study</Link>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#667085] mb-2">Hỗ trợ & Kỹ thuật</p>
                <Link to="/support" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">Trung tâm hỗ trợ</Link>
                <Link to="/knowledge-base" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">Cơ sở tri thức (KB)</Link>
                <Link to="/status" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">Trạng thái hệ thống</Link>
                <Link to="/developers" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">Developer Center</Link>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#667085] mb-2">Doanh nghiệp</p>
                <Link to="/about" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">Về NEXO ONE</Link>
                <Link to="/promotions" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">Chương trình khuyến mãi</Link>
                <Link to="/careers" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">Tuyển dụng</Link>
                <Link to="/contact" onClick={() => setMegaOpen(null)} className="block py-1 hover:text-[#155EEF]">Liên hệ</Link>
              </div>
            </div>
          </div>
        )}

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-[#E4E7EC] max-h-[75vh] overflow-y-auto px-4 py-4 space-y-2 text-sm">
            {[
              ['Giải pháp', '/solutions'],
              ['Dịch vụ (12 nhóm)', '/services'],
              ['Hệ sinh thái sản phẩm', '/ecosystem'],
              ['Ngành nghề (20 ngành)', '/industries'],
              ['Digital Marketplace', '/marketplace'],
              ['Bảng giá', '/pricing'],
              ['AI Solution Advisor', '/ai-advisor'],
              ['Solution Builder', '/solution-builder'],
              ['Công cụ miễn phí', '/tools'],
              ['Đối tác & Affiliate', '/partners'],
              ['Trung tâm hỗ trợ', '/support'],
              ['Customer Portal', '/account'],
              ['Partner Portal', '/partner'],
              ['Employee Workspace', '/workspace'],
              ['Admin Console', '/admin'],
            ].map(([label, href]) => (
              <Link
                key={href}
                to={href}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-md font-medium text-[#344054] hover:bg-[#EFF5FF] hover:text-[#155EEF]"
              >
                {label}
              </Link>
            ))}
          </div>
        )}
      </header>

      {/* Main content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="no-print bg-[#081B33] text-slate-300 mt-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <NexoLogo variant="horizontal" theme="dark" />
            <p className="text-sm text-slate-300 max-w-sm leading-relaxed">
              Một nền tảng. Mọi giải pháp. Kết nối hạ tầng số, website, ERP, AI tự động hóa, Digital Marketing và Marketplace trong một hệ sinh thái.
            </p>
            <form onSubmit={handleNewsletter} className="flex gap-2 max-w-sm">
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Email nhận bản tin công nghệ..."
                className="flex-1 min-w-0 px-3 py-2 text-xs text-white bg-slate-900 border border-slate-700 rounded-md outline-none focus:border-[#2970FF]"
              />
              <button
                type="submit"
                className="px-3.5 py-2 text-xs font-medium text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap shrink-0"
              >
                Đăng ký
              </button>
            </form>
          </div>

          <div className="space-y-2 text-sm">
            <p className="font-semibold text-white mb-3">Dịch vụ & Sản phẩm</p>
            <Link to="/services" className="block hover:text-white">Tất cả 12 nhóm dịch vụ</Link>
            <Link to="/ecosystem" className="block hover:text-white">Hệ sinh thái NEXO</Link>
            <Link to="/marketplace" className="block hover:text-white">Digital Marketplace</Link>
            <Link to="/pricing" className="block hover:text-white">Gói giải pháp & Bảng giá</Link>
            <Link to="/domain-search" className="block hover:text-white">Tra cứu tên miền</Link>
          </div>

          <div className="space-y-2 text-sm">
            <p className="font-semibold text-white mb-3">Tài nguyên & Đối tác</p>
            <Link to="/tools" className="block hover:text-white">20 Công cụ miễn phí</Link>
            <Link to="/ai-advisor" className="block hover:text-white">AI Solution Advisor</Link>
            <Link to="/industries" className="block hover:text-white">20 Giải pháp ngành nghề</Link>
            <Link to="/partners" className="block hover:text-white">Chương trình đối tác</Link>
            <Link to="/affiliate" className="block hover:text-white">Mạng lưới Affiliate</Link>
          </div>

          <div className="space-y-2 text-sm">
            <p className="font-semibold text-white mb-3">Cổng quản trị & Hỗ trợ</p>
            <Link to="/account" className="block hover:text-white">Customer Portal</Link>
            <Link to="/partner" className="block hover:text-white">Partner Portal</Link>
            <Link to="/workspace" className="block hover:text-white">Employee Workspace</Link>
            <Link to="/admin" className="block hover:text-white">Admin Console</Link>
            <Link to="/support" className="block hover:text-white">Trung tâm hỗ trợ</Link>
            <Link to="/developers" className="block hover:text-white">Developer Center</Link>
          </div>
        </div>

        <div className="border-t border-slate-800">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
            <div>
              <p>{dict.footer.copyright}</p>
              <p className="mt-0.5 text-slate-500">{dict.footer.demoNotice}</p>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/about" className="hover:text-white">Giới thiệu</Link>
              <Link to="/contact" className="hover:text-white">Liên hệ</Link>
              <Link to="/status" className="hover:text-white">Trạng thái</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
