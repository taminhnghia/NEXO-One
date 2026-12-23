import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Briefcase, Layers, Package, Wrench } from 'lucide-react';
import { useNexoStore } from '../../stores/useNexoStore';
import { evaluateCrossSellRecommendations } from '../../data/businessEngineV35';
import { INTEGRATION_REGISTRY } from '../../data/ecosystemV2';
import { BUSINESS_SOLUTION_PACKAGES_10 } from '../../data/superstoreV31';
import { FREE_TOOLS_CATALOG } from '../../data/seeds/contentSeed';
import { normalizeVietnamese } from '../../utils/vietnameseSearch';
import type { Locale } from '../../types';

interface SmartInterlinkSectionProps {
  contextText: string;
  excludeProductId?: string;
  excludeEcosystemSlug?: string;
  excludeBlogSlug?: string;
  compact?: boolean;
  showServices?: boolean;
  showEcosystem?: boolean;
  showPackages?: boolean;
  showTools?: boolean;
  showArticles?: boolean;
}

const INTERLINK_COPY: Record<
  Locale,
  {
    eyebrow: string;
    heading: string;
    subtitle: string;
    servicesTitle: string;
    ecosystemTitle: string;
    packagesTitle: string;
    toolsTitle: string;
    articlesTitle: string;
    quoteTag: string;
    freeTag: string;
    viewAllServices: string;
    viewAllEco: string;
    viewAllTools: string;
    viewAllBlog: string;
    advisorCta: string;
  }
> = {
  vi: {
    eyebrow: 'Tài nguyên liên kết chéo',
    heading: 'Giải pháp & tài nguyên nên kết hợp',
    subtitle: 'Gợi ý thông minh theo nội dung bạn đang xem để tối ưu vận hành đồng bộ.',
    servicesTitle: 'Dịch vụ bổ trợ nên kết hợp',
    ecosystemTitle: 'Nền tảng hệ sinh thái liên quan',
    packagesTitle: 'Gói giải pháp trọn bộ (Nâng cấp)',
    toolsTitle: 'Công cụ miễn phí liên quan',
    articlesTitle: 'Bài viết & hướng dẫn nên đọc',
    quoteTag: 'Liên hệ báo giá',
    freeTag: 'Miễn phí',
    viewAllServices: 'Tất cả dịch vụ →',
    viewAllEco: 'Hệ sinh thái →',
    viewAllTools: '20 công cụ →',
    viewAllBlog: 'Xem Blog →',
    advisorCta: 'Tư vấn lộ trình trọn bộ →',
  },
  en: {
    eyebrow: 'Cross-Linked Resources',
    heading: 'Recommended Solutions to Combine',
    subtitle: 'Curated pairings based on what you are viewing to streamline your stack.',
    servicesTitle: 'Complementary Services',
    ecosystemTitle: 'Connected Ecosystem Platforms',
    packagesTitle: 'Upgrade Solution Packages',
    toolsTitle: 'Relevant Free Tools',
    articlesTitle: 'Related Guides & Articles',
    quoteTag: 'Contact for quote',
    freeTag: 'Free',
    viewAllServices: 'All services →',
    viewAllEco: 'Ecosystem →',
    viewAllTools: '20 tools →',
    viewAllBlog: 'View Blog →',
    advisorCta: 'Get a bundled roadmap →',
  },
  zh: {
    eyebrow: '关联资源推荐',
    heading: '建议搭配的解决方案与资源',
    subtitle: '根据您当前浏览的内容智能匹配，帮助企业一站式升级业务体系。',
    servicesTitle: '推荐配套服务',
    ecosystemTitle: '关联生态平台',
    packagesTitle: '升级综合套餐',
    toolsTitle: '相关免费工具',
    articlesTitle: '推荐阅读与指南',
    quoteTag: '联系报价',
    freeTag: '免费',
    viewAllServices: '全部服务 →',
    viewAllEco: '生态矩阵 →',
    viewAllTools: '20款工具 →',
    viewAllBlog: '全部文章 →',
    advisorCta: '获取组合路线图 →',
  },
  ja: {
    eyebrow: '関連リソース連携',
    heading: 'あわせて導入したい推奨ソリューション',
    subtitle: '閲覧中の内容に基づき、相性の良いサービス・基盤・ツールをご提案します。',
    servicesTitle: 'おすすめの関連サービス',
    ecosystemTitle: '連携エコシステム基盤',
    packagesTitle: 'アップグレード向けパッケージ',
    toolsTitle: '関連する無料ツール',
    articlesTitle: 'あわせて読みたい記事・ガイド',
    quoteTag: 'お見積り',
    freeTag: '無料',
    viewAllServices: '全サービス →',
    viewAllEco: 'エコシステム →',
    viewAllTools: '無料ツール →',
    viewAllBlog: '記事一覧 →',
    advisorCta: '最適な構成を相談 →',
  },
};

