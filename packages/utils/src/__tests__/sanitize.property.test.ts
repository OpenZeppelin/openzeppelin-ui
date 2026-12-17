/**
 * Property-based tests for `sanitizeHtml`: fast-check generates hostile and
 * well-formed inputs, and each property states something the sanitizer must
 * guarantee for every input. A failure prints the seed and the shrunk input.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { sanitizeHtml } from '../sanitize';

const ALLOWED_TAGS = new Set(['a', 'b', 'strong', 'i', 'em', 'code', 'br', 'ul', 'ol', 'li', 'p']);
const ANCHOR_ATTRIBUTES = new Set(['href', 'title', 'target', 'rel']);
const ALLOWED_TARGETS = new Set(['_blank', '_self', '_parent', '_top']);
const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);
const URL_BASE = 'https://example.test/';

/** A `rel` value's tokens in lower case, split on ASCII whitespace. */
function relTokens(rel: string | null): string[] {
  return (rel ?? '')
    .toLowerCase()
    .split(/[\t\n\f\r ]+/)
    .filter(Boolean);
}

/** Parses sanitizer output the way `dangerouslySetInnerHTML` would. */
function render(html: string): HTMLElement {
  const container = document.createElement('div');
  container.innerHTML = sanitizeHtml(html);
  return container;
}

/** Asserts the rendered output holds only allowlisted elements and attributes. */
function expectAllowlisted(container: HTMLElement): void {
  for (const element of Array.from(container.querySelectorAll('*'))) {
    const tag = element.tagName.toLowerCase();
    expect(ALLOWED_TAGS.has(tag), `unexpected <${tag}>`).toBe(true);

    for (const { name, value } of Array.from(element.attributes)) {
      expect(tag === 'a' && ANCHOR_ATTRIBUTES.has(name), `unexpected ${name} on <${tag}>`).toBe(
        true
      );
      if (name === 'target') expect(ALLOWED_TARGETS.has(value.toLowerCase())).toBe(true);
      if (name === 'target' && value.toLowerCase() === '_blank') {
        const rel = relTokens(element.getAttribute('rel'));
        expect(rel, 'rel of a target="_blank" link').toEqual(
          expect.arrayContaining(['noopener', 'noreferrer'])
        );
        expect(rel).not.toContain('opener');
      }
      // An href the URL parser rejects is never followed, so only a parsable
      // one has a protocol to check.
      if (name === 'href' && URL.canParse(value, URL_BASE)) {
        expect(SAFE_PROTOCOLS.has(new URL(value, URL_BASE).protocol), `href ${value}`).toBe(true);
      }
    }
  }
}

/**
 * One character of a URL scheme, written the many ways a browser still reads it.
 * Only the decimal reference goes without `;`: scheme letters are never decimal
 * digits, but a following `a`–`f` would extend an unterminated hex reference.
 */
function obfuscatedChar(char: string): fc.Arbitrary<string> {
  const code = char.codePointAt(0) as number;
  return fc.constantFrom(
    char,
    char.toUpperCase(),
    `&#${code};`,
    `&#${code}`,
    `&#000${code};`,
    `&#x${code.toString(16)};`,
    `&#X${code.toString(16).toUpperCase()};`
  );
}

/**
 * Characters the sanitizer strips from a scheme, raw or as references (browsers
 * strip tab/LF/CR anywhere, C0 and space at the edges).
 */
const schemeNoise = fc.array(
  fc.constantFrom(
    '\t',
    '\n',
    '\r',
    ' ',
    '\u0000',
    '\u0001',
    '\u001f',
    '&Tab;',
    '&NewLine;',
    '&#9;'
  ),
  { maxLength: 2 }
);

