import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildOfficialUrl,
  CLIENT_ENV,
  OFFICIAL_SITE_URL,
  VERCEL_FALLBACK_URL,
} from '../src/config/env';
import {
  getAllowedOrigins,
  OFFICIAL_SITE_URL as SERVER_OFFICIAL_SITE_URL,
  VERCEL_FALLBACK_URL as SERVER_VERCEL_FALLBACK_URL,
} from '../server/envConfig';
import {
  sanitizeCmsHtml,
  sanitizeExternalOrRelativeUrl,
} from '../src/utils/safeUrl';
import { matchesVietnameseSearch, normalizeVietnamese } from '../src/utils/vietnameseSearch';
import {
  assertActiveOrgMembership,
  assertOrgRole,
  resolveActorOrgRole,
  resolveScopedOrganizationId,
} from '../server/lib/authorization';
import type { AuthenticatedActor } from '../server/lib/auth';
import {
  BUSINESS_SOLUTION_PACKAGES_10,
  canDisplayServiceAsActive,
  SUPERSTORE_SOLUTION_GROUPS,
  WORKFLOW_ACTION_CLASSIFICATION,
} from '../src/data/superstoreV31';
import { CLIENT_REFERENCE_PROJECTS, INTEGRATION_REGISTRY } from '../src/data/ecosystemV2';

describe('Mega 11 — Official Domain Synchronization & Policy Locks', () => {
  it('synchronizes OFFICIAL_SITE_URL and VERCEL_FALLBACK_URL across client and server', () => {
    expect(OFFICIAL_SITE_URL).toBe('https://nexoone.asia');
    expect(VERCEL_FALLBACK_URL).toBe('https://nexo-one-drab.vercel.app');
    expect(SERVER_OFFICIAL_SITE_URL).toBe('https://nexoone.asia');
    expect(SERVER_VERCEL_FALLBACK_URL).toBe('https://nexo-one-drab.vercel.app');
    expect(CLIENT_ENV.version).toBe('V3.9.7');
    expect(buildOfficialUrl('/r/PARTNER01')).toBe('https://nexoone.asia/r/PARTNER01');
  });

  it('includes official domain, www, and Vercel fallback in allowed origins', () => {
    const allowed = getAllowedOrigins();
    expect(allowed).toContain('https://nexoone.asia');
    expect(allowed).toContain('https://www.nexoone.asia');
    expect(allowed).toContain('https://nexo-one-drab.vercel.app');
  });

  it('preserves noindex, nofollow in index.html and Disallow: / in public/robots.txt', () => {
    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toContain('content="noindex, nofollow"');
    expect(html).toContain('rel="canonical" href="https://nexoone.asia/"');
    expect(html).toContain('"@type": "Organization"');

    const robots = fs.readFileSync(path.resolve(process.cwd(), 'public/robots.txt'), 'utf8');
    expect(robots).toContain('Disallow: /');

    const sitemap = fs.readFileSync(path.resolve(process.cwd(), 'public/sitemap.xml'), 'utf8');
    expect(sitemap).toContain('https://nexoone.asia/');
    expect(sitemap).not.toContain('vercel.app');
  });

  it('keeps Vercel Hobby serverless /api/ file count <= 12', () => {
    const countFiles = (dir: string): number => {
      let count = 0;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) count += countFiles(full);
        else if (entry.name.endsWith('.ts') || entry.name.endsWith('.js')) count += 1;
      }
      return count;
    };
    expect(countFiles(path.resolve(process.cwd(), 'api'))).toBeLessThanOrEqual(12);
  });
});

describe('Mega 11 — CMS Allowlist HTML & URL Sanitization Hardening', () => {
  it('blocks script, svg, math, iframe, style, event handlers, and encoded javascript URLs', () => {
    const dirty = [
      '<script>alert(1)</script>',
      '<svg onload="alert(2)"><circle /></svg>',
      '<math><mtext>x</mtext></math>',
      '<iframe src="https://evil.test"></iframe>',
      '<style>body{background:url(javascript:alert(3))}</style>',
      '<a href="&#106;&#97;&#118;&#97;&#115;&#99;&#114;&#105;&#112;&#116;:alert(4)" onclick="evil()">Click</a>',
      '<img src="x" onerror="alert(5)" style="color:red" />',
      '<p>Safe <strong>text</strong></p>',
    ].join('');

    const clean = sanitizeCmsHtml(dirty);
    expect(clean).not.toMatch(/<script|<svg|<math|<iframe|<style/i);
    expect(clean).not.toMatch(/onerror|onload|onclick|javascript:|style=/i);
    expect(clean).toContain('<p>Safe <strong>text</strong></p>');
    expect(clean).toContain('<a>Click</a>');
  });

  it('blocks obfuscated protocol-relative, backslash, data:, and vbscript: URLs', () => {
    expect(sanitizeExternalOrRelativeUrl('//evil.com/path')).toBeNull();
    expect(sanitizeExternalOrRelativeUrl('/\\evil.com')).toBeNull();
    expect(sanitizeExternalOrRelativeUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeExternalOrRelativeUrl('vbscript:msgbox(1)')).toBeNull();
    expect(sanitizeExternalOrRelativeUrl('JaVaScRiPt:alert(1)')).toBeNull();
    expect(sanitizeExternalOrRelativeUrl('https://nexoone.asia/services')).toBe('https://nexoone.asia/services');
    expect(sanitizeExternalOrRelativeUrl('/portfolio')).toBe('/portfolio');
  });
});