function tokenMatchScore(haystack: string, contextNorm: string): number {
  const hNorm = normalizeVietnamese(haystack);
  const words = contextNorm
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !['the', 'and', 'cho', 'cua', 'voi', 'cac', 'nhu', 'mot', 'tai', 'nexo'].includes(w));
  let score = 0;
  for (const w of words) {
    if (hNorm.includes(w)) score += 1;
  }
  return score;
}

export const SmartInterlinkSection: React.FC<SmartInterlinkSectionProps> = ({
  contextText,
  excludeProductId,
  excludeEcosystemSlug,
  excludeBlogSlug,
  compact = false,
  showServices = true,
  showEcosystem = true,
  showPackages = true,
  showTools = true,
  showArticles = true,
}) => {
  const db = useNexoStore((s) => s.db);
  const locale = useNexoStore((s) => s.locale);
  const t = INTERLINK_COPY[locale] || INTERLINK_COPY.vi;

  const { services, ecosystems, packages, tools, articles } = useMemo(() => {
    const contextNorm = normalizeVietnamese(contextText);
    const ruleRecs = evaluateCrossSellRecommendations(contextNorm);
    const ruleEcoSlugs = new Set(ruleRecs.filter((r) => r.type === 'ecosystem').map((r) => r.slugOrId));
    const ruleServiceKeys = ruleRecs.filter((r) => r.type === 'service').map((r) => r.slugOrId);

    const catById = new Map(db.categories.filter((c) => c.isVisible).map((c) => [c.id, c]));

    const scoredServices = db.products
      .filter((p) => p.isPublished && p.id !== excludeProductId && catById.has(p.categoryId))
      .map((p) => {
        const cat = catById.get(p.categoryId)!;
        let score = tokenMatchScore(`${p.name} ${p.nameEn} ${p.subcategory} ${p.serviceType} ${cat.name}`, contextNorm);
        if (ruleServiceKeys.some((k) => cat.slug.includes(k) || p.slug.includes(k))) score += 4;
        if (p.isFeatured) score += 0.5;
        return { p, cat, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, compact ? 3 : 4);

    const scoredEco = INTEGRATION_REGISTRY
      .filter((e) => e.slug !== excludeEcosystemSlug && e.status !== 'Draft')
      .map((e) => {
        let score = tokenMatchScore(`${e.name} ${e.category} ${e.summary}`, contextNorm);
        if (ruleEcoSlugs.has(e.slug)) score += 6;
        if (e.publicWebsiteUrl) score += 0.5;
        return { e, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    const scoredPkgs = BUSINESS_SOLUTION_PACKAGES_10
      .map((pkg) => {
        let score = tokenMatchScore(`${pkg.name} ${pkg.segment} ${pkg.industryFocus} ${pkg.scopeSummary}`, contextNorm);
        if (pkg.recommendedEcosystemSlugs.some((slug) => ruleEcoSlugs.has(slug) || contextNorm.includes(slug))) {
          score += 5;
        }
        return { pkg, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 2);

    const scoredTools = FREE_TOOLS_CATALOG
      .map((tool) => ({
        tool,
        score: tokenMatchScore(`${tool.name} ${tool.description} ${tool.category}`, contextNorm),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    const scoredArticles = db.blogPosts
      .filter((b) => {
        const meta = b as { status?: string; visibility?: string; archived?: boolean };
        if (b.slug === excludeBlogSlug) return false;
        if (meta.archived) return false;
        if (meta.status && meta.status.toLowerCase() !== 'published') return false;
        if (meta.visibility && ['private', 'internal', 'draft', 'admin'].includes(meta.visibility.toLowerCase())) {
          return false;
        }
        return true;
      })
      .map((b) => ({
        b,
        score: tokenMatchScore(`${b.title} ${b.excerpt} ${b.category}`, contextNorm),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    return {
      services: scoredServices,
      ecosystems: scoredEco,
      packages: scoredPkgs,
      tools: scoredTools,
      articles: scoredArticles,
    };
  }, [contextText, db.products, db.categories, db.blogPosts, excludeProductId, excludeEcosystemSlug, excludeBlogSlug, compact]);

  const hasAny =
    (showServices && services.length > 0) ||
    (showEcosystem && ecosystems.length > 0) ||
    (showPackages && packages.length > 0) ||
    (showTools && tools.length > 0) ||
    (showArticles && articles.length > 0);

  if (!hasAny) return null;

  return (
    <section className="mt-6 pt-5 border-t border-[#E4E7EC] space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-mono font-semibold text-[#155EEF] uppercase tracking-wider">{t.eyebrow}</p>
          <h2 className="text-base sm:text-lg font-bold text-[#081B33] tracking-tight mt-0.5">{t.heading}</h2>
          <p className="text-xs text-[#667085] mt-0.5">{t.subtitle}</p>
        </div>
        <Link
          to="/ai-advisor"
          className="text-xs font-semibold text-[#155EEF] hover:underline whitespace-nowrap"
        >
          {t.advisorCta}
        </Link>
      </div>

      {/* Upgrade Packages Row */}
      {showPackages && packages.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#081B33] inline-flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-[#155EEF]" />
              {t.packagesTitle}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {packages.map(({ pkg }) => (
              <Link
                key={pkg.packageId}
                to={`/quote?pkg=${encodeURIComponent(pkg.packageId)}`}
                className="group bg-[#081B33] text-white rounded-lg p-3.5 flex items-center justify-between gap-3 hover:bg-[#0f294a] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-[10px] font-mono text-[#00B8A9]">{pkg.packageId} · {pkg.segment}</p>
                  <p className="text-sm font-bold truncate mt-0.5">{pkg.name}</p>
                  <p className="text-[11px] text-slate-300 line-clamp-1 mt-0.5">{pkg.scopeSummary}</p>
                </div>
                <span className="text-[11px] font-semibold text-[#00B8A9] shrink-0 whitespace-nowrap inline-flex items-center gap-1">
                  {t.quoteTag}
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Services & Ecosystem 2-column grid */}
      {((showServices && services.length > 0) || (showEcosystem && ecosystems.length > 0)) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {showServices && services.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#081B33] inline-flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-[#155EEF]" />
                  {t.servicesTitle}
                </span>
                <Link to="/services" className="text-[#155EEF] font-semibold hover:underline">
                  {t.viewAllServices}
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {services.map(({ p, cat }) => (
                  <Link
                    key={p.id}
                    to={`/services/${cat.slug}/${p.slug}`}
                    className="group bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3 flex flex-col justify-between gap-1 transition-colors"
                  >
                    <div>
                      <p className="text-[10px] text-[#155EEF] font-medium truncate">
                        {locale === 'vi' ? cat.name : cat.nameEn || cat.name}
                      </p>
                      <p className="text-xs font-bold text-[#081B33] group-hover:text-[#155EEF] line-clamp-1 mt-0.5">
                        {locale === 'vi' ? p.name : p.nameEn || p.name}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-[#667085]">{t.quoteTag} →</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {showEcosystem && ecosystems.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#081B33] inline-flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#008f83]" />
                  {t.ecosystemTitle}
                </span>
                <Link to="/ecosystem" className="text-[#155EEF] font-semibold hover:underline">
                  {t.viewAllEco}
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {ecosystems.map(({ e }) => (
                  <Link
                    key={e.id}
                    to={`/ecosystem/${e.slug}`}
                    className="group bg-[#F7F9FC] border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg p-3 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#081B33] group-hover:text-[#155EEF] truncate">{e.name}</p>
                      <p className="text-[11px] text-[#667085] line-clamp-1">{e.category} · {e.summary}</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#155EEF] shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Free Tools & Published Articles */}
      {((showTools && tools.length > 0) || (showArticles && articles.length > 0)) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {showTools && tools.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#081B33] inline-flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-[#155EEF]" />
                  {t.toolsTitle}
                </span>
                <Link to="/tools" className="text-[#155EEF] font-semibold hover:underline">
                  {t.viewAllTools}
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {tools.map(({ tool }) => (
                  <Link
                    key={tool.code}
                    to={`/tools/${tool.slug}`}
                    className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg px-3 py-2.5 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#081B33] truncate">{tool.name}</p>
                      <p className="text-[11px] text-[#667085] truncate">{tool.description}</p>
                    </div>
                    <span className="text-[10px] font-mono font-semibold text-[#008f83] shrink-0">{t.freeTag}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {showArticles && articles.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#081B33] inline-flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-[#155EEF]" />
                  {t.articlesTitle}
                </span>
                <Link to="/blog" className="text-[#155EEF] font-semibold hover:underline">
                  {t.viewAllBlog}
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {articles.map(({ b }) => (
                  <Link
                    key={b.id}
                    to={`/blog/${b.slug}`}
                    className="bg-white border border-[#E4E7EC] hover:border-[#155EEF] rounded-lg px-3 py-2.5 flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#081B33] truncate">{b.title}</p>
                      <p className="text-[11px] text-[#667085] truncate">{b.category} · {b.readTime}</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-[#667085] shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
