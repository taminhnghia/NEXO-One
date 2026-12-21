import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Wraps routed views so each route change gets a crisp, subtle fade-up transition.
 */
export const PageTransition: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className={`nexo-page-enter ${className}`}>
      {children}
    </div>
  );
};

/**
 * Lightweight, non-blocking top loading bar + clean skeleton shimmer shown while
 * lazy-loaded route chunks download.
 */
export const RouteLoadingFallback: React.FC = () => (
  <div className="relative w-full" aria-busy="true" aria-label="Đang tải nội dung">
    {/* Animated thin progress bar across top of viewport */}
    <div className="no-print fixed top-0 inset-x-0 z-[120] h-[2.5px] bg-[#EFF5FF] overflow-hidden pointer-events-none">
      <div className="h-full w-1/2 bg-gradient-to-r from-[#155EEF] via-[#2970FF] to-[#00B8A9] nexo-progress-bar" />
    </div>

    {/* Clean page skeleton */}
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-3 max-w-xl">
        <div className="h-4 w-32 rounded-md nexo-skeleton" />
        <div className="h-8 w-3/4 rounded-md nexo-skeleton" />
        <div className="h-4 w-full rounded-md nexo-skeleton" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="bg-white dark:bg-[#0F172A] border border-[#E4E7EC] dark:border-slate-800 rounded-lg p-6 space-y-3"
          >
            <div className="h-4 w-20 rounded nexo-skeleton" />
            <div className="h-5 w-2/3 rounded nexo-skeleton" />
            <div className="h-3.5 w-full rounded nexo-skeleton" />
            <div className="h-3.5 w-5/6 rounded nexo-skeleton" />
            <div className="h-9 w-28 rounded-md nexo-skeleton mt-4" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Reveals below-the-fold sections smoothly once when scrolled into view.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className = '',
  delayMs = 0,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`nexo-reveal ${visible ? 'nexo-reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  wrapperClassName?: string;
}

/**
 * Native lazy-loaded image with async decoding, shimmer placeholder, and smooth fade-in.
 */
export const LazyImage: React.FC<LazyImageProps> = ({
  className = '',
  wrapperClassName = '',
  onLoad,
  onError,
  alt = '',
  ...props
}) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <span className={`relative block overflow-hidden ${wrapperClassName}`}>
      {!loaded && !failed && (
        <span aria-hidden="true" className="absolute inset-0 nexo-skeleton" />
      )}
      <img
        loading="lazy"
        decoding="async"
        alt={alt}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        onError={(e) => {
          setFailed(true);
          onError?.(e);
        }}
        className={`transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'} ${className}`}
        {...props}
      />
    </span>
  );
};
