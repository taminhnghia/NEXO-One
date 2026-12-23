import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingCart,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  ArrowRight,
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
  Compass,
  BookOpen,
  LifeBuoy,
  Briefcase,
  Layers,
} from 'lucide-react';
import { NexoLogo } from '../components/common/NexoLogo';
import { GlobalSearchModal } from '../components/common/GlobalSearchModal';
import { PageTransition, RouteLoadingFallback } from '../components/common/MotionPrimitives';
import { MobilePublicNav } from '../components/layout/MobilePublicNav';
import { useNexoStore } from '../stores/useNexoStore';
import { useAuth } from '../contexts/AuthContext';
import { useDict } from '../data/translations';
import { ROLE_DEFINITIONS } from '../config/roles';
import { isPlaceholderContactValue } from '../config/env';
import { INTEGRATION_REGISTRY } from '../data/ecosystemV2';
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
  const [scrolled, setScrolled] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');

  const { pathname } = useLocation();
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
  const m = dict.mega;
  const ml = m.links;
  const f = dict.footer;
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  useEffect(() => {
    setMegaOpen(null);
  }, [pathname]);

  useEffect(() => {
    if (!megaOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMegaOpen(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [megaOpen]);

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const roleDef = ROLE_DEFINITIONS[activeRole];
  const closeMobile = useCallback(() => setMobileOpen(false), []);
  const accountHref = member ? '/auth/login' : activeRole === 'visitor' ? '/auth/login' : roleDef.defaultRoute;
  const accountLabel = member
    ? isSuperAdmin
      ? dict.nav.accountSuperAdmin
      : member.displayName
    : activeRole === 'visitor'
      ? dict.nav.login
      : roleDef.group === 'admin'
        ? dict.nav.accountAdmin
        : roleDef.group === 'staff'
          ? dict.nav.accountWorkspace
          : roleDef.group === 'partner'
            ? dict.nav.accountPartner
            : dict.nav.accountPortal;

  const isPathMatch = (prefixes: string[]) =>
    prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  const navBtnClass = (active: boolean) =>
    `nexo-nav-link inline-flex items-center gap-1 px-2.5 py-2 rounded-md text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
      active
        ? 'is-active text-[#155EEF] bg-[#EFF5FF]/80 font-semibold'
        : 'text-[#344054] hover:text-[#155EEF] hover:bg-[#EFF5FF]/60'
    }`;

  const megaItemClass =
    'group/item flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-[12.5px] text-[#344054] hover:text-[#155EEF] hover:bg-[#EFF5FF]/80 transition-colors';

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.includes('@')) {
      addToast({ type: 'error', title: f.newsletterInvalid });
      return;
    }
    addToast({ type: 'success', title: f.newsletterSuccess });
    setNewsletterEmail('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-[#344054]">
      <GlobalSearchModal />

      {/* Tier 1: Compact Utility Top Bar */}
      <div className="no-print bg-[#081B33] text-slate-200 text-[11px]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-8 flex items-center justify-between gap-4 overflow-x-auto">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            {!isPlaceholderContactValue(db.cms.hotline) && <span>{db.cms.hotline}</span>}
            {!isPlaceholderContactValue(db.cms.hotline) && !isPlaceholderContactValue(db.cms.supportEmail) && (
              <span className="text-slate-600" aria-hidden="true">|</span>
            )}
            {!isPlaceholderContactValue(db.cms.supportEmail) && <span>{db.cms.supportEmail}</span>}
            {isPlaceholderContactValue(db.cms.hotline) && isPlaceholderContactValue(db.cms.supportEmail) && (
              <span className="text-slate-300">{dict.nav.preCommercialBar}</span>
            )}
          </div>
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <Link to="/support" className="hidden sm:inline hover:text-white transition-colors">
              {dict.nav.supportCenter}
            </Link>
            <Link to="/status" className="hidden sm:inline hover:text-white transition-colors">
              {dict.nav.systemStatus}
            </Link>
            <select
              aria-label={dict.nav.languageLabel}
              value={locale}
              onChange={(e) => setLocale(e.target.value as Locale)}
              className="bg-transparent text-slate-200 border border-slate-700 hover:border-slate-500 rounded px-1.5 py-0.5 text-[11px] outline-none transition-colors"
            >
              <option value="vi" className="text-[#101828]">VI</option>
              <option value="en" className="text-[#101828]">EN</option>
              <option value="zh" className="text-[#101828]">ZH</option>
              <option value="ja" className="text-[#101828]">JP</option>
            </select>
            <select
              aria-label={dict.nav.currencyLabel}
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="bg-transparent text-slate-200 border border-slate-700 hover:border-slate-500 rounded px-1.5 py-0.5 text-[11px] outline-none transition-colors"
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
        className={`no-print sticky top-0 z-40 border-b transition-all duration-200 ${
          scrolled
            ? 'bg-white/92 backdrop-blur-md border-[#E4E7EC]/90 shadow-[0_8px_24px_-14px_rgba(8,27,51,0.16)]'
            : 'bg-white border-[#E4E7EC]'
        }`}
        onMouseLeave={() => setMegaOpen(null)}
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-[60px] flex items-center justify-between gap-3">
          <Link
            to="/"
            className="shrink-0 transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
            aria-label={dict.nav.homeAria}
          >
            <NexoLogo variant="horizontal" theme="light" />
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label={dict.nav.mainNavAria}
            className="hidden lg:flex items-center gap-0.5 bg-[#F7F9FC]/90 border border-[#E4E7EC]/80 rounded-lg p-1"
          >
            <button
              type="button"
              aria-expanded={megaOpen === 'solutions'}
              onMouseEnter={() => setMegaOpen('solutions')}
              onClick={() => navigate('/solutions')}
              className={navBtnClass(
                megaOpen === 'solutions' || isPathMatch(['/solutions', '/solution-builder', '/ai-advisor', '/compare'])
              )}
            >
              {dict.nav.solutions}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  megaOpen === 'solutions' ? 'rotate-180 text-[#155EEF]' : 'text-[#667085]'
                }`}
              />
            </button>
            <button
              type="button"
              aria-expanded={megaOpen === 'services'}
              onMouseEnter={() => setMegaOpen('services')}
              onClick={() => navigate('/services')}
              className={navBtnClass(
                megaOpen === 'services' || isPathMatch(['/services', '/domains', '/domain-search', '/hosting', '/cloud', '/email', '/websites', '/software', '/marketing', '/creative', '/ai'])
              )}
            >
              {dict.nav.services}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  megaOpen === 'services' ? 'rotate-180 text-[#155EEF]' : 'text-[#667085]'
                }`}
              />
            </button>
            <NavLink
              to="/ecosystem"
              className={({ isActive }) => navBtnClass(isActive || isPathMatch(['/ecosystem', '/integrations']))}
            >
              {dict.nav.products}
            </NavLink>
            <NavLink
              to="/industries"
              className={({ isActive }) => navBtnClass(isActive || isPathMatch(['/industries']))}
            >
              {dict.nav.industries}
            </NavLink>
            <NavLink
              to="/marketplace"
              className={({ isActive }) => navBtnClass(isActive || isPathMatch(['/marketplace']))}
            >
              {dict.nav.marketplace}
            </NavLink>
            <NavLink
              to="/pricing"
              className={({ isActive }) => navBtnClass(isActive)}
            >
              {dict.nav.pricing}
            </NavLink>
            <button
              type="button"
              aria-expanded={megaOpen === 'resources'}
              onMouseEnter={() => setMegaOpen('resources')}
              onClick={() => navigate('/tools')}
              className={navBtnClass(
                megaOpen === 'resources' || isPathMatch(['/tools', '/blog', '/academy', '/portfolio', '/support', '/knowledge-base', '/status', '/developers', '/about', '/contact'])
              )}
            >
              {dict.nav.resources}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  megaOpen === 'resources' ? 'rotate-180 text-[#155EEF]' : 'text-[#667085]'
                }`}
              />
            </button>
            <NavLink
              to="/partners"
              className={({ isActive }) => navBtnClass(isActive || isPathMatch(['/partners', '/affiliate']))}
            >
              {dict.nav.partners}
            </NavLink>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 text-[#344054] hover:text-[#155EEF] hover:bg-[#EFF5FF] rounded-md transition-colors"
              aria-label={dict.nav.searchAria}
            >
              <Search className="w-4 h-4" />
            </button>
            <Link
              to="/cart"
              className="relative p-2 text-[#344054] hover:text-[#155EEF] hover:bg-[#EFF5FF] rounded-md transition-colors"
              aria-label={dict.nav.cartAria}
            >
              <ShoppingCart className="w-4 h-4" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 text-[10px] font-semibold bg-[#155EEF] text-white rounded-full flex items-center justify-center font-mono tabular-nums">
                  {cartCount}
                </span>
              )}
            </Link>
            <Link
              to={accountHref}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[13px] font-medium text-[#344054] hover:text-[#155EEF] hover:bg-[#EFF5FF] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <span className="truncate max-w-[120px]">{accountLabel}</span>
            </Link>
            <Link
              to="/solution-builder"
              className="group hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-white bg-gradient-to-r from-[#155EEF] to-[#2970FF] hover:brightness-105 active:scale-[0.98] rounded-md shadow-[0_6px_16px_-8px_rgba(21,94,239,0.65)] transition-all whitespace-nowrap shrink-0"
            >
              {dict.nav.getStarted}
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden p-2 text-[#344054] hover:text-[#155EEF] hover:bg-[#EFF5FF] rounded-md transition-colors"
              aria-label={dict.nav.mobileMenuOpenAria}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mega Menu Dropdowns */}
        {megaOpen === 'services' && (
          <div className="hidden lg:block absolute inset-x-0 top-full bg-white/98 backdrop-blur-md border-b border-[#E4E7EC] shadow-[0_18px_40px_-20px_rgba(8,27,51,0.22)] nexo-mega-enter">
            <div className="max-w-[1280px] mx-auto px-6 py-5 grid grid-cols-4 gap-5 text-sm">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 px-2 mb-2">
                  <span className="w-6 h-6 rounded-md bg-[#EFF5FF] text-[#155EEF] flex items-center justify-center">
                    <Globe className="w-3.5 h-3.5" />
                  </span>
                  <p className="text-xs font-bold text-[#081B33]">{m.servicesInfraTitle}</p>
                </div>
                <Link to="/domains" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.domainHub}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/domain-search" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.domainLiveSearch}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/domains/pricing" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.domainPricing}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/domains/bulk-search" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.domainBulk}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/hosting" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.hostingFast}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/cloud" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.cloudVps}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/cloud/configurator" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.cloudConfig}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/email" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.businessEmail}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 px-2 mb-2">
                  <span className="w-6 h-6 rounded-md bg-[#EFF5FF] text-[#155EEF] flex items-center justify-center">
                    <Layout className="w-3.5 h-3.5" />
                  </span>
                  <p className="text-xs font-bold text-[#081B33]">{m.servicesWebTitle}</p>
                </div>
                <Link to="/websites" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.webService}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/websites/templates" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.webTemplates}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/websites/builder" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.webBuilder}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/websites/custom-design" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.webCustom}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/websites/maintenance" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.webMaintenance}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/domains/transfer" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.domainTransfer}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/domains/renewal" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.domainRenewal}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 px-2 mb-2">
                  <span className="w-6 h-6 rounded-md bg-teal-50 text-[#008f83] flex items-center justify-center">
                    <Cpu className="w-3.5 h-3.5" />
                  </span>
                  <p className="text-xs font-bold text-[#081B33]">{m.servicesTechTitle}</p>
                </div>
                <Link to="/software" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.softwareSaas}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/software/erp/configurator" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.erpConfig}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/marketing/packages" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.marketingPkg}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/marketing/configurator" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.marketingConfig}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/creative" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.creativeBrand}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/creative/brief" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.creativeBrief}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/ai" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.aiAutomation}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/ai/configurator" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.aiConfig}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
              </div>
              <div className="space-y-2.5">
                <div className="bg-gradient-to-br from-[#081B33] to-[#103059] text-white rounded-lg p-4">
                  <p className="text-xs font-bold text-[#22E1D1]">{m.servicesMarketCardTitle}</p>
                  <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">{m.servicesMarketCardDesc}</p>
                  <Link to="/marketplace/services" onClick={() => setMegaOpen(null)} className="inline-flex items-center gap-1 mt-2.5 text-xs font-semibold text-white hover:text-[#22E1D1] transition-colors">
                    {m.servicesMarketCardCta} <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <Link to="/services" onClick={() => setMegaOpen(null)} className="flex items-center justify-between px-3 py-2 border border-[#E4E7EC] rounded-md text-xs font-semibold text-[#081B33] hover:border-[#155EEF] hover:bg-[#EFF5FF]/60 transition-colors">
                  <span>{m.servicesAll12}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#155EEF]" />
                </Link>
                <Link to="/marketplace/sellers" onClick={() => setMegaOpen(null)} className="flex items-center justify-between px-3 py-2 border border-[#E4E7EC] rounded-md text-xs font-semibold text-[#081B33] hover:border-[#155EEF] hover:bg-[#EFF5FF]/60 transition-colors">
                  <span>{m.servicesSellerDir}</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#155EEF]" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {megaOpen === 'solutions' && (
          <div className="hidden lg:block absolute inset-x-0 top-full bg-white/98 backdrop-blur-md border-b border-[#E4E7EC] shadow-[0_18px_40px_-20px_rgba(8,27,51,0.22)] nexo-mega-enter">
            <div className="max-w-[1280px] mx-auto px-6 py-5 grid grid-cols-3 gap-5">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 px-2 mb-2">
                  <span className="w-6 h-6 rounded-md bg-[#EFF5FF] text-[#155EEF] flex items-center justify-center">
                    <Compass className="w-3.5 h-3.5" />
                  </span>
                  <p className="text-xs font-bold text-[#081B33]">{m.solutionsSizeTitle}</p>
                </div>
                <Link to="/pricing" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.bizPackages}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/solution-builder" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.solutionBuilder}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/ai-advisor" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.aiAdvisor}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/compare" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.compareProducts}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 px-2 mb-2">
                  <span className="w-6 h-6 rounded-md bg-teal-50 text-[#008f83] flex items-center justify-center">
                    <Layers className="w-3.5 h-3.5" />
                  </span>
                  <p className="text-xs font-bold text-[#081B33]">{m.solutionsEcoTitle}</p>
                </div>
                <Link to="/domain-search" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.domainSearch}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/ecosystem" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.ecoLabel} ({INTEGRATION_REGISTRY.length})</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/integrations" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.integrationReg}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/account/assets" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.digitalAssets}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
              </div>
              <div className="bg-gradient-to-br from-[#EFF5FF] to-[#F7F9FC] border border-blue-200/80 rounded-lg p-4">
                <p className="text-sm font-bold text-[#081B33]">{m.solutionsHelperTitle}</p>
                <p className="text-xs text-[#475467] mt-1 leading-relaxed">{m.solutionsHelperDesc}</p>
                <Link
                  to="/ai-advisor"
                  onClick={() => setMegaOpen(null)}
                  className="inline-flex items-center gap-1 mt-3 px-3 py-1.5 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md transition-colors"
                >
                  {m.solutionsHelperCta} <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {megaOpen === 'resources' && (
          <div className="hidden lg:block absolute inset-x-0 top-full bg-white/98 backdrop-blur-md border-b border-[#E4E7EC] shadow-[0_18px_40px_-20px_rgba(8,27,51,0.22)] nexo-mega-enter">
            <div className="max-w-[1280px] mx-auto px-6 py-5 grid grid-cols-3 gap-5 text-sm">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 px-2 mb-2">
                  <span className="w-6 h-6 rounded-md bg-[#EFF5FF] text-[#155EEF] flex items-center justify-center">
                    <BookOpen className="w-3.5 h-3.5" />
                  </span>
                  <p className="text-xs font-bold text-[#081B33]">{m.resourcesToolsTitle}</p>
                </div>
                <Link to="/tools" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.freeTools20}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/blog" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.blogInsights}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/academy" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.academy}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/portfolio" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.portfolio}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 px-2 mb-2">
                  <span className="w-6 h-6 rounded-md bg-teal-50 text-[#008f83] flex items-center justify-center">
                    <LifeBuoy className="w-3.5 h-3.5" />
                  </span>
                  <p className="text-xs font-bold text-[#081B33]">{m.resourcesSupportTitle}</p>
                </div>
                <Link to="/support" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.supportCenter}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/knowledge-base" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.knowledgeBase}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/status" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.systemStatus}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/developers" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.developerCenter}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 px-2 mb-2">
                  <span className="w-6 h-6 rounded-md bg-[#EFF5FF] text-[#155EEF] flex items-center justify-center">
                    <Briefcase className="w-3.5 h-3.5" />
                  </span>
                  <p className="text-xs font-bold text-[#081B33]">{m.resourcesCompanyTitle}</p>
                </div>
                <Link to="/about" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.aboutNexo}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/promotions" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.promotions}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/careers" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.careers}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
                <Link to="/contact" onClick={() => setMegaOpen(null)} className={megaItemClass}><span>{ml.contact}</span><ChevronRight className="w-3 h-3 opacity-0 group-hover/item:opacity-100 transition-opacity" /></Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <MobilePublicNav
        open={mobileOpen}
        onOpen={() => setMobileOpen(true)}
        onClose={closeMobile}
        cartCount={cartCount}
        accountHref={accountHref}
        accountLabel={accountLabel}
        onOpenSearch={() => setSearchOpen(true)}
        locale={locale}
        onLocaleChange={setLocale}
        currency={currency}
        onCurrencyChange={setCurrency}
        currencies={db.currencies}
      />

      {/* Main content */}
      <main className="flex-1">
        <Suspense fallback={<RouteLoadingFallback />}>
          <PageTransition>
            <Outlet />
          </PageTransition>
        </Suspense>
      </main>

      {/* Footer */}
      <footer className="no-print bg-[#081B33] text-slate-300 mt-10 pb-20 lg:pb-0">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-9 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-7">
          <div className="lg:col-span-2 space-y-3.5">
            <NexoLogo variant="horizontal" theme="dark" />
            <p className="text-sm text-slate-300 max-w-sm leading-relaxed">{f.tagline}</p>
            <form onSubmit={handleNewsletter} className="flex gap-2 max-w-sm">
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder={f.newsletterPlaceholder}
                className="flex-1 min-w-0 px-3 py-2 text-xs text-white bg-slate-900 border border-slate-700 rounded-md outline-none focus:border-[#2970FF]"
              />
              <button
                type="submit"
                className="px-3.5 py-2 text-xs font-medium text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap shrink-0 transition-colors"
              >
                {f.newsletterBtn}
              </button>
            </form>
          </div>

          <div className="space-y-1.5 text-sm">
            <p className="font-semibold text-white mb-2.5">{f.colServicesTitle}</p>
            <Link to="/domains" className="block hover:text-white transition-colors">{f.linkDomains}</Link>
            <Link to="/hosting" className="block hover:text-white transition-colors">{f.linkHosting}</Link>
            <Link to="/websites/templates" className="block hover:text-white transition-colors">{f.linkTemplates}</Link>
            <Link to="/software" className="block hover:text-white transition-colors">{f.linkSoftware}</Link>
            <Link to="/marketing/packages" className="block hover:text-white transition-colors">{f.linkMarketing}</Link>
            <Link to="/marketplace/services" className="block hover:text-white transition-colors">{f.linkMarketplace}</Link>
          </div>

          <div className="space-y-1.5 text-sm">
            <p className="font-semibold text-white mb-2.5">{f.colResourcesTitle}</p>
            <Link to="/tools" className="block hover:text-white transition-colors">{f.linkTools}</Link>
            <Link to="/ai-advisor" className="block hover:text-white transition-colors">{f.linkAdvisor}</Link>
            <Link to="/industries" className="block hover:text-white transition-colors">{f.linkIndustries}</Link>
            <Link to="/partners" className="block hover:text-white transition-colors">{f.linkPartners}</Link>
            <Link to="/affiliate" className="block hover:text-white transition-colors">{f.linkAffiliate}</Link>
          </div>

          <div className="space-y-1.5 text-sm">
            <p className="font-semibold text-white mb-2.5">{f.colPortalsTitle}</p>
            <Link to="/account" className="block hover:text-white transition-colors">{ml.portalCustomer}</Link>
            <Link to="/partner" className="block hover:text-white transition-colors">{ml.portalPartner}</Link>
            <Link to="/workspace" className="block hover:text-white transition-colors">{ml.portalWorkspace}</Link>
            <Link to="/admin" className="block hover:text-white transition-colors">{ml.portalAdmin}</Link>
            <Link to="/support" className="block hover:text-white transition-colors">{f.linkSupport}</Link>
            <Link to="/developers" className="block hover:text-white transition-colors">{f.linkDevelopers}</Link>
          </div>
        </div>

        <div className="border-t border-slate-800">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
            <div>
              <p>{f.copyright}</p>
              <p className="mt-0.5 text-slate-500">{f.demoNotice}</p>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/about" className="hover:text-white transition-colors">{f.linkAbout}</Link>
              <Link to="/contact" className="hover:text-white transition-colors">{f.linkContact}</Link>
              <Link to="/status" className="hover:text-white transition-colors">{f.linkStatus}</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
