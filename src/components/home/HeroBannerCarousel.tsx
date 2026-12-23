import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import heroSuperstoreImg from '../../assets/images/hero_superstore_hub_1797996489437.jpg';
import heroAiAutomationImg from '../../assets/images/hero_ai_automation_1797996490856.jpg';
import heroEcosystemGrowthImg from '../../assets/images/hero_ecosystem_growth_1797996490547.jpg';

export interface HeroSlide {
  id: string;
  order: string;
  shortLabel: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  primaryCta: { label: string; to: string };
  secondaryCta: { label: string; to: string };
  metaLine: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'superstore',
    order: '01',
    shortLabel: 'Hạ tầng & Superstore',
    eyebrow: 'Digital Business Superstore',
    title: 'Một nền tảng. Mọi giải pháp doanh nghiệp số.',
    subtitle:
      'Kết nối tên miền, hosting, website, phần mềm quản trị, AI tự động hóa và mạng lưới đối tác trong một không gian vận hành thống nhất.',
    image: heroSuperstoreImg,
    imageAlt: 'Hạ tầng công nghệ số NEXO ONE với kiến trúc máy chủ kính xanh navy và teal',
    primaryCta: { label: 'Tư vấn giải pháp', to: '/ai-advisor' },
    secondaryCta: { label: 'Bảng giá tên miền', to: '/domains/pricing' },
    metaLine: 'One Account · One Dashboard · nexoone.asia',
  },
  {
    id: 'ai-automation',
    order: '02',
    shortLabel: 'AI & Tự động hóa',
    eyebrow: 'AI & Workflow Automation',
    title: 'Tự động hóa vận hành thông minh cho đội ngũ hiện đại.',
    subtitle:
      'Từ Solution Finder gợi ý lộ trình theo giai đoạn đến SOCIVI, ViecAI và workflow chuẩn hóa giúp tiết kiệm thời gian xử lý lặp lại.',
    image: heroAiAutomationImg,
    imageAlt: 'Các khối mô-đun AI và luồng tự động hóa phát sáng xanh dương và teal trên nền navy',
    primaryCta: { label: 'Mở Solution Finder', to: '/ai-advisor' },
    secondaryCta: { label: 'Khám phá Hệ sinh thái AI', to: '/ecosystem/socivi' },
    metaLine: 'Rule-based Advisor · SOCIVI · ViecAI · n8n Workflows',
  },
  {
    id: 'ecosystem-growth',
    order: '03',
    shortLabel: 'Hệ sinh thái & Đối tác',
    eyebrow: 'Connected Ecosystem & Growth',
    title: 'Mở rộng kinh doanh cùng 14 nền tảng & mạng lưới đối tác.',
    subtitle:
      'Khám phá NEXO ERP, VinaOffice, NESTRA, NTrip, VietSource, VISTA24, ThôngTinHọcHành, BIZBOX cùng các dự án khách hàng thực tế.',
    image: heroEcosystemGrowthImg,
    imageAlt: 'Không gian công nghệ hiện đại nhìn ra chân trời thành phố lúc hoàng hôn xanh navy',
    primaryCta: { label: 'Xem Hệ sinh thái', to: '/ecosystem' },
    secondaryCta: { label: 'Đăng ký đối tác', to: '/partners' },
    metaLine: 'CLIENT_PROJECT Showcase · Partner Portal · Multi-Org Ready',
  },
];

const AUTO_INTERVAL_MS = 6500;

