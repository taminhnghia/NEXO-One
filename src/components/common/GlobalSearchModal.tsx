import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Clock, ArrowRight, Filter } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { formatMoney } from '../../utils/format';
import { useDict } from '../../data/translations';
import {
  executePublicSearch,
  sanitizeSearchHistoryTerm,
  type PublicSearchFilters,
} from '../../services/publicSearchProjection';

export const GlobalSearchModal: React.FC = () => {
  const open = useNexoStore((s) => s.searchOpen);
  const setOpen = useNexoStore((s) => s.setSearchOpen);
  const db = useNexoStore((s) => s.db);
  const locale = useNexoStore((s) => s.locale);
  const currency = useNexoStore((s) => s.currency);
  const addSearchHistory = useNexoStore((s) => s.addSearchHistory);
  const dict = useDict(locale);
  const s = dict.searchModal;

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [availability, setAvailability] = useState<NonNullable<PublicSearchFilters['availability']>>('all');
  const [billingCycle, setBillingCycle] = useState<NonNullable<PublicSearchFilters['billingCycle']>>('all');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query), 120);
    return () => window.clearTimeout(t);
  }, [query]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const results = useMemo(() => {
    if (!debouncedQuery.trim()) return null;
    return executePublicSearch({
      query: debouncedQuery,
      products: db.products,
      categories: db.categories,
      knowledgeArticles: db.knowledgeArticles,
      blogPosts: db.blogPosts,
      locale,
      filters: {
        availability,
        billingCycle,
      },
    });
  }, [debouncedQuery, db.products, db.categories, db.knowledgeArticles, db.blogPosts, locale, availability, billingCycle]);

  if (!open) return null;

  const go = (href: string) => {
    const safeTerm = sanitizeSearchHistoryTerm(query);
    if (safeTerm) addSearchHistory(safeTerm);
    setOpen(false);
    navigate(href);
  };

  const suggested = s.suggestedTerms;
  const safeHistory = db.searchHistory
    .map((h) => sanitizeSearchHistoryTerm(h))
    .filter((x): x is string => x !== null)
    .slice(0, 6);

  return (
    <div
      className="no-print fixed inset-0 z-[100] bg-black/50 flex items-start justify-center pt-16 px-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-700 rounded-lg overflow-hidden shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E4E7EC] dark:border-slate-700">
          <Search className="w-5 h-5 text-[#667085] shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={s.placeholder}
            className="flex-1 bg-transparent text-sm text-[#101828] dark:text-white placeholder:text-[#667085] outline-none"
          />
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded border transition-colors ${
              showFilters || availability !== 'all' || billingCycle !== 'all'
                ? 'border-[#155EEF] text-[#155EEF] bg-[#EFF5FF] dark:bg-slate-800'
                : 'border-[#E4E7EC] dark:border-slate-700 text-[#667085] hover:text-[#101828] dark:hover:text-white'
            }`}
            aria-label={dict.common.filter}
          >
            <Filter className="w-3 h-3" />
            {dict.common.filter}
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1 text-[#667085] hover:text-[#101828] dark:hover:text-white"
            aria-label={s.closeLabel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 bg-[#F7F9FC] dark:bg-slate-900 border-b border-[#E4E7EC] dark:border-slate-700 text-xs">
            <label className="flex items-center gap-1.5 text-[#475467] dark:text-slate-300">
              <span>{s.filterAvailability}:</span>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value as NonNullable<PublicSearchFilters['availability']>)}
                className="px-2 py-1 rounded border border-[#E4E7EC] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#101828] dark:text-white"
              >
                <option value="all">{s.filterAll}</option>
                <option value="available">{s.filterAvailable}</option>
                <option value="consultation_only">{s.filterQuoteOnly}</option>
                <option value="coming_soon">{s.filterComingSoon}</option>
              </select>
            </label>
            <label className="flex items-center gap-1.5 text-[#475467] dark:text-slate-300">
              <span>{s.filterBilling}:</span>
              <select
                value={billingCycle}
                onChange={(e) => setBillingCycle(e.target.value as NonNullable<PublicSearchFilters['billingCycle']>)}
                className="px-2 py-1 rounded border border-[#E4E7EC] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#101828] dark:text-white"
              >
                <option value="all">{s.filterAll}</option>
                <option value="monthly">{dict.common.monthly}</option>
                <option value="quarterly">{dict.common.quarterly}</option>
                <option value="annually">{dict.common.annually}</option>
                <option value="one_time">{dict.common.oneTime}</option>
                <option value="project">{dict.common.project}</option>
                <option value="custom_quote">{s.quoteBadge}</option>
              </select>
            </label>
          </div>
        )}

        <div className="max-h-[420px] overflow-y-auto p-4 space-y-5">
          {!results ? (
            <>
              {safeHistory.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#667085] mb-2">{s.recentTitle}</p>
                  <div className="flex flex-wrap gap-2">
                    {safeHistory.map((h) => (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setQuery(h)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#344054] dark:text-slate-200 bg-[#F7F9FC] dark:bg-slate-800 border border-[#E4E7EC] dark:border-slate-700 rounded-md hover:border-[#155EEF]"
                      >
                        <Clock className="w-3 h-3 text-[#667085]" />
                        {h}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <p className="text-xs font-semibold text-[#667085] mb-2">{s.suggestedTitle}</p>
                <div className="flex flex-wrap gap-2">
                  {suggested.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="px-3 py-1.5 text-xs text-[#155EEF] bg-[#EFF5FF] dark:bg-slate-800 rounded-md hover:bg-blue-100 dark:hover:bg-slate-700"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              {results.totalCount === 0 ? (
                <p className="text-sm text-[#667085] py-8 text-center">
                  {s.emptyPrefix} &ldquo;{debouncedQuery}&rdquo;.
                </p>
              ) : (
                <>
                  {results.products.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#667085] mb-2">{s.groupProducts}</p>
                      <div className="divide-y divide-[#E4E7EC] dark:divide-slate-800 border border-[#E4E7EC] dark:border-slate-700 rounded-md">
                        {results.products.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => go(`/services/${p.categorySlug || 'all'}/${p.slug}`)}
                            className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#F7F9FC] dark:hover:bg-slate-800"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#101828] dark:text-white truncate">
                                {locale === 'vi' ? p.name : p.nameEn || p.name}
                              </p>
                              <p className="text-xs text-[#667085]">
                                {p.categoryName} · {p.serviceType}
                              </p>
                            </div>
                            <span className="text-xs font-mono tabular-nums font-medium text-[#155EEF] shrink-0">
                              {p.priceStatus === 'APPROVED_PRICE' && p.displayPrice !== null
                                ? formatMoney(p.displayPrice, currency, db.currencies)
                                : s.quoteBadge}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.ecosystem.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#667085] mb-2">{s.groupEcosystem}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {results.ecosystem.map((eco) => (
                          <button
                            key={eco.id}
                            type="button"
                            onClick={() => go(`/ecosystem/${eco.slug}`)}
                            className="text-left px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md hover:border-[#155EEF]"
                          >
                            <p className="text-sm font-medium text-[#101828] dark:text-white">{eco.name}</p>
                            <p className="text-xs text-[#667085] truncate">
                              {eco.status} · {eco.category}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.packages.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#667085] mb-2">{s.groupPackages}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {results.packages.map((pkg) => (
                          <button
                            key={pkg.packageId}
                            type="button"
                            onClick={() => go(`/quote?pkg=${encodeURIComponent(pkg.packageId)}`)}
                            className="text-left px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md hover:border-[#155EEF]"
                          >
                            <p className="text-xs font-semibold text-[#101828] dark:text-white">{pkg.name}</p>
                            <p className="text-[11px] text-[#667085] truncate">
                              {pkg.segment} · {s.quoteBadge}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.industries.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#667085] mb-2">{s.groupIndustries}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {results.industries.map((ind) => (
                          <button
                            key={ind.id}
                            type="button"
                            onClick={() => go(`/industries/${ind.slug}`)}
                            className="text-left px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md hover:border-[#155EEF]"
                          >
                            <p className="text-sm font-medium text-[#101828] dark:text-white">{ind.name}</p>
                            <p className="text-xs text-[#667085] truncate">
                              {ind.group} · {ind.code}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.categories.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#667085] mb-2">{s.groupCategories}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {results.categories.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => go(`/services/${c.slug}`)}
                            className="flex items-center justify-between px-3 py-2 text-left border border-[#E4E7EC] dark:border-slate-700 rounded-md hover:border-[#155EEF]"
                          >
                            <span className="text-sm font-medium text-[#101828] dark:text-white">
                              {locale === 'vi' ? c.name : c.nameEn || c.name}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#667085]" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.tools.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#667085] mb-2">{s.groupTools}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {results.tools.map((t) => (
                          <button
                            key={t.code}
                            type="button"
                            onClick={() => go(`/tools/${t.slug}`)}
                            className="text-left px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md hover:border-[#155EEF]"
                          >
                            <p className="text-sm font-medium text-[#101828] dark:text-white">{t.name}</p>
                            <p className="text-xs text-[#667085] truncate">{t.description}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.articles.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#667085] mb-2">{s.groupArticles}</p>
                      <div className="divide-y divide-[#E4E7EC] dark:divide-slate-800 border border-[#E4E7EC] dark:border-slate-700 rounded-md">
                        {results.articles.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => go(a.href)}
                            className="w-full text-left px-3.5 py-2 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 flex items-center justify-between gap-2"
                          >
                            <span className="text-sm text-[#101828] dark:text-white truncate">{a.title}</span>
                            <span className="text-xs text-[#667085] shrink-0">
                              {a.kind === 'guide' ? s.badgeGuide : s.badgeBlog}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
