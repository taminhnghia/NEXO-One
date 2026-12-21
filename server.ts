import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type DomainCheckStatus = 'available' | 'likely_available' | 'registered' | 'unknown';

interface DomainCheckResponse {
  domain: string;
  tld: string;
  status: DomainCheckStatus;
  confidence: 'authoritative' | 'dns' | 'none';
  source: string;
  message: string;
  registrar?: string;
  createdAt?: string;
  expiresAt?: string;
  updatedAt?: string;
  rdapStatuses?: string[];
  nameservers: string[];
  aRecords: string[];
  checkedAt: string;
  latencyMs: number;
  cached?: boolean;
}

const DOMAIN_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
const IPV4_REGEX = /^\d{1,3}(?:\.\d{1,3}){3}$/;

// Explicit allowlist of direct authoritative registry RDAP base URLs (HTTPS only).
const RDAP_SERVERS: Record<string, string> = {
  com: 'https://rdap.verisign.com/com/v1/domain/',
  net: 'https://rdap.verisign.com/net/v1/domain/',
  org: 'https://rdap.publicinterestregistry.org/rdap/domain/',
  io: 'https://rdap.identitydigital.services/rdap/domain/',
  ai: 'https://rdap.identitydigital.services/rdap/domain/',
  asia: 'https://rdap.identitydigital.services/rdap/domain/',
  app: 'https://pubapi.registry.google/rdap/domain/',
  store: 'https://rdap.radix.host/rdap/domain/',
  tech: 'https://rdap.radix.host/rdap/domain/',
};

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;
const cache = new Map<string, { expires: number; data: DomainCheckResponse }>();

function getCached(domain: string): DomainCheckResponse | null {
  const entry = cache.get(domain);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    cache.delete(domain);
    return null;
  }
  return { ...entry.data, cached: true };
}

function setCached(domain: string, data: DomainCheckResponse): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(domain, { expires: Date.now() + CACHE_TTL_MS, data });
}

function sanitizeDomain(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split('?')[0]
    .split('#')[0]
    .replace(/\.+$/, '');
  if (!trimmed || trimmed.length > 253) return null;
  if (IPV4_REGEX.test(trimmed)) return null;
  if (!DOMAIN_REGEX.test(trimmed)) return null;
  return trimmed;
}

function extractTld(domain: string): string {
  if (domain.endsWith('.com.vn')) return 'com.vn';
  const parts = domain.split('.');
  return parts[parts.length - 1] || '';
}

interface DnsJsonResponse {
  Status?: number;
  Answer?: Array<{ name?: string; type?: number; data?: string }>;
}

interface DnsLookupResult {
  provider: string;
  ok: boolean;
  nsStatus: number | null;
  aStatus: number | null;
  nameservers: string[];
  aRecords: string[];
}

async function fetchJsonWithTimeout(url: string, headers: Record<string, string>, timeoutMs = 4500): Promise<{ status: number; ok: boolean; json: unknown }> {
  const res = await fetch(url, {
    method: 'GET',
    headers,
    redirect: 'manual',
    signal: AbortSignal.timeout(timeoutMs),
  });
  let json: unknown = null;
  if (res.ok) {
    try {
      json = await res.json();
    } catch {
      json = null;
    }
  }
  return { status: res.status, ok: res.ok, json };
}

