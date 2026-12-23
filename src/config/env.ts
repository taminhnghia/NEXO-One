export type AppEnv = 'development' | 'preview' | 'production';
export type BusinessMode = 'demo' | 'precommercial' | 'commercial';

function parseAppEnv(raw: string | undefined): AppEnv {
  const v = (raw || '').trim().toLowerCase();
  if (v === 'production' || v === 'prod') return 'production';
  if (v === 'preview' || v === 'staging') return 'preview';
  return import.meta.env.PROD ? 'production' : 'development';
}

function parseBusinessMode(raw: string | undefined): BusinessMode {
  const v = (raw || '').trim().toLowerCase();
  if (v === 'commercial') return 'commercial';
  if (v === 'demo') return 'demo';
  return 'precommercial';
}

export interface ClientEnvConfig {
  appEnv: AppEnv;
  businessMode: BusinessMode;
  appUrl: string;
  officialDomain: string;
  officialPlannedUrl: string;
  version: string;
  releaseChannel: string;
  isDemo: boolean;
  isPrecommercial: boolean;
  isCommercial: boolean;
  allowSeoIndexing: boolean;
  showDemoRoleSwitcher: boolean;
}

export function getClientEnvConfig(): ClientEnvConfig {
  const appEnv = parseAppEnv(import.meta.env.VITE_APP_ENV as string | undefined);
  const businessMode = parseBusinessMode(import.meta.env.VITE_BUSINESS_MODE as string | undefined);
  const rawUrl = ((import.meta.env.VITE_APP_URL as string | undefined) || '').trim();
  const appUrl =
    rawUrl || (typeof window !== 'undefined' ? window.location.origin : 'https://nexo-one-drab.vercel.app');

  return {
    appEnv,
    businessMode,
    appUrl: appUrl.replace(/\/+$/, ''),
    officialDomain: 'nexoone.asia',
    officialPlannedUrl: 'https://nexoone.asia',
    version: 'V3.0',
    releaseChannel: businessMode === 'commercial' ? 'Commercial Production' : businessMode === 'precommercial' ? 'Pre-Commercial Production' : 'Demo Mode',
    isDemo: businessMode === 'demo',
    isPrecommercial: businessMode === 'precommercial',
    isCommercial: businessMode === 'commercial',
    allowSeoIndexing: businessMode === 'commercial' && appEnv === 'production',
    showDemoRoleSwitcher: businessMode === 'demo' || import.meta.env.DEV,
  };
}

export const CLIENT_ENV = getClientEnvConfig();

export function applySeoRobotsPolicy(allowIndexing: boolean): void {
  if (typeof document === 'undefined') return;
  const content = allowIndexing ? 'index, follow' : 'noindex, nofollow';
  let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'robots';
    document.head.appendChild(meta);
  }
  meta.content = content;
}

export function isPlaceholderContactValue(val: string | undefined | null): boolean {
  if (!val) return true;
  const lower = val.trim().toLowerCase();
  if (!lower) return true;
  return (
    lower.includes('example.com') ||
    lower.includes('chưa cấu hình') ||
    lower.includes('cấu hình tại admin') ||
    lower.includes('(demo)') ||
    lower === 'demo' ||
    lower.includes('lorem ipsum')
  );
}
