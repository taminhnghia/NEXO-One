import React, { useId } from 'react';

interface NexoLogoProps {
  variant?: 'horizontal' | 'vertical' | 'icon';
  theme?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const NexoLogo: React.FC<NexoLogoProps> = ({
  variant = 'horizontal',
  theme = 'light',
  size = 'md',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const isDark = theme === 'dark';

  const bgId = `nexo-bg-${uid}`;
  const tealId = `nexo-teal-${uid}`;
  const ringId = `nexo-ring-${uid}`;

  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 40 : 34;
  const wordmarkSize =
    size === 'sm' ? 'text-[15px]' : size === 'lg' ? 'text-[22px]' : 'text-[18px]';
  const nFill = isDark ? '#081B33' : '#FFFFFF';
  const textColor = isDark ? 'text-white' : 'text-[#081B33] dark:text-white';
  const oneTextColor = isDark ? 'text-[#38BDF8]' : 'text-[#155EEF] dark:text-[#60A5FA]';

  /**
   * Mathematically balanced N1 emblem on a 40x40 grid:
   * - Outer bounds: x=[9..31] (9px L/R margin), y=[9.5..30.5] (9.5px T/B margin)
   * - Left pillar (N): 4.8px wide | Right pillar (1): 4.8px wide
   * - 4.6px clear gap between N diagonal and 1 top flag for razor clarity at 16px+
   */
  const Icon = (
    <svg
      width={iconSize}
      height={iconSize}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isDark ? '#FFFFFF' : '#0D274D'} />
          <stop offset="100%" stopColor={isDark ? '#E8F0FE' : '#081B33'} />
        </linearGradient>
        <linearGradient id={tealId} x1="21.4" y1="9.5" x2="31" y2="30.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22E1D1" />
          <stop offset="100%" stopColor="#00A89B" />
        </linearGradient>
        <linearGradient id={ringId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2970FF" stopOpacity={isDark ? '0.28' : '0.68'} />
          <stop offset="100%" stopColor="#00B8A9" stopOpacity={isDark ? '0.35' : '0.68'} />
        </linearGradient>
      </defs>

      <rect width="40" height="40" rx="10" fill={`url(#${bgId})`} />
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="38.5"
        rx="9.25"
        stroke={`url(#${ringId})`}
        strokeWidth="1.2"
      />
      <path d="M9 9.5H13.8L26.2 23.4V30.5L13.8 16.6V30.5H9V9.5Z" fill={nFill} />
      <path d="M25.6 9.5H31V30.5H26.2V14.3H21.4L25.6 9.5Z" fill={`url(#${tealId})`} />
    </svg>
  );

  if (variant === 'icon') {
    return <span className={`inline-flex items-center justify-center ${className}`}>{Icon}</span>;
  }

  if (variant === 'vertical') {
    return (
      <div className={`inline-flex flex-col items-center gap-2 ${className}`}>
        {Icon}
        <span className={`text-sm font-extrabold tracking-[-0.02em] leading-none whitespace-nowrap ${textColor}`}>
          NEXO <span className={oneTextColor}>ONE</span>
        </span>
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      {Icon}
      <span className={`${wordmarkSize} font-extrabold tracking-[-0.025em] leading-none whitespace-nowrap ${textColor}`}>
        NEXO <span className={oneTextColor}>ONE</span>
      </span>
    </span>
  );
};