/** A `javascript:`, `vbscript:` or `data:` URL hidden behind case, references and noise. */
const obfuscatedDangerousHref = fc
  .constantFrom('javascript', 'vbscript', 'data')
  .chain((scheme) =>
    fc.tuple(
      schemeNoise,
      fc.tuple(...Array.from(scheme, (char) => fc.tuple(obfuscatedChar(char), schemeNoise))),
      fc.constantFrom(':', '&colon;', '&#58;', '&#x3a;', '&#X3A;')
    )
  )
  .map(
    ([lead, chars, colon]) =>
      lead.join('') + chars.map(([char, noise]) => char + noise.join('')).join('') + colon
  );

/** Attribute values aimed at the allowlist: bad schemes and targets, quote breakouts. */
const hostileAttributeValue = fc.oneof(
  obfuscatedDangerousHref.map((scheme) => `${scheme}alert(1)`),
  fc.constantFrom(
    'https://example.test/',
    '_blank',
    '_TOP',
    'evil',
    'javascript:alert(1)',
    'alert(1)',
    'color:red',
    '" onclick="alert(1)',
    "' onclick='alert(1)",
    '&quot; onclick=&quot;alert(1)',
    '&#34;&#62;&#60;script&#62;alert(1)//',
    'x&lt;b&gt;y',
    '&amp;quot;',
    'opener',
    'NoOpener OPENER'
  ),
  fc.string({ maxLength: 8 })
);

/** A whole start tag with attributes, so attribute rules are reached on most runs. */
const hostileTag = fc
  .tuple(
    fc.constantFrom('a', 'A', 'b', 'p', 'li', 'img', 'svg', 'iframe', 'div', 'script', 'ScRiPt'),
    fc.array(
      fc.tuple(
        fc.oneof(
          fc.constantFrom(
            'href',
            'HREF',
            'title',
            'target',
            'rel',
            'style',
            'onclick',
            'OnMouseOver',
            'src',
            'constructor'
          ),
          fc.stringMatching(/^[a-z]{1,6}$/)
        ),
        fc.constantFrom('"', "'", '', null),
        hostileAttributeValue
      ),
      { maxLength: 4 }
    ),
    fc.constantFrom('>', '/>', ' >')
  )
  .map(
    ([tag, attributes, end]) =>
      `<${tag}${attributes
        .map(([name, quote, value]) =>
          quote === null ? ` ${name}` : ` ${name}=${quote}${value}${quote}`
        )
        .join('')}${end}`
  );

/**
 * Fragments that exercise the sanitizer's edges: tag boundaries, raw-text
 * blocks, attribute quoting, entities, dangerous schemes and handlers.
 */
const hostileFragment = fc.oneof(
  hostileTag,
  fc.constantFrom(
    '<',
    '>',
    '</',
    '/>',
    '<!--',
    '-->',
    '<!doctype html>',
    '<script>',
    '</script>',
    '</script >',
    '<SCRIPT foo>',
    '<style>',
    '</style>',
    '<scr',
    'ipt>',
    '<a',
    '<a ',
    '</a>',
    '<img src=x onerror=alert(1)>',
    '<svg onload=alert(1)>',
    '<iframe src="javascript:alert(1)">',
    '<b>',
    '<p>',
    '<br/>',
    '<li>',
    ' href=',
    ' title=',
    ' target=',
    ' rel=',
    ' onclick=',
    ' oonnclick=',
    ' style=',
    '=',
    '"',
    "'",
    '`',
    'javascript:',
    'JaVaScRiPt:',
    'vbscript:',
    'data:text/html,',
    'https://example.test/',
    'mailto:x@example.test',
    '&',
    '&#',
    '&#x',
    ';',
    '&colon;',
    '&Tab;',
    '&NewLine;',
    '&#58;',
    '&#x3a;',
    '&#106;',
    '&amp;',
    '&lt;',
    '&quot;',
    '_blank',
    'constructor',
    '__proto__',
    ' ',
    '\t',
    '\n',
    '\u0000',
    '\u001f'
  ),
  fc.string({ maxLength: 8 })
);

const hostileHtml = fc.array(hostileFragment, { maxLength: 40 }).map((parts) => parts.join(''));

