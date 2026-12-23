import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Search,
  ChevronDown,
  Globe,
  Server,
  Layout,
  Cpu,
  TrendingUp,
  Check,
  ShieldCheck,
  Layers,
  Headphones,
  Wallet,
  Compass,
  Package,
  BarChart3,
  Building2,
  Briefcase,
  Handshake,
  Sparkles,
  Wrench,
  BookOpen,
  ChevronsUpDown,
  ExternalLink,
} from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { useDict } from '../../data/translations';
import { CATEGORY_ICON_MAP } from '../../layouts/PublicLayout';
import { FREE_TOOLS_CATALOG } from '../../data/seeds/contentSeed';
import { DOMAIN_EXTENSIONS } from '../../utils/validators';
import { formatMoney } from '../../utils/format';
import { StatusText } from '../../components/common/StatusText';
import { HeroBannerCarousel } from '../../components/home/HeroBannerCarousel';
import {
  CLIENT_REFERENCE_PROJECTS,
  INDUSTRY_SOLUTIONS_25,
  INTEGRATION_REGISTRY,
} from '../../data/ecosystemV2';
import {
  BUSINESS_SOLUTION_PACKAGES_10,
  REF_PROJECT_CLASSIFICATION,
  SHOWCASE_CLASSIFICATION_META,
  SUPERSTORE_SOLUTION_GROUPS,
  type SuperstoreGroupKey,
} from '../../data/superstoreV31';

const GROUP_ICON_MAP: Record<SuperstoreGroupKey, React.FC<{ className?: string }>> = {
  infrastructure: Server,
  web: Layout,
  software: Building2,
  ai: Cpu,
  marketing: TrendingUp,
  marketplace: Package,
  partners: Handshake,
  ecosystem: Layers,
};

const NEED_ROUTES = [
  '/pricing',
  '/services/branding-creative',
  '/services/ecommerce-operations',
  '/services/erp-business-solutions',
  '/services/digital-marketing',
  '/services/ai-automation',
  '/services/it-managed-services',
  '/ai-advisor',
] as const;

const COMMITMENT_ICONS = [Compass, Wallet, Layers, BarChart3, ShieldCheck, Headphones] as const;

interface AccordionBlockProps {
  id: string;
  icon: React.FC<{ className?: string }>;
  eyebrow: string;
  title: string;
  summary: string;
  countLabel: string;
  isOpen: boolean;
  onToggle: (id: string) => void;
  expandLabel: string;
  collapseLabel: string;
  actionHref?: string;
  actionLabel?: string;
  children: React.ReactNode;
}

