import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  Grid2x2,
  Home,
  Menu,
  Search,
  ShoppingCart,
  User,
  X,
  ArrowRight,
  Globe,
  Cpu,
  Layers,
  Store,
  LifeBuoy,
  LayoutDashboard,
} from 'lucide-react';
import { NexoLogo } from '../common/NexoLogo';
import type { CurrencyCode, Locale } from '../../types';

interface NavGroup {
  id: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  links: Array<{ label: string; to: string }>;
}

const MOBILE_NAV_GROUPS: NavGroup[] = [
  {
    id: 'infra',
    title: 'Tên miền & Hạ tầng số',
    icon: Globe,
    links: [
      { label: 'Trung tâm Tên miền', to: '/domains' },
      { label: 'Tra cứu tên miền trực tiếp', to: '/domain-search' },
      { label: 'Bảng giá đuôi tên miền', to: '/domains/pricing' },
      { label: 'Tra cứu hàng loạt', to: '/domains/bulk-search' },
      { label: 'Hosting tốc độ cao', to: '/hosting' },
      { label: 'Cloud VPS & Server', to: '/cloud' },
      { label: 'Email doanh nghiệp', to: '/email' },
    ],
  },
  {
    id: 'solutions',
    title: 'Website, Phần mềm & AI',
    icon: Cpu,
    links: [
      { label: 'Kho mẫu Website (30+)', to: '/websites/templates' },
      { label: 'Website Configurator', to: '/websites/builder' },
      { label: 'Phần mềm & NEXO ERP', to: '/software' },
      { label: 'Gói Digital Marketing', to: '/marketing/packages' },
      { label: 'Creative Studio', to: '/creative' },
      { label: 'AI & Tự động hóa', to: '/ai' },
      { label: 'AI Solution Advisor V2', to: '/ai-advisor' },
      { label: 'Tự cấu hình giải pháp (Builder)', to: '/solution-builder' },
    ],
  },
  {
    id: 'ecosystem',
    title: 'Hệ sinh thái & 25 Ngành nghề',
    icon: Layers,
    links: [
      { label: 'Hệ sinh thái NEXO ONE', to: '/ecosystem' },
      { label: 'Integration Registry', to: '/integrations' },
      { label: '25 Giải pháp ngành nghề', to: '/industries' },
      { label: 'Tất cả 12 nhóm dịch vụ', to: '/services' },
      { label: 'Bảng giá & So sánh', to: '/pricing' },
    ],
  },
  {
    id: 'marketplace',
    title: 'Marketplace & Đối tác',
    icon: Store,
    links: [
      { label: 'Sàn dịch vụ Multi-Vendor', to: '/marketplace/services' },
      { label: 'Danh bạ Nhà bán', to: '/marketplace/sellers' },
      { label: 'Digital Marketplace', to: '/marketplace' },
      { label: 'Chương trình Đối tác & Affiliate', to: '/partners' },
      { label: 'Đăng ký làm Đối tác', to: '/partners/register' },
    ],
  },
  {
    id: 'support',
    title: 'Tài nguyên & Hỗ trợ',
    icon: LifeBuoy,
    links: [
      { label: '20 Công cụ miễn phí', to: '/tools' },
      { label: 'Trung tâm hỗ trợ', to: '/support' },
      { label: 'Cơ sở tri thức (KB)', to: '/knowledge-base' },
      { label: 'Trạng thái hệ thống', to: '/status' },
      { label: 'Liên hệ', to: '/contact' },
    ],
  },
  {
    id: 'portals',
    title: 'Cổng quản trị (Portals)',
    icon: LayoutDashboard,
    links: [
      { label: 'Customer Portal', to: '/account' },
      { label: 'Partner Portal', to: '/partner' },
      { label: 'Employee Workspace', to: '/workspace' },
      { label: 'Admin Console', to: '/admin' },
      { label: 'Automation Center', to: '/admin/automation' },
      { label: 'Readiness Center', to: '/admin/system/readiness' },
    ],
  },
];

interface MobilePublicNavProps {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  cartCount: number;
  accountHref: string;
  accountLabel: string;
  onOpenSearch: () => void;
  locale: Locale;
  onLocaleChange: (l: Locale) => void;
  currency: CurrencyCode;
  onCurrencyChange: (c: CurrencyCode) => void;
  currencies: Array<{ code: string }>;
}

