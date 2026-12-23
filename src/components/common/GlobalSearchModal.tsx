import React, { useMemo, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Clock, ArrowRight } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { FREE_TOOLS_CATALOG } from '../../data/seeds/contentSeed';
import { INDUSTRY_SOLUTIONS_25, INTEGRATION_REGISTRY } from '../../data/ecosystemV2';
import { formatMoney } from '../../utils/format';
import { matchesVietnameseSearch } from '../../utils/vietnameseSearch';
import { BUSINESS_SOLUTION_PACKAGES_10 } from '../../data/superstoreV31';

export const GlobalSearchModal: React.FC = () => {
  const open = useNexoStore((s) => s.searchOpen);
  const setOpen = useNexoStore((s) => s.setSearchOpen);
  const db = useNexoStore((s) => s.db);
  const currency = useNexoStore((s) => s.currency);
  const addSearchHistory = useNexoStore((s) => s.addSearchHistory);
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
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
    const q = debouncedQuery;
    const products = db.products
      .filter((p) => p.isPublished && matchesVietnameseSearch(`${p.name} ${p.nameEn} ${p.subcategory} ${p.code}`, q))
      .slice(0, 6);
    const categories = db.categories
      .filter((c) => c.isVisible && matchesVietnameseSearch(`${c.name} ${c.nameEn} ${c.description}`, q))
      .slice(0, 4);
    const ecosystem = INTEGRATION_REGISTRY.filter((e) =>
      matchesVietnameseSearch(`${e.name} ${e.category} ${e.summary} ${e.code}`, q)
    ).slice(0, 4);
    const industries = INDUSTRY_SOLUTIONS_25.filter((ind) =>
      matchesVietnameseSearch(`${ind.name} ${ind.group} ${ind.summary} ${ind.code}`, q)
    ).slice(0, 4);
    const packages = BUSINESS_SOLUTION_PACKAGES_10.filter((pkg) =>
      matchesVietnameseSearch(`${pkg.name} ${pkg.segment} ${pkg.industryFocus} ${pkg.scopeSummary}`, q)
    ).slice(0, 3);
    const tools = FREE_TOOLS_CATALOG.filter((t) => matchesVietnameseSearch(`${t.name} ${t.description} ${t.category}`, q)).slice(0, 4);
    const articles = [
      ...db.knowledgeArticles.filter((k) => matchesVietnameseSearch(`${k.title} ${k.summary}`, q)).slice(0, 3).map((k) => ({ title: k.title, sub: 'Hướng dẫn', href: `/knowledge-base` })),
      ...db.blogPosts.filter((b) => matchesVietnameseSearch(`${b.title} ${b.excerpt}`, q)).slice(0, 3).map((b) => ({ title: b.title, sub: 'Blog', href: `/blog/${b.slug}` })),
    ];
    return { products, categories, ecosystem, industries, packages, tools, articles };
  }, [debouncedQuery, db]);

  if (!open) return null;

  const go = (href: string) => {
    if (query.trim()) addSearchHistory(query);
    setOpen(false);
    navigate(href);
  };

  const suggested = ['Business Hosting', 'Website doanh nghiệp', 'NEXO ERP', 'n8n', 'SEO', 'ROAS', 'AI Chatbot'];

  return (
    <div className="no-print fixed inset-0 z-[100] bg-black/50 flex items-start justify-center pt-16 px-4" onClick={() => setOpen(false)}>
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
            placeholder="Tìm dịch vụ, sản phẩm, công cụ, hướng dẫn (có dấu hoặc không dấu)..."
            className="flex-1 bg-transparent text-sm text-[#101828] dark:text-white placeholder:text-[#667085] outline-none"
          />
          <button onClick={() => setOpen(false)} className="p-1 text-[#667085] hover:text-[#101828] dark:hover:text-white" aria-label="Đóng tìm kiếm">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-4 space-y-5">
          {!results ? (
            <>
              {db.searchHistory.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#667085] mb-2">Tìm kiếm gần đây</p>
                  <div className="flex flex-wrap gap-2">
                    {db.searchHistory.map((h) => (
                      <button
                        key={h}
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
                <p className="text-xs font-semibold text-[#667085] mb-2">Gợi ý tìm kiếm nhanh</p>
                <div className="flex flex-wrap gap-2">
                  {suggested.map((s) => (
                    <button
                      key={s}
                      onClick={() => setQuery(s)}
                      className="px-3 py-1.5 text-xs text-[#155EEF] bg-[#EFF5FF] dark:bg-slate-800 rounded-md hover:bg-blue-100 dark:hover:bg-slate-700"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              {results.products.length === 0 &&
              results.categories.length === 0 &&
              results.ecosystem.length === 0 &&
              results.industries.length === 0 &&
              results.packages.length === 0 &&
              results.tools.length === 0 &&
              results.articles.length === 0 ? (
                <p className="text-sm text-[#667085] py-8 text-center">Không tìm thấy kết quả cho &ldquo;{debouncedQuery}&rdquo;.</p>
              ) : (
                <>
                  {results.products.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#667085] mb-2">Dịch vụ & Sản phẩm</p>
                      <div className="divide-y divide-[#E4E7EC] dark:divide-slate-800 border border-[#E4E7EC] dark:border-slate-700 rounded-md">
                        {results.products.map((p) => {
                          const cat = db.categories.find((c) => c.id === p.categoryId);
                          return (
                            <button
                              key={p.id}
                              onClick={() => go(`/services/${cat?.slug || 'all'}/${p.slug}`)}
                              className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#F7F9FC] dark:hover:bg-slate-800"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-[#101828] dark:text-white truncate">{p.name}</p>
                                <p className="text-xs text-[#667085]">{cat?.name} · {p.serviceType}</p>
                              </div>
                              <span className="text-xs font-mono tabular-nums font-medium text-[#155EEF] shrink-0">
                                {p.requiresQuote ? 'Báo giá' : formatMoney(p.basePrice, currency, db.currencies)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {results.ecosystem.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#667085] mb-2">Hệ sinh thái &amp; Tích hợp</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {results.ecosystem.map((eco) => (
                          <button
                            key={eco.id}
                            onClick={() => go(`/ecosystem/${eco.slug}`)}
                            className="text-left px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md hover:border-[#155EEF]"
                          >
                            <p className="text-sm font-medium text-[#101828] dark:text-white">{eco.name}</p>
                            <p className="text-xs text-[#667085] truncate">{eco.status} · {eco.category}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.packages.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#667085] mb-2">Gói giải pháp doanh nghiệp (V3.1)</p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {results.packages.map((pkg) => (
                          <button
                            key={pkg.packageId}
                            onClick={() => go(`/quote?pkg=${encodeURIComponent(pkg.packageId)}`)}
                            className="text-left px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md hover:border-[#155EEF]"
                          >
                            <p className="text-xs font-semibold text-[#101828] dark:text-white">{pkg.name}</p>
                            <p className="text-[11px] text-[#667085] truncate">{pkg.segment} · CONTACT_FOR_QUOTE</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.industries.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#667085] mb-2">Giải pháp theo Ngành (25 mẫu)</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {results.industries.map((ind) => (
                          <button
                            key={ind.id}
                            onClick={() => go(`/industries/${ind.slug}`)}
                            className="text-left px-3 py-2 border border-[#E4E7EC] dark:border-slate-700 rounded-md hover:border-[#155EEF]"
                          >
                            <p className="text-sm font-medium text-[#101828] dark:text-white">{ind.name}</p>
                            <p className="text-xs text-[#667085] truncate">{ind.group} · {ind.code}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.categories.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#667085] mb-2">Danh mục</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {results.categories.map((c) => (
                          <button
                            key={c.id}
                            onClick={() => go(`/services/${c.slug}`)}
                            className="flex items-center justify-between px-3 py-2 text-left border border-[#E4E7EC] dark:border-slate-700 rounded-md hover:border-[#155EEF]"
                          >
                            <span className="text-sm font-medium text-[#101828] dark:text-white">{c.name}</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#667085]" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {results.tools.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-[#667085] mb-2">Công cụ miễn phí</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {results.tools.map((t) => (
                          <button
                            key={t.code}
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
                      <p className="text-xs font-semibold text-[#667085] mb-2">Bài viết & Hướng dẫn</p>
                      <div className="divide-y divide-[#E4E7EC] dark:divide-slate-800 border border-[#E4E7EC] dark:border-slate-700 rounded-md">
                        {results.articles.map((a, i) => (
                          <button
                            key={i}
                            onClick={() => go(a.href)}
                            className="w-full text-left px-3.5 py-2 hover:bg-[#F7F9FC] dark:hover:bg-slate-800 flex items-center justify-between gap-2"
                          >
                            <span className="text-sm text-[#101828] dark:text-white truncate">{a.title}</span>
                            <span className="text-xs text-[#667085] shrink-0">{a.sub}</span>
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
