const ALLOWED_TAGS = new Set(['a', 'b', 'strong', 'i', 'em', 'code', 'br', 'ul', 'ol', 'li', 'p']);

const ALLOWED_URL_SCHEMES = new Set(['http', 'https', 'mailto']);

const ALLOWED_TARGETS = new Set(['_blank', '_self', '_parent', '_top']);

// The patterns below never scan past the next `<` or `>` (and attribute names
// are consumed whole), so matching stays linear on hostile input such as
// `<a<a<a…` or `<a !!!!…` without a closing `>`.

// Lookups keyed by input text use Map/Set, never plain objects, so names such
// as `constructor` cannot reach Object.prototype.

/** End tags of the elements dropped together with their content. */
const RAW_TEXT_END_TAGS = new Map<string, RegExp>([
  ['script', /<\/script\b[^<>]*>/gi],
  ['style', /<\/style\b[^<>]*>/gi],
]);

const TAG_PATTERN = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^<>]*)>/g;

const ATTRIBUTE_PATTERN = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>`]+)))?/g;

const NAMED_ENTITIES = new Map<string, string>([
  ['amp', '&'],
  ['lt', '<'],
  ['gt', '>'],
  ['quot', '"'],
  ['apos', "'"],
  ['colon', ':'],
  ['tab', '\t'],
  ['newline', '\n'],
]);

function escapeText(text: string): string {
  return text.replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Decodes the character references a browser would resolve in an attribute value.
 * Named references need their `;`, so query strings such as `?a=1&tab=2` or
 * `&lt=2` stay as written.
 */
function decodeEntities(value: string): string {
  return value.replace(
    /&(?:#(\d+);?|#x([0-9a-f]+);?|([a-z]+);)/gi,
    (match, dec?: string, hex?: string, name?: string) => {
      if (dec || hex) {
        const codePoint = dec ? parseInt(dec, 10) : parseInt(hex as string, 16);
        return codePoint > 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : '';
      }
      return NAMED_ENTITIES.get((name as string).toLowerCase()) ?? match;
    }
  );
}

function isSafeUrl(url: string): boolean {
  // Browsers ignore ASCII whitespace and control characters inside a scheme.
  const compact = url.replace(/[\u0000- \u007f]/g, '');
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(compact);
  return !scheme || ALLOWED_URL_SCHEMES.has(scheme[1].toLowerCase());
}

/** Splits a `rel` value on ASCII whitespace, as browsers split token lists. */
function relTokens(value: string): string[] {
  return value.split(/[\t\n\f\r ]+/).filter(Boolean);
}

/**
 * The `rel` of a link that opens a new tab. Browsers older than the
 * `noopener`-by-default change, and some webviews, otherwise hand the new page
 * `window.opener`. Tokens keep their order and first spelling; `opener` would
 * undo `noopener`, so it is dropped.
 */
function blankTargetRel(rel: string | undefined): string {
  const tokens = new Map<string, string>();
  for (const token of [...relTokens(rel ?? ''), 'noopener', 'noreferrer']) {
    const key = token.toLowerCase();
    if (key !== 'opener' && !tokens.has(key)) tokens.set(key, token);
  }
  return Array.from(tokens.values()).join(' ');
}

function sanitizeAnchorAttributes(rawAttributes: string): string {
  // Insertion-ordered, so attributes keep their input order.
  const kept = new Map<string, string>();
  const seen = new Set<string>();

  for (const match of rawAttributes.matchAll(ATTRIBUTE_PATTERN)) {
    const name = match[1].toLowerCase();
    if (seen.has(name)) continue; // browsers use the first occurrence
    seen.add(name);

    const rawValue = match[2] ?? match[3] ?? match[4];
    if (rawValue === undefined) continue; // valueless attribute: nothing to keep
    const value = decodeEntities(rawValue);

    if (name === 'href' && !isSafeUrl(value)) continue;
    if (name === 'target' && !ALLOWED_TARGETS.has(value.toLowerCase())) continue;
    if (name !== 'href' && name !== 'title' && name !== 'target' && name !== 'rel') continue;

    kept.set(name, value);
  }

  // Updates an existing rel in place, or appends one after the other attributes.
  if (kept.get('target')?.toLowerCase() === '_blank') {
    kept.set('rel', blankTargetRel(kept.get('rel')));
  }

  return Array.from(kept, ([name, value]) => ` ${name}="${escapeAttribute(value)}"`).join('');
}

/**
 * Minimal HTML sanitizer for client-side rendering of adapter-provided notes.
 *
 * The output is rebuilt from an allowlist rather than produced by deleting
 * dangerous substrings from the input, so nested or split payloads
 * (`<scr<script>ipt>`, `oonnclick=`) cannot reassemble into markup:
 *
 * - Keeps only these tags: a, b, strong, i, em, code, br, ul, ol, li, p.
 *   Other tags are dropped and their text content is kept.
 * - Drops <script> and <style> elements together with their content, whatever
 *   the case or spacing of the end tag (`</script >`, `</SCRIPT foo>`). An
 *   unclosed block drops the rest of the input.
 * - Kept tags lose every attribute except `href`, `title`, `target` and `rel`
 *   on `<a>`. So inline event handlers (on*) and `style` never survive.
 * - Keeps `target` only for `_blank`, `_self`, `_parent` and `_top`. A link
 *   that keeps `target="_blank"` always gets `rel="noopener noreferrer"`:
 *   the two tokens are added to any `rel` already there, without duplicates
 *   and with any `opener` token removed. Other links keep `rel` as written.
 * - Keeps `href` only for http:, https: and mailto: URLs or URLs without a
 *   scheme. `javascript:`, `data:` and other schemes are removed, including
 *   when hidden with entities or whitespace.
 * - Escapes `<` and `>` in text, so stray brackets and comments render as text.
 *   A `<` or `>` inside a quoted attribute value ends the tag early; the
 *   remainder is then escaped text. HTML comments and doctypes are not tags,
 *   so they also render as escaped text.
 *
 * This utility is intentionally small and dependency-free. If we decide to
 * allow richer HTML, we can swap this implementation with a vetted library
 * (e.g., DOMPurify) behind the same function signature.
 *
 * @param html - Untrusted HTML, such as an adapter-provided note.
 * @returns Markup that is safe to pass to `dangerouslySetInnerHTML`, or an
 *   empty string for empty input.
 * @example
 * ```ts
 * sanitizeHtml('<strong>Note:</strong> <a href="javascript:alert(1)" onclick="x()">docs</a>');
 * // => '<strong>Note:</strong> <a>docs</a>'
 * ```
 */
export function sanitizeHtml(html: string): string {
  if (!html) return '';

  let out = '';
  let cursor = 0;
  TAG_PATTERN.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = TAG_PATTERN.exec(html)) !== null) {
    const [token, closingSlash, rawName, rawAttributes] = match;
    out += escapeText(html.slice(cursor, match.index));
    cursor = match.index + token.length;

    const name = rawName.toLowerCase();
    const isClosing = closingSlash === '/';

    const rawTextEnd = RAW_TEXT_END_TAGS.get(name);
    if (rawTextEnd && !isClosing) {
      rawTextEnd.lastIndex = cursor;
      const end = rawTextEnd.exec(html);
      cursor = end ? end.index + end[0].length : html.length;
      TAG_PATTERN.lastIndex = cursor;
      continue;
    }

    if (!ALLOWED_TAGS.has(name)) continue;

    if (isClosing) {
      out += `</${name}>`;
    } else {
      out += `<${name}${name === 'a' ? sanitizeAnchorAttributes(rawAttributes) : ''}>`;
    }
  }

  out += escapeText(html.slice(cursor));
  return out;
}