async function queryDoh(domain: string): Promise<DnsLookupResult> {
  const encoded = encodeURIComponent(domain);
  const providers: Array<{ name: string; buildUrl: (type: 'NS' | 'A') => string; headers: Record<string, string> }> = [
    {
      name: 'Google DNS',
      buildUrl: (type) => `https://dns.google/resolve?name=${encoded}&type=${type}`,
      headers: { Accept: 'application/dns-json' },
    },
    {
      name: 'Cloudflare DNS',
      buildUrl: (type) => `https://cloudflare-dns.com/dns-query?name=${encoded}&type=${type}`,
      headers: { Accept: 'application/dns-json' },
    },
  ];

  for (const p of providers) {
    try {
      const [nsRes, aRes] = await Promise.all([
        fetchJsonWithTimeout(p.buildUrl('NS'), p.headers, 4000),
        fetchJsonWithTimeout(p.buildUrl('A'), p.headers, 4000),
      ]);
      if (!nsRes.ok && !aRes.ok) continue;

      const nsJson = (nsRes.json || {}) as DnsJsonResponse;
      const aJson = (aRes.json || {}) as DnsJsonResponse;
      const nameservers = Array.isArray(nsJson.Answer)
        ? Array.from(new Set(nsJson.Answer.filter((r) => r.type === 2 && typeof r.data === 'string').map((r) => String(r.data).replace(/\.$/, '').toLowerCase())))
        : [];
      const aRecords = Array.isArray(aJson.Answer)
        ? Array.from(new Set(aJson.Answer.filter((r) => r.type === 1 && typeof r.data === 'string').map((r) => String(r.data))))
        : [];

      return {
        provider: p.name,
        ok: true,
        nsStatus: typeof nsJson.Status === 'number' ? nsJson.Status : null,
        aStatus: typeof aJson.Status === 'number' ? aJson.Status : null,
        nameservers,
        aRecords,
      };
    } catch {
      continue;
    }
  }

  return {
    provider: 'none',
    ok: false,
    nsStatus: null,
    aStatus: null,
    nameservers: [],
    aRecords: [],
  };
}

interface RdapLookupResult {
  found: boolean | null; // true = registered, false = 404 not found, null = unavailable/unsupported
  registrar?: string;
  createdAt?: string;
  expiresAt?: string;
  updatedAt?: string;
  rdapStatuses?: string[];
  nameservers: string[];
  sourceLabel?: string;
}

function parseRdapJson(raw: unknown): Omit<RdapLookupResult, 'found' | 'sourceLabel'> {
  if (!raw || typeof raw !== 'object') return { nameservers: [] };
  const obj = raw as Record<string, unknown>;

  const events = Array.isArray(obj.events) ? obj.events : [];
  let createdAt: string | undefined;
  let expiresAt: string | undefined;
  let updatedAt: string | undefined;
  for (const ev of events) {
    if (!ev || typeof ev !== 'object') continue;
    const e = ev as Record<string, unknown>;
    const action = typeof e.eventAction === 'string' ? e.eventAction.toLowerCase() : '';
    const date = typeof e.eventDate === 'string' ? e.eventDate : undefined;
    if (!date) continue;
    if (action === 'registration') createdAt = date;
    else if (action === 'expiration') expiresAt = date;
    else if (action === 'last changed') updatedAt = date;
  }

  const nsList = Array.isArray(obj.nameservers) ? obj.nameservers : [];
  const nameservers = Array.from(
    new Set(
      nsList
        .map((n) => (n && typeof n === 'object' ? (n as Record<string, unknown>).ldhName : undefined))
        .filter((s): s is string => typeof s === 'string' && s.length > 0)
        .map((s) => s.replace(/\.$/, '').toLowerCase())
    )
  );

  const rdapStatuses = Array.isArray(obj.status)
    ? obj.status.filter((s): s is string => typeof s === 'string').slice(0, 6)
    : undefined;

  let registrar: string | undefined;
  const entities = Array.isArray(obj.entities) ? obj.entities : [];
  for (const ent of entities) {
    if (!ent || typeof ent !== 'object') continue;
    const e = ent as Record<string, unknown>;
    const roles = Array.isArray(e.roles) ? e.roles : [];
    if (!roles.includes('registrar')) continue;
    const vcard = Array.isArray(e.vcardArray) ? e.vcardArray[1] : null;
    if (Array.isArray(vcard)) {
      const fn = vcard.find((row) => Array.isArray(row) && row[0] === 'fn');
      if (Array.isArray(fn) && typeof fn[3] === 'string') {
        registrar = fn[3];
        break;
      }
    }
    if (typeof e.handle === 'string') {
      registrar = e.handle;
    }
  }

  return { registrar, createdAt, expiresAt, updatedAt, rdapStatuses, nameservers };
}

async function queryRdap(domain: string, tld: string): Promise<RdapLookupResult> {
  const baseUrl = Object.prototype.hasOwnProperty.call(RDAP_SERVERS, tld) ? RDAP_SERVERS[tld] : null;
  if (!baseUrl) return { found: null, nameservers: [] };

  const targetUrl = `${baseUrl}${encodeURIComponent(domain)}`;
  try {
    const res = await fetchJsonWithTimeout(
      targetUrl,
      { Accept: 'application/rdap+json, application/json' },
      5000
    );
    if (res.status === 200 && res.json) {
      const parsed = parseRdapJson(res.json);
      return {
        found: true,
        sourceLabel: `RDAP (${new URL(baseUrl).hostname})`,
        ...parsed,
      };
    }
    if (res.status === 404) {
      return {
        found: false,
        sourceLabel: `RDAP (${new URL(baseUrl).hostname})`,
        nameservers: [],
      };
    }
    return { found: null, nameservers: [] };
  } catch {
    return { found: null, nameservers: [] };
  }
}