describe('Mega 11 — Multi-Organization Per-Org Role Isolation', () => {
  const multiOrgUser: AuthenticatedActor = {
    uid: 'user-a',
    email: 'usera@example.com',
    emailVerified: true,
    displayName: 'User A',
    role: 'business_customer',
    isSuperAdmin: false,
    isAuthenticated: true,
    organizationId: 'ORG-01',
    status: 'active',
    orgRole: 'organization_admin',
    orgRoles: {
      'ORG-01': 'organization_admin',
      'ORG-02': 'employee',
    },
    orgMembershipStatuses: {
      'ORG-01': 'active',
      'ORG-02': 'active',
      'ORG-03': 'revoked',
      'ORG-04': 'suspended',
    },
    memberOrgIds: ['ORG-01', 'ORG-02'],
    partnerIds: [],
  };

  it('grants organization_admin only in ORG-01 and NOT in ORG-02', () => {
    expect(resolveActorOrgRole(multiOrgUser, 'ORG-01')).toBe('organization_admin');
    expect(resolveActorOrgRole(multiOrgUser, 'ORG-02')).toBe('employee');
    expect(() => assertOrgRole(multiOrgUser, 'ORG-01', ['organization_admin'])).not.toThrow();
    expect(() => assertOrgRole(multiOrgUser, 'ORG-02', ['organization_admin'])).toThrow();
  });

  it('blocks revoked and suspended memberships on org scoping and membership guards', () => {
    expect(() => resolveScopedOrganizationId(multiOrgUser, 'ORG-03')).toThrow();
    expect(() => resolveScopedOrganizationId(multiOrgUser, 'ORG-04')).toThrow();
    expect(() => assertActiveOrgMembership(multiOrgUser, 'ORG-03')).toThrow();
    expect(() => assertActiveOrgMembership(multiOrgUser, 'ORG-04')).toThrow();
    expect(resolveActorOrgRole(multiOrgUser, 'ORG-03')).toBeNull();
    expect(resolveActorOrgRole(multiOrgUser, 'ORG-99')).toBeNull();
  });
});

describe('Mega 11 — Superstore, Packages, Ecosystem, Search & Workflow Honesty', () => {
  it('defines 8 superstore groups and 10 CONTACT_FOR_QUOTE packages', () => {
    expect(SUPERSTORE_SOLUTION_GROUPS).toHaveLength(8);
    expect(BUSINESS_SOLUTION_PACKAGES_10).toHaveLength(10);
    expect(BUSINESS_SOLUTION_PACKAGES_10.every((p) => p.commercialPricingStatus === 'CONTACT_FOR_QUOTE')).toBe(true);
    const ids = new Set(BUSINESS_SOLUTION_PACKAGES_10.map((p) => p.packageId));
    expect(ids.size).toBe(10);
  });

  it('includes all required ecosystem entries (incl. BIZBOX) with zero fake SSO/API claims', () => {
    const names = INTEGRATION_REGISTRY.map((e) => e.name.toLowerCase());
    for (const required of ['nexo erp', 'vinaoffice', 'nestra', 'ntrip', 'socivi', 'bizbox', 'vietsource', 'viecai', 'vista24', 'thôngtinhọchành', 'imix']) {
      expect(names.some((n) => n.includes(required))).toBe(true);
    }
    expect(INTEGRATION_REGISTRY.every((e) => e.ssoConnected === false && e.apiEndpointConfigured === false)).toBe(true);
    expect(CLIENT_REFERENCE_PROJECTS.some((r) => r.liveUrl.includes('roarcoffee.vn'))).toBe(true);
  });

  it('never displays a service as ACTIVE without a verified activation record', () => {
    expect(canDisplayServiceAsActive('ACTIVE', false)).toBe(false);
    expect(canDisplayServiceAsActive('ACTIVE', true)).toBe(true);
    expect(canDisplayServiceAsActive('PAYMENT_PENDING', true)).toBe(false);
  });

  it('supports Vietnamese accent-insensitive and synonym search', () => {
    expect(normalizeVietnamese('Tên Miền Doanh Nghiệp')).toBe('ten mien doanh nghiep');
    expect(matchesVietnameseSearch('Đăng ký tên miền .vn', 'ten mien')).toBe(true);
    expect(matchesVietnameseSearch('Domain registration service', 'tên miền')).toBe(true);
    expect(matchesVietnameseSearch('Nền tảng du lịch & khách sạn', 'ntrip')).toBe(true);
  });

  it('classifies all 20 automation workflows WF001–WF020', () => {
    expect(Object.keys(WORKFLOW_ACTION_CLASSIFICATION)).toHaveLength(20);
  });
});