export const HeroBannerCarousel: React.FC<{ fallbackTitle?: string }> = ({ fallbackTitle }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const goPrev = () => setActiveIndex((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  const goNext = () => setActiveIndex((i) => (i + 1) % HERO_SLIDES.length);

  useEffect(() => {
    if (paused) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((i) => (i + 1) % HERO_SLIDES.length);
    }, AUTO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex]);

  const activeSlide = HERO_SLIDES[activeIndex];

  return (
    <div
      className="relative w-full bg-[#081B33] text-white overflow-hidden select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="region"
      aria-roledescription="carousel"
      aria-label="NEXO ONE Hero Banners"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') goPrev();
        if (e.key === 'ArrowRight') goNext();
      }}
    >
      {/* Background slides */}
      <div className="relative min-h-[340px] sm:min-h-[370px] lg:min-h-[410px] flex items-center">
        {HERO_SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex;
          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <img
                src={slide.image}
                alt={slide.imageAlt}
                className={`w-full h-full object-cover object-center transition-transform duration-[6500ms] ease-out ${
                  isActive && !paused ? 'scale-[1.04]' : 'scale-100'
                }`}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding={idx === 0 ? 'sync' : 'async'}
              />
              {/* Crisp readable left-to-right scrim preserving art on right side */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#081B33]/95 via-[#081B33]/72 to-[#081B33]/20" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#081B33]/70 via-transparent to-[#081B33]/25" />
            </div>
          );
        })}

        {/* Foreground slide content */}
        <div className="relative z-20 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-10 sm:py-12 pb-20 sm:pb-20">
          <div className="max-w-xl lg:max-w-2xl space-y-3.5">
            <p className="text-[11px] font-mono font-semibold text-[#00B8A9] uppercase tracking-[0.14em]">
              {activeSlide.order} · {activeSlide.eyebrow}
            </p>
            <h1 className="text-[clamp(1.85rem,3.6vw,3rem)] leading-[1.1] font-bold tracking-tight text-white text-balance">
              {activeIndex === 0 && fallbackTitle ? fallbackTitle : activeSlide.title}
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-200/95 leading-relaxed max-w-xl">
              {activeSlide.subtitle}
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <Link
                to={activeSlide.primaryCta.to}
                className="group inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#081B33] bg-[#00B8A9] hover:bg-teal-300 rounded-md transition-colors whitespace-nowrap"
              >
                {activeSlide.primaryCta.label}
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link
                to={activeSlide.secondaryCta.to}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 backdrop-blur-sm rounded-md transition-colors whitespace-nowrap"
              >
                {activeSlide.secondaryCta.label}
              </Link>
              <Link
                to="/account"
                className="inline-flex items-center gap-1 px-2 py-2 text-xs font-semibold text-slate-200 hover:text-white underline-offset-4 hover:underline whitespace-nowrap"
              >
                My NEXO →
              </Link>
            </div>

            <p className="text-[11px] font-mono text-slate-300/80 pt-1">
              {activeSlide.metaLine}
            </p>
          </div>
        </div>

        {/* Edge Prev / Next controls (desktop & tablet) */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Banner trước"
          className="hidden sm:flex absolute left-3 lg:left-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#081B33]/55 hover:bg-[#081B33]/85 border border-white/20 items-center justify-center text-white transition-colors backdrop-blur-sm"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Banner tiếp theo"
          className="hidden sm:flex absolute right-3 lg:right-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#081B33]/55 hover:bg-[#081B33]/85 border border-white/20 items-center justify-center text-white transition-colors backdrop-blur-sm"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Bottom 3-slide selector strip */}
        <div className="absolute inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#081B33]/55 backdrop-blur-md">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex-1 grid grid-cols-3 gap-2 sm:gap-4">
              {HERO_SLIDES.map((slide, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`relative py-2.5 text-left transition-colors focus:outline-none ${
                      isActive ? 'text-white' : 'text-slate-300/75 hover:text-white'
                    }`}
                  >
                    <span
                      className={`absolute top-0 left-0 right-0 h-[2px] transition-colors ${
                        isActive ? 'bg-[#00B8A9]' : 'bg-transparent'
                      }`}
                    />
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span className={`text-[10px] font-mono font-bold ${isActive ? 'text-[#00B8A9]' : 'text-slate-400'}`}>
                        {slide.order}
                      </span>
                      <span className="text-[11px] sm:text-xs font-semibold truncate">
                        {slide.shortLabel}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Tiếp tục tự động chuyển banner' : 'Tạm dừng chuyển banner'}
              className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