export const MobilePublicNav: React.FC<MobilePublicNavProps> = ({
  open,
  onOpen,
  onClose,
  cartCount,
  accountHref,
  accountLabel,
  onOpenSearch,
  locale,
  onLocaleChange,
  currency,
  onCurrencyChange,
  currencies,
}) => {
  const { pathname } = useLocation();
  const [expandedGroup, setExpandedGroup] = useState<string>('infra');

  // Auto-close drawer on route change
  useEffect(() => {
    onClose();
  }, [pathname, onClose]);

  // Escape key & body scroll lock when drawer is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  return (
    <>
      {/* Slide-over Mobile Drawer */}
      {open && (
        <div className="no-print lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-[#081B33]/55 backdrop-blur-[2px] nexo-backdrop-enter"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Drawer panel */}
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu điều hướng di động"
            className="relative ml-auto w-[88%] max-w-[360px] h-full bg-white shadow-2xl flex flex-col nexo-drawer-enter"
          >
            {/* Drawer Header */}
            <div className="h-[60px] px-4 flex items-center justify-between border-b border-[#E4E7EC] shrink-0">
              <Link to="/" onClick={onClose} aria-label="NEXO ONE Trang chủ" className="transition-transform duration-200 active:scale-[0.98]">
                <NexoLogo variant="horizontal" theme="light" />
              </Link>
              <button
                onClick={onClose}
                className="p-2 -mr-2 text-[#344054] hover:text-[#081B33] hover:bg-[#EFF5FF] rounded-md transition-colors"
                aria-label="Đóng menu di động"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Search & Primary CTAs */}
            <div className="p-3.5 border-b border-[#E4E7EC] space-y-2.5 shrink-0 bg-[#F7F9FC]/80">
              <button
                onClick={() => {
                  onClose();
                  onOpenSearch();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 bg-white border border-[#E4E7EC] rounded-lg text-xs text-[#667085] hover:border-[#155EEF] transition-colors text-left"
              >
                <Search className="w-4 h-4 text-[#155EEF] shrink-0" />
                <span className="truncate">Tìm dịch vụ, tên miền, 25 ngành nghề...</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <Link
                  to={accountHref}
                  onClick={onClose}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#081B33] bg-white border border-[#E4E7EC] rounded-md hover:border-[#155EEF] transition-colors"
                >
                  <User className="w-3.5 h-3.5 text-[#155EEF] shrink-0" />
                  <span className="truncate">{accountLabel}</span>
                </Link>
                <Link
                  to="/solution-builder"
                  onClick={onClose}
                  className="group inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#155EEF] to-[#2970FF] hover:brightness-105 rounded-md transition-all"
                >
                  <span>Xây giải pháp</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>

            {/* Scrollable Accordion Menu Groups */}
            <nav className="flex-1 overflow-y-auto px-3 py-2.5 space-y-1.5">
              {MOBILE_NAV_GROUPS.map((group) => {
                const Icon = group.icon;
                const isExpanded = expandedGroup === group.id;
                return (
                  <div
                    key={group.id}
                    className={`border rounded-lg overflow-hidden bg-white transition-colors ${
                      isExpanded ? 'border-[#155EEF]/40 shadow-[0_4px_14px_-8px_rgba(21,94,239,0.22)]' : 'border-[#E4E7EC]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedGroup(isExpanded ? '' : group.id)}
                      aria-expanded={isExpanded}
                      className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left text-[13px] font-semibold text-[#081B33] hover:bg-[#F7F9FC] transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                            isExpanded ? 'bg-[#155EEF] text-white' : 'bg-[#EFF5FF] text-[#155EEF]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <span className="truncate">{group.title}</span>
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#667085] shrink-0 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180 text-[#155EEF]' : ''
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="border-t border-[#E4E7EC] bg-[#F7F9FC]/70 py-1 px-2 space-y-0.5 nexo-accordion-enter">
                        {group.links.map((link) => (
                          <NavLink
                            key={link.to}
                            to={link.to}
                            onClick={onClose}
                            className={({ isActive }) =>
                              `block px-3 py-1.5 text-[13px] rounded-md transition-all ${
                                isActive
                                  ? 'bg-[#EFF5FF] text-[#155EEF] font-semibold translate-x-0.5'
                                  : 'text-[#344054] hover:bg-white hover:text-[#155EEF] hover:translate-x-0.5'
                              }`
                            }
                          >
                            {link.label}
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            {/* Drawer Footer: Locale & Currency */}
            <div className="p-4 border-t border-[#E4E7EC] bg-[#F7F9FC] flex items-center justify-between gap-3 shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="flex items-center gap-2 flex-1">
                <label htmlFor="mobile-locale" className="text-[11px] font-medium text-[#667085]">
                  Ngôn ngữ
                </label>
                <select
                  id="mobile-locale"
                  value={locale}
                  onChange={(e) => onLocaleChange(e.target.value as Locale)}
                  className="flex-1 px-2 py-1.5 text-xs font-medium bg-white border border-[#E4E7EC] rounded-md text-[#101828]"
                >
                  <option value="vi">VI</option>
                  <option value="en">EN</option>
                  <option value="zh">ZH</option>
                  <option value="ja">JA</option>
                </select>
              </div>
              <div className="flex items-center gap-2 flex-1">
                <label htmlFor="mobile-currency" className="text-[11px] font-medium text-[#667085]">
                  Tiền tệ
                </label>
                <select
                  id="mobile-currency"
                  value={currency}
                  onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
                  className="flex-1 px-2 py-1.5 text-xs font-medium bg-white border border-[#E4E7EC] rounded-md text-[#101828]"
                >
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Fixed Bottom Navigation Bar (Mobile only) */}
      <nav
        aria-label="Thanh điều hướng nhanh di động"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E4E7EC] shadow-[0_-4px_16px_rgba(8,27,51,0.06)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                isActive ? 'text-[#155EEF] font-semibold' : 'text-[#667085] active:text-[#081B33]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute top-0 inset-x-3 h-0.5 bg-[#155EEF] rounded-b-full" />}
                <Home className="w-5 h-5" />
                <span>Trang chủ</span>
              </>
            )}
          </NavLink>

          <NavLink
            to="/services"
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                isActive ? 'text-[#155EEF] font-semibold' : 'text-[#667085] active:text-[#081B33]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute top-0 inset-x-3 h-0.5 bg-[#155EEF] rounded-b-full" />}
                <Grid2x2 className="w-5 h-5" />
                <span>Dịch vụ</span>
              </>
            )}
          </NavLink>

          <button
            type="button"
            onClick={onOpenSearch}
            className="flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-[#667085] active:text-[#155EEF]"
            aria-label="Tìm kiếm nhanh"
          >
            <span className="w-9 h-9 -mt-3 rounded-full bg-[#155EEF] text-white flex items-center justify-center shadow-md">
              <Search className="w-4 h-4" />
            </span>
            <span className="-mt-0.5">Tìm kiếm</span>
          </button>

          <NavLink
            to="/cart"
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                isActive ? 'text-[#155EEF] font-semibold' : 'text-[#667085] active:text-[#081B33]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && <span className="absolute top-0 inset-x-3 h-0.5 bg-[#155EEF] rounded-b-full" />}
                <span className="relative">
                  <ShoppingCart className="w-5 h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 text-[9px] font-bold bg-[#155EEF] text-white rounded-full flex items-center justify-center font-mono tabular-nums">
                      {cartCount > 99 ? '99+' : cartCount}
                    </span>
                  )}
                </span>
                <span>Giỏ hàng</span>
              </>
            )}
          </NavLink>

          <button
            type="button"
            onClick={onOpen}
            className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
              open ? 'text-[#155EEF] font-semibold' : 'text-[#667085] active:text-[#081B33]'
            }`}
            aria-label="Mở menu đầy đủ"
            aria-expanded={open}
          >
            {open && <span className="absolute top-0 inset-x-3 h-0.5 bg-[#155EEF] rounded-b-full" />}
            <Menu className="w-5 h-5" />
            <span>Menu</span>
          </button>
        </div>
      </nav>
    </>
  );
};