async function performDomainCheck(domain: string, bypassCache: boolean): Promise<DomainCheckResponse> {
  if (!bypassCache) {
    const hit = getCached(domain);
    if (hit) return hit;
  }

  const started = Date.now();
  const tld = extractTld(domain);
  const isVn = tld === 'vn' || tld === 'com.vn';

  const [rdap, dns] = await Promise.all([queryRdap(domain, tld), queryDoh(domain)]);
  const mergedNs = Array.from(new Set([...rdap.nameservers, ...dns.nameservers]));
  const hasDnsRecords = dns.nameservers.length > 0 || dns.aRecords.length > 0;

  let status: DomainCheckStatus = 'unknown';
  let confidence: DomainCheckResponse['confidence'] = 'none';
  let source = dns.ok ? dns.provider : 'N/A';
  let message = 'Không thể kết nối máy chủ tra cứu lúc này. Vui lòng thử lại.';

  if (rdap.found === true) {
    status = 'registered';
    confidence = 'authoritative';
    source = dns.ok ? `${rdap.sourceLabel} + ${dns.provider}` : rdap.sourceLabel || 'RDAP';
    message = rdap.registrar ? `Đã đăng ký qua ${rdap.registrar}` : 'Tên miền đã được đăng ký (RDAP xác nhận)';
  } else if (hasDnsRecords) {
    status = 'registered';
    confidence = 'dns';
    source = dns.provider;
    message = `Đã đăng ký (phát hiện ${dns.nameservers.length} NS / ${dns.aRecords.length} bản ghi A)`;
  } else if (rdap.found === false) {
    status = 'available';
    confidence = 'authoritative';
    source = dns.ok ? `${rdap.sourceLabel} + ${dns.provider}` : rdap.sourceLabel || 'RDAP';
    message = 'Có thể đăng ký (chưa ghi nhận trên hệ thống RDAP & DNS)';
  } else if (dns.ok && (dns.nsStatus === 3 || dns.aStatus === 3)) {
    status = 'likely_available';
    confidence = 'dns';
    source = dns.provider;
    message = isVn
      ? 'Chưa có bản ghi DNS (cần xác nhận lại với VNNIC / nhà đăng ký trước khi thanh toán)'
      : 'Chưa có bản ghi DNS (có thể chưa đăng ký — xác nhận lại khi đặt mua)';
  } else if (dns.ok && dns.nsStatus === 0) {
    status = 'likely_available';
    confidence = 'dns';
    source = dns.provider;
    message = 'Không thấy bản ghi NS/A hoạt động — nên xác nhận lại với nhà đăng ký';
  }

  const result: DomainCheckResponse = {
    domain,
    tld,
    status,
    confidence,
    source,
    message,
    registrar: rdap.registrar,
    createdAt: rdap.createdAt,
    expiresAt: rdap.expiresAt,
    updatedAt: rdap.updatedAt,
    rdapStatuses: rdap.rdapStatuses,
    nameservers: mergedNs,
    aRecords: dns.aRecords,
    checkedAt: new Date().toISOString(),
    latencyMs: Date.now() - started,
  };

  if (status !== 'unknown') {
    setCached(domain, result);
  }
  return result;
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.get('/api/domain-check', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const domain = sanitizeDomain(req.query.domain);
  if (!domain) {
    res.status(400).json({ error: 'Tên miền không hợp lệ. Vui lòng nhập đúng định dạng (ví dụ: example.com).' });
    return;
  }
  const fresh = req.query.fresh === '1' || req.query.fresh === 'true';

  try {
    const data = await performDomainCheck(domain, fresh);
    res.json(data);
  } catch {
    res.status(502).json({ error: 'Không thể hoàn tất tra cứu tên miền lúc này. Vui lòng thử lại.' });
  }
});

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXO ONE server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