/** Any input: hostile fragment soup or arbitrary UTF-16, controls and lone surrogates included. */
const anyInput = fc.oneof(hostileHtml, fc.string({ unit: 'binary', maxLength: 200 }));

/** Text with no markup characters, kept as written by the sanitizer. */
const plainText = fc.string({ maxLength: 12 }).map((text) => text.replace(/[<>]/g, ''));

/** Attribute values with nothing to decode or escape. */
const attributeValue = fc.stringMatching(/^[\w .,/-]{0,12}$/);

/** Well-formed markup built only from the allowlist, as adapter notes are written. */
const allowlistedMarkup: fc.Arbitrary<string> = fc.letrec<{ node: string; nodes: string }>(
  (tie) => ({
    node: fc.oneof(
      { depthSize: 'small', withCrossShrink: true },
      plainText,
      fc.constant('<br>'),
      fc
        .tuple(
          fc.constantFrom('b', 'strong', 'i', 'em', 'code', 'p', 'ul', 'ol', 'li'),
          tie('nodes')
        )
        .map(([tag, inner]) => `<${tag}>${inner}</${tag}>`),
      fc
        .tuple(
          fc.constantFrom(
            'https://example.test/',
            'HTTPS://example.test/',
            'http://example.test/',
            'MailTo:',
            '/',
            '#'
          ),
          attributeValue,
          attributeValue,
          tie('nodes')
        )
        .map(
          ([prefix, path, title, inner]) =>
            `<a href="${prefix}${path}" title="${title}" target="_blank" rel="noopener noreferrer">${inner}</a>`
        )
    ),
    nodes: fc.array(tie('node'), { maxLength: 4 }).map((nodes) => nodes.join('')),
  })
).nodes;

/** A `rel` value mixing the tokens the `target="_blank"` rule handles, in any case, with others. */
const relValue = fc
  .array(
    fc.tuple(
      fc.constantFrom(' ', '  ', '\t', '\n'),
      fc.constantFrom(
        'opener',
        'Opener',
        'OPENER',
        'noopener',
        'NoOpener',
        'NOOPENER',
        'noreferrer',
        'NoReferrer',
        'NOREFERRER',
        'nofollow',
        'External'
      )
    ),
    { maxLength: 5 }
  )
  .map((tokens) => tokens.map(([separator, token]) => separator + token).join(''));

/**
 * An <a> with an href, the given target and maybe a rel, in any attribute order.
 * Returns the markup and the rel as written (`undefined` when there is none).
 */
function anchorWith(
  target: fc.Arbitrary<string | null>
): fc.Arbitrary<{ html: string; rel: string | undefined }> {
  return fc
    .tuple(target, fc.option(relValue, { nil: undefined }), fc.constantFrom('"', "'"))
    .chain(([targetValue, rel, quote]) => {
      const attributes = [' href="/x"'];
      if (targetValue !== null) attributes.push(` target=${quote}${targetValue}${quote}`);
      if (rel !== undefined) attributes.push(` rel=${quote}${rel}${quote}`);
      return fc
        .shuffledSubarray(attributes, { minLength: attributes.length })
        .map((ordered) => ({ html: `<a${ordered.join('')}>x</a>`, rel }));
    });
}

/** A link the sanitizer keeps with `target="_blank"`, in any case. */
const blankTargetAnchor = anchorWith(fc.constantFrom('_blank', '_BLANK', '_Blank'));

/** A link without a kept `target="_blank"`: another target, a dropped one, or none. */
const otherTargetAnchor = anchorWith(
  fc.constantFrom('_self', '_TOP', '_parent', 'evil', ' _blank', '_blank_', null)
);

/**
 * A <script> or <style> element in any case, with any attributes, hostile
 * content and an end tag that browsers still accept (`</script >`, `</SCRIPT x>`).
 */
