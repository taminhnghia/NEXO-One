import React from 'react';

interface NexoLogoProps {
  variant?: 'horizontal' | 'vertical' | 'icon';
  theme?: 'light' | 'dark';
  className?: string;
}

export const NexoLogo: React.FC<NexoLogoProps> = ({
  variant = 'horizontal',
  theme = 'light',
  className = '',
}) => {
  const isDark = theme === 'dark';
  const markBg = isDark ? '#FFFFFF' : '#081B33';
  const nFill = isDark ? '#081B33' : '#FFFFFF';
  const oneFill = '#00B8A9';
  const textColor = isDark ? 'text-white' : 'text-[#081B33] dark:text-white';
  const oneTextColor = 'text-[#155EEF] dark:text-[#2970FF]';

  const Icon = (
    <svg
      width="32"
      height="32"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="8" fill={markBg} />
      <path d="M8.5 26V10H12.2L19.8 20.6V10H23.2V26H19.5L11.9 15.4V26H8.5Z" fill={nFill} />
      <path d="M25 13.4L27.9 10.6V26H24.9V15.3L23.9 16.1V13.4H25Z" fill={oneFill} />
    </svg>
  );

  if (variant === 'icon') {
    return <span className={`inline-flex items-center ${className}`}>{Icon}</span>;
  }

  if (variant === 'vertical') {
    return (
      <div className={`inline-flex flex-col items-center gap-2 ${className}`}>
        {Icon}
        <span className={`text-sm font-bold tracking-tight whitespace-nowrap ${textColor}`}>
          NEXO <span className={oneTextColor}>ONE</span>
        </span>
      </div>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      {Icon}
      <span className={`text-lg font-bold tracking-tight whitespace-nowrap ${textColor}`}>
        NEXO <span className={oneTextColor}>ONE</span>
      </span>
    </span>
  );
};
