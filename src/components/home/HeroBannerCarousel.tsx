import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import heroSuperstoreImg from '../../assets/images/hero_superstore_hub_1797996489437.jpg';
import heroAiAutomationImg from '../../assets/images/hero_ai_automation_1797996490856.jpg';
import heroEcosystemGrowthImg from '../../assets/images/hero_ecosystem_growth_1797996490547.jpg';
import { useNexoStore } from '../../stores/useNexoStore';
import { useDict } from '../../data/translations';

const SLIDE_ASSETS = {
  superstore: {
    image: heroSuperstoreImg,
    primaryTo: '/ai-advisor',
    secondaryTo: '/domains/pricing',
  },
  'ai-automation': {
    image: heroAiAutomationImg,
    primaryTo: '/ai-advisor',
    secondaryTo: '/ecosystem/socivi',
  },
  'ecosystem-growth': {
    image: heroEcosystemGrowthImg,
    primaryTo: '/ecosystem',
    secondaryTo: '/partners',
  },
} as const;

const AUTO_INTERVAL_MS = 6500;

export const HeroBannerCarousel: React.FC<{ fallbackTitle?: string }> = ({ fallbackTitle }) => {
  const locale = useNexoStore((s) => s.locale);
  const dict = useDict(locale);
  const slides = dict.hero.slides;
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const goPrev = () => setActiveIndex((i) => (i - 1 + slides.length) % slides.length);
  const goNext = () => setActiveIndex((i) => (i + 1) % slides.length);

  useEffect(() => {
    if (paused) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((i) => (i + 1) % slides.length);
    }, AUTO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [paused, activeIndex, slides.length]);

  const activeSlide = slides[activeIndex] || slides[0];
  const activeAssets = SLIDE_ASSETS[activeSlide.id];

  return (
    <div
      className="relative w-full bg-[#081B33] text-white overflow-hidden select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="region"
      aria-roledescription="carousel"
      aria-label={dict.hero.carouselAria}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') goPrev();
        if (e.key === 'ArrowRight') goNext();
      }}
    >
      <div className="relative min-h-[340px] sm:min-h-[370px] lg:min-h-[410px] flex items-center">
        {slides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          const assets = SLIDE_ASSETS[slide.id];
          return (
            <div
              key={slide.id}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <img
                src={assets.image}
                alt={slide.imageAlt}
                className={`w-full h-full object-cover object-center transition-transform duration-[6500ms] ease-out ${
                  isActive && !paused ? 'scale-[1.04]' : 'scale-100'
                }`}
                loading={idx === 0 ? 'eager' : 'lazy'}
                decoding={idx === 0 ? 'sync' : 'async'}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#081B33]/95 via-[#081B33]/72 to-[#081B33]/20" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#081B33]/70 via-transparent to-[#081B33]/25" />
            </div>
          );
        })}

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
                to={activeAssets.primaryTo}
                className="group inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#081B33] bg-[#00B8A9] hover:bg-teal-300 rounded-md transition-colors whitespace-nowrap"
              >
                {activeSlide.primaryCtaLabel}
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
              <Link
                to={activeAssets.secondaryTo}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 backdrop-blur-sm rounded-md transition-colors whitespace-nowrap"
              >
                {activeSlide.secondaryCtaLabel}
              </Link>
              <Link
                to="/account"
                className="inline-flex items-center gap-1 px-2 py-2 text-xs font-semibold text-slate-200 hover:text-white underline-offset-4 hover:underline whitespace-nowrap"
              >
                {dict.hero.myPortalLink}
              </Link>
            </div>

            <p className="text-[11px] font-mono text-slate-300/80 pt-1">
              {activeSlide.metaLine}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={goPrev}
          aria-label={dict.hero.prevAria}
          className="hidden sm:flex absolute left-3 lg:left-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#081B33]/55 hover:bg-[#081B33]/85 border border-white/20 items-center justify-center text-white transition-colors backdrop-blur-sm"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label={dict.hero.nextAria}
          className="hidden sm:flex absolute right-3 lg:right-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#081B33]/55 hover:bg-[#081B33]/85 border border-white/20 items-center justify-center text-white transition-colors backdrop-blur-sm"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="absolute inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#081B33]/55 backdrop-blur-md">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex-1 grid grid-cols-3 gap-2 sm:gap-4">
              {slides.map((slide, idx) => {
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
              aria-label={paused ? dict.hero.resumeAria : dict.hero.pauseAria}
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
