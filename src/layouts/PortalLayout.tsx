import React, { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, Sun, Moon, ArrowLeft, ShieldAlert, Building2 } from 'lucide-react';
import { NexoLogo } from '../components/common/NexoLogo';
import { NotificationBell } from '../components/common/NotificationBell';
import { PageTransition, RouteLoadingFallback } from '../components/common/MotionPrimitives';
import { useNexoStore } from '../stores/useNexoStore';
import { ROLE_DEFINITIONS } from '../config/roles';

export interface PortalNavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}

interface PortalLayoutProps {
  title: string;
  area: 'account' | 'partner' | 'workspace' | 'admin' | 'super_admin';
  navItems: PortalNavItem[];
  showOrgSwitcher?: boolean;
}

export const PortalLayout: React.FC<PortalLayoutProps> = ({
  title,
  area,
  navItems,
  showOrgSwitcher = false,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const activeRole = useNexoStore((s) => s.activeRole);
  const setActiveRole = useNexoStore((s) => s.setActiveRole);
  const activeOrgId = useNexoStore((s) => s.activeOrgId);
  const setActiveOrgId = useNexoStore((s) => s.setActiveOrgId);
  const organizations = useNexoStore((s) => s.db.organizations);
  const darkMode = useNexoStore((s) => s.darkMode);
  const toggleDarkMode = useNexoStore((s) => s.toggleDarkMode);
  const location = useLocation();

  useEffect(() => {
    if (!sidebarOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [sidebarOpen]);

  const roleDef = ROLE_DEFINITIONS[activeRole];
  const allowed =
    (area === 'account' && roleDef.canAccessAccount) ||
    (area === 'partner' && roleDef.canAccessPartner) ||
    (area === 'workspace' && roleDef.canAccessWorkspace) ||
    (area === 'admin' && roleDef.canAccessAdmin) ||
    (area === 'super_admin' && roleDef.canAccessSuperAdmin);

  if (!allowed) {
    return (
      <div className="min-h-screen bg-[#F7F9FC] dark:bg-[#0B1220] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-8 text-center">
          <ShieldAlert className="w-10 h-10 text-[#DC2626] mx-auto" />
          <h1 className="mt-4 text-xl font-bold text-[#101828] dark:text-white">Access Denied — Không có quyền truy cập</h1>
          <p className="mt-2 text-sm text-[#667085] dark:text-slate-400">
            Vai trò hiện tại (<strong>{roleDef.label}</strong>) không có quyền truy cập khu vực <strong>{title}</strong>.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              to="/"
              className="px-4 py-2 text-sm font-medium border border-[#E4E7EC] dark:border-slate-700 rounded-md text-[#344054] dark:text-slate-200 hover:bg-[#F7F9FC] dark:hover:bg-slate-800"
            >
              Về trang chủ
            </Link>
            <button
              onClick={() =>
                setActiveRole(
                  area === 'super_admin'
                    ? 'super_admin'
                    : area === 'admin'
                    ? 'admin'
                    : area === 'workspace'
                    ? 'sales_executive'
                    : area === 'partner'
                    ? 'partner'
                    : 'org_owner'
                )
              }
              className="px-4 py-2 text-sm font-medium text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md"
            >
              Chuyển vai trò phù hợp (Demo)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F7F9FC] dark:bg-[#0B1220] text-[#344054] dark:text-slate-200">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen w-[256px] shrink-0 bg-white dark:bg-[#0F172A] border-r border-[#E4E7EC] dark:border-slate-800 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#E4E7EC] dark:border-slate-800">
          <Link to="/" className="shrink-0">
            <NexoLogo variant="horizontal" theme={darkMode ? 'dark' : 'light'} />
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-[#667085]"
            aria-label="Đóng menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-[#E4E7EC] dark:border-slate-800 space-y-2.5">
          <div>
            <p className="text-xs font-semibold text-[#155EEF] dark:text-[#60A5FA]">{title}</p>
            <p className="text-[11px] text-[#667085] dark:text-slate-400 mt-0.5 truncate">{roleDef.label}</p>
          </div>
          {showOrgSwitcher && (
            <div className="sm:hidden flex items-center gap-1.5 px-2.5 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-[#F7F9FC] dark:bg-slate-800">
              <Building2 className="w-3.5 h-3.5 text-[#155EEF] shrink-0" />
              <select
                aria-label="Chọn doanh nghiệp (di động)"
                value={activeOrgId}
                onChange={(e) => setActiveOrgId(e.target.value)}
                className="flex-1 bg-transparent text-xs font-medium text-[#101828] dark:text-white outline-none min-w-0"
              >
                {organizations.map((org) => (
                  <option key={org.id} value={org.id} className="text-[#101828]">
                    {org.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 text-sm rounded-md transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#EFF5FF] dark:bg-slate-800 text-[#155EEF] dark:text-[#60A5FA] font-medium'
                      : 'text-[#344054] dark:text-slate-300 hover:bg-[#F7F9FC] dark:hover:bg-slate-800/60'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E4E7EC] dark:border-slate-800">
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#667085] dark:text-slate-400 hover:text-[#155EEF] rounded-md"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Quay về website chính
          </Link>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 h-16 px-4 sm:px-6 bg-white dark:bg-[#0F172A] border-b border-[#E4E7EC] dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#344054] dark:text-slate-200 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 rounded-md"
              aria-label="Mở menu bên"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs text-[#667085] dark:text-slate-400 truncate">
                {title} / {location.pathname.split('/').filter(Boolean).slice(1).join(' / ') || 'Tổng quan'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {showOrgSwitcher && (
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 border border-[#E4E7EC] dark:border-slate-700 rounded-md bg-[#F7F9FC] dark:bg-slate-800">
                <Building2 className="w-3.5 h-3.5 text-[#155EEF] shrink-0" />
                <select
                  aria-label="Chọn doanh nghiệp"
                  value={activeOrgId}
                  onChange={(e) => setActiveOrgId(e.target.value)}
                  className="bg-transparent text-xs font-medium text-[#101828] dark:text-white outline-none max-w-[160px]"
                >
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id} className="text-[#101828]">
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              onClick={toggleDarkMode}
              className="p-2 text-[#344054] dark:text-slate-300 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 rounded-md"
              aria-label="Chuyển giao diện sáng tối"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto pb-24 lg:pb-6">
          <Suspense fallback={<RouteLoadingFallback />}>
            <PageTransition>
              <Outlet />
            </PageTransition>
          </Suspense>
        </main>

        {/* Mobile Bottom Navigation Bar for all portals */}
        <nav
          aria-label={`Điều hướng nhanh ${title}`}
          className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-t border-[#E4E7EC] dark:border-slate-800 shadow-[0_-4px_16px_rgba(8,27,51,0.06)] pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5 h-16">
            {navItems.slice(0, 4).map((item) => {
              const Icon = item.icon;
              const shortLabel =
                item.label.length > 14
                  ? item.label.split('&')[0].trim().split(' ').slice(0, 2).join(' ')
                  : item.label;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `relative flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition-colors ${
                      isActive
                        ? 'text-[#155EEF] dark:text-[#60A5FA] font-semibold'
                        : 'text-[#667085] dark:text-slate-400'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute top-0 inset-x-2.5 h-0.5 bg-[#155EEF] dark:bg-[#60A5FA] rounded-b-full" />
                      )}
                      <Icon className="w-5 h-5 shrink-0" />
                      <span className="truncate max-w-full">{shortLabel}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Mở đầy đủ menu"
              className={`relative flex flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition-colors ${
                sidebarOpen
                  ? 'text-[#155EEF] dark:text-[#60A5FA] font-semibold'
                  : 'text-[#667085] dark:text-slate-400'
              }`}
            >
              <Menu className="w-5 h-5 shrink-0" />
              <span>Menu</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
};