const AccordionBlock: React.FC<AccordionBlockProps> = ({
  id,
  icon: Icon,
  eyebrow,
  title,
  summary,
  countLabel,
  isOpen,
  onToggle,
  expandLabel,
  collapseLabel,
  actionHref,
  actionLabel,
  children,
}) => {
  return (
    <section
      id={id}
      className={`bg-white border rounded-xl transition-colors duration-200 overflow-hidden ${
        isOpen ? 'border-[#155EEF]/50 shadow-[0_12px_32px_-20px_rgba(8,27,51,0.16)]' : 'border-[#E4E7EC] hover:border-[#C5D1E4]'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-3.5">
        <button
          type="button"
          onClick={() => onToggle(id)}
          aria-expanded={isOpen}
          aria-controls={`${id}-panel`}
          className="flex items-start sm:items-center gap-3.5 text-left flex-1 min-w-0 group focus:outline-none"
        >
          <span
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
              isOpen ? 'bg-[#155EEF] text-white' : 'bg-[#EFF5FF] text-[#155EEF] group-hover:bg-[#155EEF]/15'
            }`}
          >
            <Icon className="w-4 h-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="text-[11px] font-mono font-semibold text-[#155EEF] uppercase tracking-wider">
                {eyebrow}
              </span>
              <span className="text-[11px] font-mono text-[#667085]">{countLabel}</span>
            </div>
            <h2 className="text-sm sm:text-base font-bold text-[#081B33] group-hover:text-[#155EEF] transition-colors mt-0.5 truncate">
              {title}
            </h2>
            <p className="text-xs text-[#667085] mt-0.5 line-clamp-1">{summary}</p>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0 pl-12 sm:pl-0">
          {actionHref && actionLabel && (
            <Link
              to={actionHref}
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#475467] hover:text-[#155EEF] transition-colors whitespace-nowrap"
            >
              {actionLabel}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => onToggle(id)}
            aria-expanded={isOpen}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap ${
              isOpen
                ? 'bg-[#081B33] text-white border-[#081B33]'
                : 'bg-[#F7F9FC] text-[#081B33] border-[#E4E7EC] hover:border-[#155EEF] hover:text-[#155EEF]'
            }`}
          >
            {isOpen ? collapseLabel : expandLabel}
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      <div
        id={`${id}-panel`}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-[#E4E7EC] bg-[#F7F9FC]/35">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
};

const ALL_PANEL_IDS = [
  'ecosystem',
  'catalog',
  'packages',
  'industries',
  'showcase',
  'marketplace',
  'tools',
  'process',
  'resources',
] as const;

export const HomePage: React.FC = () => {
  const db = useNexoStore((s) => s.db);
  const locale = useNexoStore((s) => s.locale);
  const currency = useNexoStore((s) => s.currency);
  const dict = useDict(locale);
  const h = dict.home;
  const p = h.panels;
  const navigate = useNavigate();

  const [domainInput, setDomainInput] = useState('');
  const [domainExt, setDomainExt] = useState<string>('.com');
  const [searchTab, setSearchTab] = useState<'domain' | 'website' | 'hosting' | 'marketplace' | 'software'>('domain');
  const [universalQuery, setUniversalQuery] = useState('');

  const [openPanels, setOpenPanels] = useState<Record<string, boolean>>({});
  const [ecoFilter, setEcoFilter] = useState<string>('ALL');
  const [catalogTab, setCatalogTab] = useState<'categories' | 'needs'>('categories');
  const [marketTab, setMarketTab] = useState<'templates' | 'services' | 'assets'>('templates');
  const [resourceTab, setResourceTab] = useState<'blog' | 'faq'>('faq');
  const [openFaqId, setOpenFaqId] = useState<string | null>(db.faqs[0]?.id || null);

  const togglePanel = (id: string) => {
    setOpenPanels((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openCount = ALL_PANEL_IDS.filter((id) => Boolean(openPanels[id])).length;
  const allExpanded = openCount === ALL_PANEL_IDS.length;

  const toggleAllPanels = () => {
    if (allExpanded) {
      setOpenPanels({});
    } else {
      const next: Record<string, boolean> = {};
      for (const id of ALL_PANEL_IDS) next[id] = true;
      setOpenPanels(next);
    }
  };

  const handleDomainSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = domainInput.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
    navigate(`/domain-search?q=${encodeURIComponent(cleaned || 'nexoone')}&ext=${encodeURIComponent(domainExt)}`);
  };

  const handleUniversalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = universalQuery.trim();
    if (searchTab === 'domain') {
      const cleaned = q.toLowerCase().replace(/^https?:\/\//, '').split('/')[0];
      navigate(`/domain-search?q=${encodeURIComponent(cleaned || 'nexoone')}&ext=${encodeURIComponent(domainExt)}`);
    } else if (searchTab === 'website') {
      navigate(`/websites/templates${q ? `?q=${encodeURIComponent(q)}` : ''}`);
    } else if (searchTab === 'hosting') {
      navigate('/hosting');
    } else if (searchTab === 'marketplace') {
      navigate('/marketplace/services');
    } else {
      navigate('/software');
    }
  };

  const liveEcoSites = useMemo(() => INTEGRATION_REGISTRY.filter((e) => e.publicWebsiteUrl), []);
  const ecoFilteredList =
    ecoFilter === 'ALL'
      ? INTEGRATION_REGISTRY
      : INTEGRATION_REGISTRY.filter((e) => e.status === ecoFilter);

  const marketplaceAssets = useMemo(() => db.products.filter((pr) => pr.categoryId === 'CAT-12').slice(0, 6), [db.products]);
  const activeTemplates = useMemo(() => db.v12.websiteTemplates.filter((t) => t.status === 'active'), [db.v12.websiteTemplates]);
  const publishedServices = useMemo(
    () => db.v12.marketplaceListings.filter((l) => l.listingStatus === 'Published'),
    [db.v12.marketplaceListings]
  );

  const showcaseItems = useMemo(() => {
    const sociviEntry = INTEGRATION_REGISTRY.find((e) => e.id === 'INT-ECO-11');
    const items: Array<{
      id: string;
      name: string;
      subtitle: string;
      industry: string;
      url: string;
      classification: 'CLIENT_PROJECT' | 'INTERNAL_PRODUCT';
      thumbnailUrl?: string;
    }> = CLIENT_REFERENCE_PROJECTS.map((r) => ({
      id: r.id,
      name: r.name,
      subtitle: r.tagline,
      industry: r.industryGroup,
      url: r.liveUrl,
      classification: REF_PROJECT_CLASSIFICATION[r.id] === 'INTERNAL_PRODUCT' ? 'INTERNAL_PRODUCT' : 'CLIENT_PROJECT',
      thumbnailUrl: r.thumbnailUrl,
    }));
    if (sociviEntry && sociviEntry.publicWebsiteUrl) {
      items.unshift({
        id: sociviEntry.id,
        name: sociviEntry.name,
        subtitle: 'AI Social Automation OS — Create. Automate. Publish. Convert.',
        industry: sociviEntry.category,
        url: sociviEntry.publicWebsiteUrl,
        classification: 'INTERNAL_PRODUCT',
        thumbnailUrl: sociviEntry.thumbnailUrl,
      });
    }
    return items;
  }, []);

  const fmtCount = (tpl: string, vars: Record<string, string | number>) =>
    Object.entries(vars).reduce((acc, [k, v]) => acc.replace(`{${k}}`, String(v)), tpl);

  return (
    <div className="space-y-5 pb-4">
      {/* 01. 3-SLIDE INTERACTIVE HERO BANNER CAROUSEL */}
      <section className="border-b border-[#E4E7EC]">
        <HeroBannerCarousel />

        {/* 02. COMPACT UNIFIED SEARCH STRIP */}
        <div className="bg-white border-t border-[#E4E7EC]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <form onSubmit={handleUniversalSearch} className="flex-1 flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
              <div className="flex flex-wrap gap-1 shrink-0">
                {(['domain', 'website', 'hosting', 'marketplace', 'software'] as const).map((keyId) => (
                  <button
                    key={keyId}
                    type="button"
                    onClick={() => setSearchTab(keyId)}
                    className={`px-2.5 py-1.5 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                      searchTab === keyId ? 'bg-[#081B33] text-white' : 'text-[#475467] bg-[#F7F9FC] hover:text-[#081B33]'
                    }`}
                  >
                    {h.searchTabs[keyId]}
                  </button>
                ))}
              </div>
              <div className="flex flex-1 gap-2 min-w-0">
                <input
                  value={universalQuery}
                  onChange={(e) => setUniversalQuery(e.target.value)}
                  placeholder={h.searchPlaceholders[searchTab]}
                  className="flex-1 min-w-0 px-3 py-1.5 text-xs text-[#101828] bg-[#F7F9FC] border border-[#D0D5DD] rounded-md outline-none focus:bg-white focus:border-[#155EEF]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap shrink-0 transition-colors"
                >
                  <Search className="w-3.5 h-3.5" /> {h.searchBtn}
                </button>
              </div>
            </form>
            <div className="hidden xl:flex items-center gap-3 text-[11px] font-mono text-[#667085] shrink-0">
              <span>{INTEGRATION_REGISTRY.length} {h.statsPlatforms}</span>
              <span>·</span>
              <span>{showcaseItems.length} {h.statsCaseStudies}</span>
            </div>
          </div>
        </div>

        {/* Live Ecosystem Marquee Strip */}
        <div className="relative z-10 border-t border-[#E4E7EC] bg-[#F7F9FC]/90 py-2">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex items-center gap-3">
            <Link
              to="/ecosystem"
              className="text-[11px] font-bold uppercase tracking-wider text-[#081B33] hover:text-[#155EEF] whitespace-nowrap shrink-0"
            >
              {h.marqueeLabel}
            </Link>
            <div className="nexo-marquee flex-1 min-w-0">
              <div className="nexo-marquee-track gap-2.5 pr-2.5">
                {[...liveEcoSites, ...liveEcoSites].map((eco, idx) => (
                  <Link
                    key={`${eco.id}-${idx}`}
                    to={`/ecosystem/${eco.slug}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded text-[11px] font-medium text-[#081B33] hover:text-[#155EEF] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span className="font-semibold">{eco.name}</span>
                    <span className="font-mono text-[#667085]">
                      {eco.publicWebsiteUrl?.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 03. SLIM DOMAIN SEARCH BAR */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="bg-[#081B33] text-white rounded-xl px-4 sm:px-5 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="shrink-0">
            <p className="text-sm font-bold tracking-tight flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#00B8A9]" />
              {h.domainBarTitle}
            </p>
            <p className="text-[11px] text-slate-300 mt-0.5">{h.domainBarSubtitle}</p>
          </div>
          <form onSubmit={handleDomainSubmit} className="flex-1 max-w-2xl flex flex-col sm:flex-row gap-2">
            <input
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder={dict.sections.domainPlaceholder}
              className="flex-1 min-w-0 px-3 py-2 text-xs text-[#101828] bg-white rounded-md outline-none focus:ring-2 focus:ring-[#2970FF]"
            />
            <select
              aria-label={h.domainExtAria}
              value={domainExt}
              onChange={(e) => setDomainExt(e.target.value)}
              className="px-2.5 py-2 text-xs text-[#101828] bg-white rounded-md outline-none sm:w-24 font-mono"
            >
              {DOMAIN_EXTENSIONS.map((ext) => (
                <option key={ext} value={ext}>{ext}</option>
              ))}
            </select>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md whitespace-nowrap shrink-0 transition-colors"
            >
              {dict.sections.domainButton}
            </button>
          </form>
        </div>
      </section>

      {/* 04. EIGHT SOLUTION CATEGORIES (DIGITAL BUSINESS SUPERSTORE) */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-2 mb-3">
          <div>
            <p className="text-[11px] font-mono font-semibold text-[#155EEF] uppercase tracking-wider">
              {dict.superstore.eyebrow}
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-[#081B33] tracking-tight">
              {dict.superstore.heading}
            </h2>
          </div>
          <Link to="/services" className="text-xs font-semibold text-[#155EEF] hover:underline inline-flex items-center gap-1">
            {dict.superstore.viewAll} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {SUPERSTORE_SOLUTION_GROUPS.map((grp) => {
            const Icon = GROUP_ICON_MAP[grp.key] || Package;
            const locGrp = dict.superstore.groups[grp.key];
            return (
              <Link
                key={grp.id}
                to={grp.href}
                className="group nexo-card-lift bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 flex flex-col justify-between gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="w-7 h-7 rounded-md bg-[#EFF5FF] text-[#155EEF] group-hover:bg-[#155EEF] group-hover:text-white flex items-center justify-center transition-colors">
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[10px] font-mono text-[#667085]">{grp.order}</span>
                </div>
                <div className="mt-1">
                  <h3 className="text-xs sm:text-sm font-bold text-[#081B33] group-hover:text-[#155EEF] transition-colors truncate">
                    {locGrp.name}
                  </h3>
                  <p className="text-[11px] text-[#667085] line-clamp-1 mt-0.5">{locGrp.tagline}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* EXPANDABLE EXECUTIVE DIRECTORY */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#081B33]">{h.directoryHeading}</h2>
            <p className="text-xs text-[#667085]">{h.directorySub}</p>
          </div>
          <button
            type="button"
            onClick={toggleAllPanels}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#081B33] bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-md transition-colors whitespace-nowrap"
          >
            <ChevronsUpDown className="w-3.5 h-3.5 text-[#155EEF]" />
            {allExpanded ? h.collapseAll : `${h.expandAll} (${openCount}/${ALL_PANEL_IDS.length})`}
          </button>
        </div>

        {/* 05. ECOSYSTEM MASTER REGISTRY */}
        <AccordionBlock
          id="ecosystem"
          icon={Layers}
          eyebrow={p.ecosystem.eyebrow}
          title={p.ecosystem.title}
          summary={p.ecosystem.summary}
          countLabel={fmtCount(p.ecosystem.count, { n: INTEGRATION_REGISTRY.length, live: liveEcoSites.length })}
          isOpen={Boolean(openPanels.ecosystem)}
          onToggle={togglePanel}
          expandLabel={h.expandLabel}
          collapseLabel={h.collapseLabel}
          actionHref="/ecosystem"
          actionLabel={p.ecosystem.action}
        >
          <div className="flex flex-wrap items-center gap-1.5 mb-3">
            {['ALL', 'External Link', 'Manual Fulfillment', 'Coming Soon', 'Draft'].map((fKey) => (
              <button
                key={fKey}
                type="button"
                onClick={() => setEcoFilter(fKey)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
                  ecoFilter === fKey
                    ? 'bg-[#081B33] text-white border-[#081B33]'
                    : 'bg-white text-[#344054] border-[#E4E7EC] hover:border-[#155EEF]'
                }`}
              >
                {fKey === 'ALL' ? `${h.allFilter} (${INTEGRATION_REGISTRY.length})` : h.ecoStatuses[fKey] || fKey}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {ecoFilteredList.map((eco) => (
              <div key={eco.id} className="bg-white border border-[#E4E7EC] hover:border-[#155EEF]/60 rounded-lg p-3.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[#667085]">{eco.code}</span>
                    <StatusText status={eco.status} />
                  </div>
                  <Link to={`/ecosystem/${eco.slug}`} className="block">
                    <h3 className="text-sm font-bold text-[#081B33] hover:text-[#155EEF] mt-1">{eco.name}</h3>
                  </Link>
                  <p className="text-[11px] font-medium text-[#155EEF]">{eco.category}</p>
                  <p className="text-xs text-[#344054] mt-1.5 line-clamp-2 leading-relaxed">{eco.summary}</p>
                </div>
                <div className="mt-3 pt-2 border-t border-[#E4E7EC] flex items-center justify-between gap-2 text-xs">
                  {eco.publicWebsiteUrl && eco.publicWebsiteUrl.startsWith('https://') ? (
                    <a
                      href={eco.publicWebsiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#155EEF] font-semibold hover:underline truncate inline-flex items-center gap-1"
                    >
                      {eco.publicWebsiteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-[#667085] truncate">{eco.billingModel}</span>
                  )}
                  <Link to={`/ecosystem/${eco.slug}`} className="font-semibold text-[#081B33] hover:text-[#155EEF] shrink-0">
                    {h.detailLink}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </AccordionBlock>

        {/* 06. CATALOG & NEEDS */}
        <AccordionBlock
          id="catalog"
          icon={Package}
          eyebrow={p.catalog.eyebrow}
          title={p.catalog.title}
          summary={p.catalog.summary}
          countLabel={fmtCount(p.catalog.count, { n: db.products.length })}
          isOpen={Boolean(openPanels.catalog)}
          onToggle={togglePanel}
          expandLabel={h.expandLabel}
          collapseLabel={h.collapseLabel}
          actionHref="/services"
          actionLabel={p.catalog.action}
        >
          <div className="inline-flex p-1 bg-white border border-[#E4E7EC] rounded-lg mb-3">
            <button
              type="button"
              onClick={() => setCatalogTab('categories')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                catalogTab === 'categories' ? 'bg-[#081B33] text-white' : 'text-[#475467]'
              }`}
            >
              {p.catalog.tabCat}
            </button>
            <button
              type="button"
              onClick={() => setCatalogTab('needs')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                catalogTab === 'needs' ? 'bg-[#081B33] text-white' : 'text-[#475467]'
              }`}
            >
              {p.catalog.tabNeeds}
            </button>
          </div>

          {catalogTab === 'categories' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {db.categories.filter((c) => c.isVisible).map((cat) => {
                const Icon = CATEGORY_ICON_MAP[cat.icon] || Package;
                const count = db.products.filter((pr) => pr.categoryId === cat.id && pr.isPublished).length;
                return (
                  <Link
                    key={cat.id}
                    to={`/services/${cat.slug}`}
                    className="group bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <Icon className="w-4 h-4 text-[#155EEF]" />
                        <span className="text-[11px] font-mono text-[#667085]">{count} {h.serviceUnitSuffix}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#081B33] group-hover:text-[#155EEF] mt-2">
                        {locale === 'vi' ? cat.name : cat.nameEn || cat.name}
                      </h3>
                      <p className="text-xs text-[#667085] mt-1 line-clamp-2">{cat.description}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {h.needs.map((n, idx) => (
                <Link
                  key={n.title}
                  to={NEED_ROUTES[idx] || '/services'}
                  className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 transition-colors"
                >
                  <span className="text-[11px] font-mono text-[#667085]">0{idx + 1}.</span>
                  <h3 className="text-sm font-semibold text-[#081B33] mt-1">{n.title}</h3>
                  <p className="text-xs text-[#667085] mt-1 leading-relaxed">{n.desc}</p>
                </Link>
              ))}
            </div>
          )}
        </AccordionBlock>

        {/* 07. 10 RECOMMENDED BUSINESS SOLUTION PACKAGES */}
        <AccordionBlock
          id="packages"
          icon={Briefcase}
          eyebrow={p.packages.eyebrow}
          title={p.packages.title}
          summary={p.packages.summary}
          countLabel={p.packages.count}
          isOpen={Boolean(openPanels.packages)}
          onToggle={togglePanel}
          expandLabel={h.expandLabel}
          collapseLabel={h.collapseLabel}
          actionHref="/solution-builder"
          actionLabel={p.packages.action}
        >
          <p className="text-xs text-[#475467] mb-3">{p.packages.notice}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {BUSINESS_SOLUTION_PACKAGES_10.map((pkg) => (
              <div
                key={pkg.packageId}
                className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 flex flex-col justify-between gap-2.5 transition-colors"
              >
                <div>
                  <span className="text-[10px] font-mono text-[#667085]">{pkg.packageId}</span>
                  <h3 className="text-sm font-bold text-[#081B33] mt-0.5">{pkg.name}</h3>
                  <p className="text-[11px] font-medium text-[#155EEF]">{pkg.segment}</p>
                  <p className="text-xs text-[#475467] mt-1.5 line-clamp-2 leading-relaxed">{pkg.scopeSummary}</p>
                  <p className="text-[11px] text-[#667085] mt-2">
                    {h.includedLabel} <span className="font-mono">{pkg.includedProducts.length}</span> {h.coreItemsSuffix}
                  </p>
                </div>
                <div className="pt-2 border-t border-[#E4E7EC] flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold text-[#D97706]">{h.quoteOnlyLabel}</span>
                  <Link
                    to={`/quote?pkg=${encodeURIComponent(pkg.packageId)}`}
                    className="text-[11px] font-semibold text-[#155EEF] hover:underline whitespace-nowrap"
                  >
                    {h.contactConsult}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </AccordionBlock>

        {/* 08. 25 INDUSTRY SOLUTIONS */}
        <AccordionBlock
          id="industries"
          icon={Building2}
          eyebrow={p.industries.eyebrow}
          title={p.industries.title}
          summary={p.industries.summary}
          countLabel={fmtCount(p.industries.count, { n: INDUSTRY_SOLUTIONS_25.length })}
          isOpen={Boolean(openPanels.industries)}
          onToggle={togglePanel}
          expandLabel={h.expandLabel}
          collapseLabel={h.collapseLabel}
          actionHref="/industries"
          actionLabel={p.industries.action}
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {INDUSTRY_SOLUTIONS_25.map((ind) => (
              <Link
                key={ind.id}
                to={`/industries/${ind.slug}`}
                className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3 transition-colors"
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-mono text-[#667085]">
                  <span>{ind.code}</span>
                  <span className="truncate">{ind.group}</span>
                </div>
                <p className="text-xs font-semibold text-[#081B33] mt-1">{ind.name}</p>
              </Link>
            ))}
          </div>
        </AccordionBlock>

        {/* 09. DIGITAL SHOWCASE CENTER */}
        <AccordionBlock
          id="showcase"
          icon={Sparkles}
          eyebrow={p.showcase.eyebrow}
          title={p.showcase.title}
          summary={p.showcase.summary}
          countLabel={fmtCount(p.showcase.count, { n: showcaseItems.length })}
          isOpen={Boolean(openPanels.showcase)}
          onToggle={togglePanel}
          expandLabel={h.expandLabel}
          collapseLabel={h.collapseLabel}
          actionHref="/portfolio"
          actionLabel={p.showcase.action}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {showcaseItems.map((item) => {
              const clsMeta = SHOWCASE_CLASSIFICATION_META[item.classification];
              return (
                <a
                  key={item.id}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg overflow-hidden flex flex-col justify-between transition-colors"
                >
                  <div className="p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-[#155EEF] truncate">{item.industry}</span>
                      <span className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded border shrink-0 ${clsMeta.badgeClass}`}>
                        {clsMeta.label}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#081B33] group-hover:text-[#155EEF] transition-colors">
                      {item.name}
                    </h3>
                    <p className="text-xs text-[#667085] line-clamp-2">{item.subtitle}</p>
                  </div>
                  <div className="px-3.5 py-2 border-t border-[#E4E7EC] bg-[#F7F9FC]/60 flex items-center justify-between text-[11px] font-mono text-[#475467]">
                    <span className="truncate">{item.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
                    <ExternalLink className="w-3 h-3 shrink-0 group-hover:text-[#155EEF]" />
                  </div>
                </a>
              );
            })}
          </div>
        </AccordionBlock>

        {/* 10. MARKETPLACE & TEMPLATES */}
        <AccordionBlock
          id="marketplace"
          icon={Layout}
          eyebrow={p.marketplace.eyebrow}
          title={p.marketplace.title}
          summary={p.marketplace.summary}
          countLabel={fmtCount(p.marketplace.count, { tpl: activeTemplates.length, svc: publishedServices.length })}
          isOpen={Boolean(openPanels.marketplace)}
          onToggle={togglePanel}
          expandLabel={h.expandLabel}
          collapseLabel={h.collapseLabel}
          actionHref="/marketplace/services"
          actionLabel={p.marketplace.action}
        >
          <div className="inline-flex flex-wrap p-1 bg-white border border-[#E4E7EC] rounded-lg mb-3 gap-1">
            {([
              ['templates', fmtCount(p.marketplace.tabTpl, { n: activeTemplates.length })],
              ['services', fmtCount(p.marketplace.tabSvc, { n: publishedServices.length })],
              ['assets', fmtCount(p.marketplace.tabAssets, { n: marketplaceAssets.length })],
            ] as const).map(([tab, lbl]) => (
              <button
                key={tab}
                type="button"
                onClick={() => setMarketTab(tab)}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                  marketTab === tab ? 'bg-[#081B33] text-white' : 'text-[#475467]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {marketTab === 'templates' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {activeTemplates.slice(0, 4).map((tpl) => (
                <div key={tpl.id} className="bg-white border border-[#E4E7EC] rounded-lg p-3.5 flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-mono text-[#667085]">{tpl.templateCode} · {tpl.industryName}</p>
                    <h3 className="text-sm font-bold text-[#081B33] mt-1">{tpl.name}</h3>
                    <p className="text-xs text-[#667085] mt-1 line-clamp-2">{tpl.tagline}</p>
                  </div>
                  <div className="pt-2 border-t border-[#E4E7EC] flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[#155EEF]">{formatMoney(tpl.implementationPrice, currency, db.currencies)}</span>
                    <Link to={`/websites/templates/${tpl.slug}`} className="font-semibold text-[#081B33] hover:text-[#155EEF]">
                      {h.chooseLabel}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {marketTab === 'services' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {publishedServices.slice(0, 6).map((item) => {
                const minPrice = item.packages.length ? Math.min(...item.packages.map((pk) => pk.price)) : 0;
                return (
                  <Link
                    key={item.id}
                    to={`/marketplace/services/${item.slug}`}
                    className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 flex flex-col justify-between transition-colors"
                  >
                    <div>
                      <p className="text-[11px] text-[#667085]">{item.category} · {item.sellerName}</p>
                      <h3 className="text-sm font-semibold text-[#081B33] mt-1">{item.title}</h3>
                    </div>
                    <p className="text-xs font-mono font-bold text-[#155EEF] mt-2">
                      {h.fromPricePrefix} {formatMoney(minPrice, currency, db.currencies)}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}

          {marketTab === 'assets' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {marketplaceAssets.slice(0, 3).map((item) => (
                <Link
                  key={item.id}
                  to={`/marketplace/${item.slug}`}
                  className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 transition-colors"
                >
                  <p className="text-[11px] text-[#667085]">{item.subcategory}</p>
                  <h3 className="text-sm font-semibold text-[#081B33] mt-1">
                    {locale === 'vi' ? item.name : item.nameEn || item.name}
                  </h3>
                  <p className="text-xs font-mono font-bold text-[#155EEF] mt-2">
                    {formatMoney(item.basePrice, currency, db.currencies)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </AccordionBlock>

        {/* 11. FREE TOOLS */}
        <AccordionBlock
          id="tools"
          icon={Wrench}
          eyebrow={p.tools.eyebrow}
          title={p.tools.title}
          summary={p.tools.summary}
          countLabel={fmtCount(p.tools.count, { n: FREE_TOOLS_CATALOG.length })}
          isOpen={Boolean(openPanels.tools)}
          onToggle={togglePanel}
          expandLabel={h.expandLabel}
          collapseLabel={h.collapseLabel}
          actionHref="/tools"
          actionLabel={p.tools.action}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {FREE_TOOLS_CATALOG.slice(0, 8).map((tool) => (
              <Link
                key={tool.code}
                to={`/tools/${tool.slug}`}
                className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 transition-colors"
              >
                <p className="text-[10px] font-mono text-[#667085]">{tool.code} · {tool.category}</p>
                <p className="text-xs font-semibold text-[#081B33] mt-1">{tool.name}</p>
                <p className="text-[11px] text-[#667085] mt-1 line-clamp-2">{tool.description}</p>
              </Link>
            ))}
          </div>
        </AccordionBlock>

        {/* 12. PROCESS & WHY NEXO */}
        <AccordionBlock
          id="process"
          icon={ShieldCheck}
          eyebrow={p.process.eyebrow}
          title={p.process.title}
          summary={p.process.summary}
          countLabel={p.process.count}
          isOpen={Boolean(openPanels.process)}
          onToggle={togglePanel}
          expandLabel={h.expandLabel}
          collapseLabel={h.collapseLabel}
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mb-4">
            {h.processSteps.map((step, i) => (
              <div key={step} className="bg-white border border-[#E4E7EC] rounded-lg p-3">
                <p className="text-[11px] font-mono font-semibold text-[#155EEF]">0{i + 1}.</p>
                <p className="text-xs font-semibold text-[#081B33] mt-1">{step}</p>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {h.commitments.map((item, idx) => {
              const Icon = COMMITMENT_ICONS[idx] || ShieldCheck;
              return (
                <div key={item.title} className="flex items-start gap-2.5 bg-white border border-[#E4E7EC] rounded-lg p-3">
                  <Icon className="w-4 h-4 text-[#155EEF] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs font-semibold text-[#081B33]">{item.title}</h3>
                    <p className="text-[11px] text-[#667085] mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </AccordionBlock>

        {/* 13. RESOURCES & FAQ */}
        <AccordionBlock
          id="resources"
          icon={BookOpen}
          eyebrow={p.resources.eyebrow}
          title={p.resources.title}
          summary={p.resources.summary}
          countLabel={fmtCount(p.resources.count, { blog: db.blogPosts.length, faq: db.faqs.length })}
          isOpen={Boolean(openPanels.resources)}
          onToggle={togglePanel}
          expandLabel={h.expandLabel}
          collapseLabel={h.collapseLabel}
          actionHref="/knowledge-base"
          actionLabel={p.resources.action}
        >
          <div className="inline-flex p-1 bg-white border border-[#E4E7EC] rounded-lg mb-3">
            <button
              type="button"
              onClick={() => setResourceTab('faq')}
              className={`px-3 py-1 text-xs font-semibold rounded-md ${
                resourceTab === 'faq' ? 'bg-[#081B33] text-white' : 'text-[#475467]'
              }`}
            >
              {p.resources.tabFaq}
            </button>
            <button
              type="button"
              onClick={() => setResourceTab('blog')}
              className={`px-3 py-1 text-xs font-semibold rounded-md ${
                resourceTab === 'blog' ? 'bg-[#081B33] text-white' : 'text-[#475467]'
              }`}
            >
              {p.resources.tabBlog}
            </button>
          </div>

          {resourceTab === 'faq' ? (
            <div className="divide-y divide-[#E4E7EC] bg-white border border-[#E4E7EC] rounded-lg">
              {db.faqs.slice(0, 6).map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full px-4 py-3 text-left flex items-center justify-between gap-3"
                    >
                      <span className="text-xs sm:text-sm font-semibold text-[#081B33]">{faq.question}</span>
                      <ChevronDown className={`w-4 h-4 text-[#667085] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-3 text-xs text-[#344054] leading-relaxed">{faq.answer}</div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {db.blogPosts.slice(0, 3).map((post) => (
                <Link
                  key={post.id}
                  to={`/blog/${post.slug}`}
                  className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3.5 transition-colors"
                >
                  <p className="text-[11px] text-[#667085]">{post.category} · {post.readTime}</p>
                  <h3 className="text-xs sm:text-sm font-semibold text-[#081B33] mt-1 leading-snug">{post.title}</h3>
                  <p className="text-[11px] text-[#667085] mt-1 line-clamp-2">{post.excerpt}</p>
                </Link>
              ))}
            </div>
          )}
        </AccordionBlock>
      </div>

      {/* COMPACT DUAL ACTION CARDS (Partner + Solution Finder) */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="bg-[#081B33] text-white rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono text-[#00B8A9] uppercase tracking-wider">{h.finderCard.eyebrow}</p>
            <h2 className="text-lg font-bold mt-1">{h.finderCard.title}</h2>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{h.finderCard.desc}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/ai-advisor"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#081B33] bg-[#00B8A9] hover:bg-teal-300 rounded-md transition-colors"
            >
              {h.finderCard.primaryCta} <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white border border-slate-600 hover:border-white rounded-md transition-colors"
            >
              {h.finderCard.secondaryCta}
            </Link>
          </div>
        </div>

        <div className="bg-[#EFF5FF] border border-blue-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono text-[#155EEF] uppercase tracking-wider">{h.partnerCard.eyebrow}</p>
            <h2 className="text-lg font-bold text-[#081B33] mt-1">{h.partnerCard.title}</h2>
            <p className="text-xs text-[#344054] mt-1.5 leading-relaxed">{h.partnerCard.desc}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/partners"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#155EEF] hover:bg-[#2970FF] rounded-md transition-colors"
            >
              {h.partnerCard.primaryCta} <Check className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/partner"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#081B33] bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-md transition-colors"
            >
              {h.partnerCard.secondaryCta}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
