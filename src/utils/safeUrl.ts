import { FilterXSS, escapeAttrValue } from 'xss';

/**
 * Safe URL & HTML sanitization helpers for CMS, Page Builder, Media Manager,
 * and Ecosystem Registry external links.
 * Uses the maintained `xss` allowlist parser (isomorphic across Browser, Vite,
 * Node.js, and Vercel serverless) instead of fragile regex stripping.
 */

function decodeHtmlEntitiesBasic(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);?/gi, (_m, hex: string) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#([0-9]+);?/g, (_m, dec: string) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&colon;/gi, ':')
    .replace(/&tab;/gi, '')
    .replace(/&newline;/gi, '');
}

export function sanitizeExternalOrRelativeUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;

  // Decode entity-encoded protocols and strip ASCII control chars/whitespace tricks
  const decoded = decodeHtmlEntitiesBasic(raw).replace(/[\u0000-\u0020\u007F]+/g, '').trim();
  const trimmed = raw.trim();
  if (!trimmed || !decoded) return null;

  // Reject control chars and protocol-relative bypasses (including backslash tricks like \/\/evil.com)
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return null;
  if (decoded.startsWith('//') || decoded.startsWith('\\') || /^\/\\/.test(decoded)) return null;

  // Allow safe internal relative paths starting with a single slash
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return null;
    return trimmed;
  }

  // Block dangerous schemes even when obfuscated with entities/case/whitespace
  if (/^(javascript|vbscript|data|file|blob):/i.test(decoded)) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function isSafeHttpUrl(raw: string | null | undefined): boolean {
  const safe = sanitizeExternalOrRelativeUrl(raw);
  return Boolean(safe && (safe.startsWith('https://') || safe.startsWith('http://')));
}

const STRICT_CMS_XSS_FILTER = new FilterXSS({
  allowCommentTag: false,
  stripIgnoreTag: true,
  stripIgnoreTagBody: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'svg', 'math', 'noscript', 'template', 'textarea', 'title'],
  whiteList: {
    a: ['href', 'title', 'target', 'rel'],
    p: [],
    br: [],
    hr: [],
    div: [],
    span: [],
    strong: [],
    b: [],
    em: [],
    i: [],
    u: [],
    s: [],
    small: [],
    sub: [],
    sup: [],
    mark: [],
    blockquote: [],
    code: [],
    pre: [],
    h1: [],
    h2: [],
    h3: [],
    h4: [],
    h5: [],
    h6: [],
    ul: [],
    ol: [],
    li: [],
    table: [],
    thead: [],
    tbody: [],
    tfoot: [],
    tr: [],
    th: ['colspan', 'rowspan'],
    td: ['colspan', 'rowspan'],
    img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
  },
  onTagAttr: (tag, name, value) => {
    const lowerTag = tag.toLowerCase();
    const lowerName = name.toLowerCase();

    // Always block inline event handlers and inline style injection
    if (lowerName.startsWith('on') || lowerName === 'style' || lowerName === 'srcdoc' || lowerName === 'formaction') {
      return '';
    }

    if ((lowerTag === 'a' && lowerName === 'href') || (lowerTag === 'img' && lowerName === 'src')) {
      const safe = sanitizeExternalOrRelativeUrl(value);
      if (!safe) return '';
      return `${lowerName}="${escapeAttrValue(safe)}"`;
    }

    if (lowerTag === 'a' && lowerName === 'target') {
      return value === '_blank' ? 'target="_blank" rel="noopener noreferrer"' : '';
    }

    if (lowerTag === 'a' && lowerName === 'rel') {
      return 'rel="noopener noreferrer"';
    }

    if ((lowerTag === 'td' || lowerTag === 'th') && (lowerName === 'colspan' || lowerName === 'rowspan')) {
      const n = Number.parseInt(value, 10);
      return Number.isFinite(n) && n >= 1 && n <= 20 ? `${lowerName}="${n}"` : '';
    }

    if (lowerTag === 'img' && (lowerName === 'width' || lowerName === 'height')) {
      const n = Number.parseInt(value, 10);
      return Number.isFinite(n) && n >= 1 && n <= 4000 ? `${lowerName}="${n}"` : '';
    }

    if (lowerTag === 'img' && lowerName === 'loading') {
      return value === 'lazy' || value === 'eager' ? `loading="${value}"` : '';
    }

    return undefined;
  },
  safeAttrValue: (_tag, _name, value) => escapeAttrValue(value),
  escapeHtml: (html) =>
    html
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;'),
});

/**
 * Sanitizes rich HTML content authored in CMS / Page Builder using an explicit
 * allowlist parser (`xss`). Strips scripts, SVG, MathML, iframes, forms, styles,
 * inline event handlers, CSS expressions, and encoded javascript:/data:/vbscript: URLs.
 */
export function sanitizeCmsHtml(rawHtml: string | null | undefined): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  return STRICT_CMS_XSS_FILTER.process(rawHtml);
}
