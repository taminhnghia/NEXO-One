/**
 * Safe URL & HTML sanitization helpers for CMS, Page Builder, Media Manager,
 * and Ecosystem Registry external links.
 * Strictly allows only http:/https: external URLs and safe relative paths,
 * blocking javascript:, data:, vbscript:, and protocol-relative bypasses.
 */

export function sanitizeExternalOrRelativeUrl(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Reject control characters and protocol-relative URLs
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return null;
  if (trimmed.startsWith('//')) return null;

  // Allow safe internal relative paths starting with a single slash
  if (trimmed.startsWith('/')) {
    return trimmed;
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

/**
 * Strips script/iframe/object/embed tags, inline event handlers, and javascript: URIs
 * from rich HTML content authored in CMS / Page Builder.
 */
export function sanitizeCmsHtml(rawHtml: string | null | undefined): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '';
  let html = rawHtml;

  // Remove dangerous elements and their inner content
  html = html.replace(/<(script|style|iframe|object|embed|form|svg|math)[^>]*>[\s\S]*?<\/\1>/gi, '');
  html = html.replace(/<(script|style|iframe|object|embed|form|link|meta|base)[^>]*\/?>/gi, '');

  // Strip inline event handlers (on*=...)
  html = html.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  // Neutralize javascript:, vbscript:, data: URIs inside href/src attributes
  html = html.replace(
    /\s+(href|src)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (_full, attr: string, _rawVal: string, dQuoted?: string, sQuoted?: string, unquoted?: string) => {
      const value = (dQuoted ?? sQuoted ?? unquoted ?? '').trim();
      const safe = sanitizeExternalOrRelativeUrl(value);
      if (!safe) return ` ${attr}="#"`;
      return ` ${attr}="${safe.replace(/"/g, '&quot;')}"`;
    }
  );

  return html;
}