const rawTextBlock = fc
  .tuple(
    fc.constantFrom('script', 'SCRIPT', 'ScRiPt', 'style', 'Style'),
    fc.constantFrom('', ' type="text/javascript"', ' src=x', ' a=">"'),
    hostileHtml.filter((content) => !/<\/(script|style)/i.test(content)),
    fc.constantFrom('', ' ', '\n', ' foo', ' x="y"')
  )
  .map(
    ([tag, attributes, content, endJunk]) =>
      `<${tag}${attributes}>${content}</${
        // the end tag matches the start tag's name in any case
        tag.toLowerCase() === 'script' ? 'sCrIpT' : 'STYLE'
      }${endJunk}>`
  );

describe('sanitizeHtml properties', () => {
  it('returns a string and never throws, whatever the input', () => {
    fc.assert(
      fc.property(anyInput, (html) => {
        expect(typeof sanitizeHtml(html)).toBe('string');
      }),
      { numRuns: 1000 }
    );
  });

  it('renders only allowlisted elements and attributes, with safe link targets', () => {
    fc.assert(
      fc.property(anyInput, (html) => {
        expectAllowlisted(render(html));
      }),
      { numRuns: 1000 }
    );
  });

  it('is idempotent: sanitizing its own output changes nothing', () => {
    fc.assert(
      fc.property(anyInput, (html) => {
        const once = sanitizeHtml(html);
        expect(sanitizeHtml(once)).toBe(once);
      }),
      { numRuns: 1000 }
    );
  });

  it('drops a dangerous href however its scheme is obfuscated', () => {
    fc.assert(
      fc.property(
        obfuscatedDangerousHref,
        fc.constantFrom('"', "'"),
        fc.constantFrom('', ' title="t"', ' target="_blank"'),
        (href, quote, extra) => {
          const anchor = render(
            `<a href=${quote}${href}alert(1)${quote}${extra}>x</a>`
          ).querySelector('a');
          expect(anchor).not.toBeNull();
          expect(anchor?.hasAttribute('href')).toBe(false);
        }
      ),
      { numRuns: 500 }
    );
  });

  it('drops <script> and <style> blocks together with their content', () => {
    fc.assert(
      fc.property(allowlistedMarkup, rawTextBlock, allowlistedMarkup, (before, block, after) => {
        expect(sanitizeHtml(before + block + after)).toBe(before + after);
      }),
      { numRuns: 500 }
    );
  });

  it('gives a target="_blank" link noopener and noreferrer, keeping its other rel tokens', () => {
    fc.assert(
      fc.property(blankTargetAnchor, ({ html, rel }) => {
        const once = sanitizeHtml(html);
        expect(sanitizeHtml(once)).toBe(once);

        const anchor = render(html).querySelector('a');
        const unique = [...new Set(relTokens(rel ?? ''))].filter((token) => token !== 'opener');
        const added = ['noopener', 'noreferrer'].filter((token) => !unique.includes(token));
        expect(relTokens(anchor?.getAttribute('rel') ?? null)).toEqual([...unique, ...added]);
      }),
      { numRuns: 500 }
    );
  });

  it('leaves rel as written on links without a kept target="_blank"', () => {
    fc.assert(
      fc.property(otherTargetAnchor, ({ html, rel }) => {
        const anchor = render(html).querySelector('a');
        expect(anchor?.getAttribute('rel') ?? undefined).toBe(rel);
      }),
      { numRuns: 300 }
    );
  });

  it('leaves text without angle brackets unchanged', () => {
    fc.assert(
      fc.property(
        fc.string({ unit: 'binary', maxLength: 200 }).filter((text) => !/[<>]/.test(text)),
        (text) => {
          expect(sanitizeHtml(text)).toBe(text);
        }
      )
    );
  });

  it('keeps well-formed allowlisted markup exactly as written', () => {
    fc.assert(
      fc.property(allowlistedMarkup, (html) => {
        expect(sanitizeHtml(html)).toBe(html);
      }),
      { numRuns: 300 }
    );
  });
});
