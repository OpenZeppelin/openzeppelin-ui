import { describe, expect, it } from 'vitest';

import { sanitizeHtml } from '../sanitize';

/** Parses sanitizer output the way `dangerouslySetInnerHTML` would. */
function render(html: string): HTMLElement {
  const container = document.createElement('div');
  container.innerHTML = sanitizeHtml(html);
  return container;
}

/** Asserts the rendered output has no element or attribute that can run script. */
function expectInert(html: string): void {
  const container = render(html);
  expect(container.querySelector('script, style, iframe, img, svg, object, embed')).toBeNull();

  for (const element of Array.from(container.querySelectorAll('*'))) {
    for (const attribute of Array.from(element.attributes)) {
      expect(attribute.name).not.toMatch(/^on/i);
      expect(attribute.name).not.toBe('style');
      if (attribute.name === 'href') {
        expect(attribute.value.replace(/[\u0000- ]/g, '')).not.toMatch(
          /^(javascript|data|vbscript):/i
        );
      }
    }
  }
}

describe('sanitizeHtml', () => {
  describe('allowed markup', () => {
    it('returns an empty string for empty input', () => {
      expect(sanitizeHtml('')).toBe('');
    });

    it('keeps adapter note markup unchanged', () => {
      const line =
        '<strong>V2 API (Recommended):</strong> Supports all Etherscan-compatible explorers across multiple chains with a single API key.';
      expect(sanitizeHtml(line)).toBe(line);
    });

    it('keeps every allowlisted tag', () => {
      const html =
        '<p><b>b</b><strong>s</strong><i>i</i><em>e</em><code>c</code><br><ul><li>u</li></ul><ol><li>o</li></ol></p>';
      expect(sanitizeHtml(html)).toBe(html);
    });

    it('normalises tag names to lower case', () => {
      expect(sanitizeHtml('<STRONG>x</STRONG>')).toBe('<strong>x</strong>');
    });

    it('keeps safe link attributes', () => {
      expect(
        sanitizeHtml(
          '<a href="https://docs.openzeppelin.com/?a=1&amp;b=2" target="_blank" rel="noopener noreferrer" title="Docs">docs</a>'
        )
      ).toBe(
        '<a href="https://docs.openzeppelin.com/?a=1&amp;b=2" target="_blank" rel="noopener noreferrer" title="Docs">docs</a>'
      );
    });

    it('keeps relative, fragment and mailto links', () => {
      expect(sanitizeHtml('<a href="/settings">s</a>')).toBe('<a href="/settings">s</a>');
      expect(sanitizeHtml('<a href="#top">t</a>')).toBe('<a href="#top">t</a>');
      expect(sanitizeHtml("<a href='mailto:a@b.c'>m</a>")).toBe('<a href="mailto:a@b.c">m</a>');
    });

    it('escapes text that only looks like markup', () => {
      expect(sanitizeHtml('fee < 5 and > 1')).toBe('fee &lt; 5 and &gt; 1');
      expect(render('a <!-- <b>x</b> --> c').textContent).toBe('a <!-- x --> c');
    });
  });

  describe('script and style blocks', () => {
    it('drops a script element with its content', () => {
      expect(sanitizeHtml('a<script>alert(1)</script>b')).toBe('ab');
      expect(sanitizeHtml('a<style>body{display:none}</style>b')).toBe('ab');
    });

    // CodeQL js/bad-tag-filter: end tags with spaces, attributes or odd case.
    it.each([
      '<script>alert(1)</script >',
      '<script>alert(1)</script\t\n bar>',
      '<SCRIPT>alert(1)</SCRIPT>',
      '<script type="text/javascript">alert(1)</ScRiPt foo="bar">',
      '<style>x{}</style >',
    ])('drops %j entirely', (html) => {
      expect(sanitizeHtml(`a${html}b`)).toBe('ab');
    });

    it('drops everything after an unclosed script tag', () => {
      expect(sanitizeHtml('keep<script>alert(1)')).toBe('keep');
    });

    // CodeQL js/incomplete-multi-character-sanitization: removing one match can
    // join the leftovers into a new tag.
    it.each([
      '<scr<script>ipt>alert(1)</script>',
      '<scr<script></script>ipt>alert(1)</scr</script>ipt>',
      '<<script>script>alert(1)<</script>/script>',
      '<script<script>>alert(1)</script>',
    ])('does not reassemble a script tag from %j', (html) => {
      expectInert(html);
      expect(sanitizeHtml(html)).not.toMatch(/<script/i);
    });
  });

  describe('attributes', () => {
    it('removes inline event handlers in every quoting style', () => {
      expect(sanitizeHtml('<b onclick="alert(1)">x</b>')).toBe('<b>x</b>');
      expect(sanitizeHtml("<b onclick='alert(1)'>x</b>")).toBe('<b>x</b>');
      expect(sanitizeHtml('<b onclick=alert(1)>x</b>')).toBe('<b>x</b>');
      expect(sanitizeHtml('<a href="/x" onmouseover="alert(1)">x</a>')).toBe('<a href="/x">x</a>');
    });

    // CodeQL js/incomplete-multi-character-sanitization: removing `on...=` once
    // can leave a new handler behind.
    it.each([
      '<b ononclick=x onclick="alert(1)">x</b>',
      '<b oonclick="x"nclick="alert(1)">x</b>',
      '<a href="/" ononmouseover="x"="alert(1)">x</a>',
      '<p onclick="a" onclick=\'b\' onclick=c>x</p>',
      '<b on<b>click="alert(1)">x</b>',
    ])('leaves no event handler from %j', (html) => {
      expectInert(html);
    });

    it('drops attributes other than the anchor allowlist', () => {
      expect(sanitizeHtml('<p style="color:red" class="c" id="i">x</p>')).toBe('<p>x</p>');
      expect(sanitizeHtml('<a href="/x" style="position:fixed" class="c">x</a>')).toBe(
        '<a href="/x">x</a>'
      );
    });

    it('drops unknown target values', () => {
      expect(sanitizeHtml('<a href="/x" target="evil">x</a>')).toBe('<a href="/x">x</a>');
    });

    it.each([
      '<a href="javascript:alert(1)">x</a>',
      "<a href='javascript:alert(1)'>x</a>",
      '<a href=javascript:alert(1)>x</a>',
      '<a href="JaVaScRiPt:alert(1)">x</a>',
      '<a href=" javascript:alert(1)">x</a>',
      '<a href="java\tscript:alert(1)">x</a>',
      '<a href="java&#x09;script:alert(1)">x</a>',
      '<a href="jav&#x61;script:alert(1)">x</a>',
      '<a href="jav&#97;script:alert(1)">x</a>',
      '<a href="javascript&colon;alert(1)">x</a>',
      '<a href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==">x</a>',
      '<a href="vbscript:msgbox(1)">x</a>',
    ])('removes the unsafe href in %j', (html) => {
      expect(sanitizeHtml(html)).toBe('<a>x</a>');
      expectInert(html);
    });

    it('keeps the first of duplicate attributes, as browsers do', () => {
      expect(sanitizeHtml('<a href="/safe" href="javascript:alert(1)">x</a>')).toBe(
        '<a href="/safe">x</a>'
      );
      expect(sanitizeHtml('<a href="javascript:alert(1)" href="/safe">x</a>')).toBe('<a>x</a>');
      expect(sanitizeHtml('<a href href="javascript:alert(1)">x</a>')).toBe('<a>x</a>');
    });

    it('leaves named references without ";" in query strings as written', () => {
      expect(sanitizeHtml('<a href="https://x.io/?view=1&tab=roles">x</a>')).toBe(
        '<a href="https://x.io/?view=1&amp;tab=roles">x</a>'
      );
      expect(
        render('<a href="/q?a=1&lt=2&gt=3">x</a>').querySelector('a')?.getAttribute('href')
      ).toBe('/q?a=1&lt=2&gt=3');
    });

    it('still decodes terminated named and unterminated numeric references', () => {
      expect(sanitizeHtml('<a href="/q?a=1&amp;b=2" title="a&lt;b">x</a>')).toBe(
        '<a href="/q?a=1&amp;b=2" title="a&lt;b">x</a>'
      );
      expect(sanitizeHtml('<a href="jav&#97script:alert(1)">x</a>')).toBe('<a>x</a>');
    });

    it('keeps "=" inside an unquoted value', () => {
      expect(sanitizeHtml('<a href=https://x.io/?a=b&c=d>x</a>')).toBe(
        '<a href="https://x.io/?a=b&amp;c=d">x</a>'
      );
    });

    it('matches the JSDoc example', () => {
      expect(
        sanitizeHtml('<strong>Note:</strong> <a href="javascript:alert(1)" onclick="x()">docs</a>')
      ).toBe('<strong>Note:</strong> <a>docs</a>');
    });

    it('escapes quotes and ampersands inside kept attribute values', () => {
      const container = render('<a title=\'say "hi" & bye\' href="/x">x</a>');
      const anchor = container.querySelector('a');
      expect(anchor?.getAttribute('title')).toBe('say "hi" & bye');
      expect(anchor?.attributes).toHaveLength(2);
    });

    it('ends a tag at the first ">" even inside a quoted value, leaving the rest as text', () => {
      expect(sanitizeHtml('<a title="1 > 0" onclick="alert(1)">x</a>')).toBe(
        '<a> 0" onclick="alert(1)"&gt;x</a>'
      );
      expectInert('<a href="data:text/html,<script>alert(1)</script>">x</a>');
    });

    it('ends a tag at a "<" inside a quoted value, leaving the rest as text', () => {
      expect(sanitizeHtml('<a title="a<b" href="/x">x</a>')).toBe('&lt;a title="a<b>x</a>');
      expectInert('<a title="a<img src=x onerror=alert(1)>" href="/x">x</a>');
    });
  });

  // A target="_blank" link without noopener hands the new page window.opener
  // in older browsers and some webviews (#284).
  describe('target="_blank" links', () => {
    it('adds rel="noopener noreferrer" when there is no rel', () => {
      expect(sanitizeHtml('<a href="https://example.com" target="_blank">x</a>')).toBe(
        '<a href="https://example.com" target="_blank" rel="noopener noreferrer">x</a>'
      );
      expect(sanitizeHtml('<a target=_BLANK href=/x>x</a>')).toBe(
        '<a target="_BLANK" href="/x" rel="noopener noreferrer">x</a>'
      );
    });

    it('adds the missing tokens to an existing rel, in place', () => {
      expect(sanitizeHtml('<a rel="external" href="/x" target="_blank">x</a>')).toBe(
        '<a rel="external noopener noreferrer" href="/x" target="_blank">x</a>'
      );
      expect(sanitizeHtml('<a href="/x" target="_blank" rel="noreferrer">x</a>')).toBe(
        '<a href="/x" target="_blank" rel="noreferrer noopener">x</a>'
      );
    });

    it('does not duplicate tokens that differ only in case', () => {
      expect(
        sanitizeHtml(
          '<a href="/x" target="_blank" rel="NoOpener nofollow NOOPENER noReferrer">x</a>'
        )
      ).toBe('<a href="/x" target="_blank" rel="NoOpener nofollow noReferrer">x</a>');
    });

    it('drops an opener token, however it is written', () => {
      expect(sanitizeHtml('<a href="/x" target="_blank" rel="opener OPENER nofollow">x</a>')).toBe(
        '<a href="/x" target="_blank" rel="nofollow noopener noreferrer">x</a>'
      );
      expect(sanitizeHtml('<a href="/x" target="_blank" rel="&#111;pener">x</a>')).toBe(
        '<a href="/x" target="_blank" rel="noopener noreferrer">x</a>'
      );
    });

    it('fills an empty, whitespace-only or valueless rel', () => {
      const expected = '<a href="/x" target="_blank" rel="noopener noreferrer">x</a>';
      expect(sanitizeHtml('<a href="/x" target="_blank" rel="">x</a>')).toBe(expected);
      expect(sanitizeHtml('<a href="/x" target="_blank" rel=" \t\n ">x</a>')).toBe(expected);
      // The valueless rel wins over the later one, as in browsers.
      expect(sanitizeHtml('<a href="/x" target="_blank" rel rel="opener">x</a>')).toBe(expected);
    });

    it('gives the rendered link both tokens', () => {
      const anchor = render('<a href="/x" target="_blank" rel="opener">x</a>').querySelector('a');
      expect(anchor?.relList.contains('noopener')).toBe(true);
      expect(anchor?.relList.contains('noreferrer')).toBe(true);
      expect(anchor?.relList.contains('opener')).toBe(false);
    });

    it('leaves links without a kept target="_blank" as they were', () => {
      expect(sanitizeHtml('<a href="/x">x</a>')).toBe('<a href="/x">x</a>');
      expect(sanitizeHtml('<a href="/x" target="_self" rel="opener">x</a>')).toBe(
        '<a href="/x" target="_self" rel="opener">x</a>'
      );
      expect(sanitizeHtml('<a href="/x" rel="opener  nofollow">x</a>')).toBe(
        '<a href="/x" rel="opener  nofollow">x</a>'
      );
      // A dropped target opens nothing new, so rel stays as written.
      expect(sanitizeHtml('<a href="/x" target=" _blank" rel="opener">x</a>')).toBe(
        '<a href="/x" rel="opener">x</a>'
      );
      expect(sanitizeHtml('<a href="/x" target="_self" target="_blank">x</a>')).toBe(
        '<a href="/x" target="_self">x</a>'
      );
    });
  });

  // CodeQL js/polynomial-redos: these inputs took seconds with patterns that
  // rescan to the end of the input from every start position. At these sizes a
  // quadratic pattern runs past the test timeout; the linear ones take
  // milliseconds.
  describe('hostile input stays linear', () => {
    const n = 200_000;

    it('handles a long attribute name without "="', () => {
      expect(sanitizeHtml(`<a ${'!'.repeat(n)}>x</a>`)).toBe('<a>x</a>');
    });

    it('handles a long unquoted value full of "="', () => {
      expect(sanitizeHtml(`<a title=${'a='.repeat(n / 2)}>x</a>`)).toBe(
        `<a title="${'a='.repeat(n / 2)}">x</a>`
      );
    });

    it('handles many unclosed tags', () => {
      expect(sanitizeHtml('<a'.repeat(n / 2))).toBe('&lt;a'.repeat(n / 2));
    });

    it('handles many unterminated script end tags', () => {
      expect(sanitizeHtml(`keep<script>${'</script'.repeat(n / 2)}`)).toBe('keep');
    });
  });

  describe('disallowed elements', () => {
    it('drops other tags but keeps their text', () => {
      expect(sanitizeHtml('<div><span>hello</span></div>')).toBe('hello');
    });

    it.each([
      '<img src=x onerror="alert(1)">',
      '<svg onload="alert(1)"><circle/></svg>',
      '<iframe src="javascript:alert(1)"></iframe>',
      '<object data="javascript:alert(1)"></object>',
      '<math><mtext><table><mglyph><style><img src=x onerror=alert(1)>',
      '<a href="/x"><img src=x onerror=alert(1)></a>',
    ])('renders %j inert', (html) => {
      expectInert(html);
    });
  });

  // Tag and entity names are looked up in tables; names inherited from
  // Object.prototype must not match.
  describe('Object.prototype names', () => {
    const prototypeNames = [
      'constructor',
      'CONSTRUCTOR',
      'toString',
      'valueOf',
      'hasOwnProperty',
      'isPrototypeOf',
      'propertyIsEnumerable',
      'toLocaleString',
    ];

    it.each(prototypeNames)('drops a <%s> tag and keeps its text', (name) => {
      expect(sanitizeHtml(`<${name}>note</${name}>`)).toBe('note');
      expect(sanitizeHtml(`a</${name}>b`)).toBe('ab');
    });

    it('escapes a <__proto__> tag as text', () => {
      expect(sanitizeHtml('<__proto__>note</__proto__>')).toBe(
        '&lt;__proto__&gt;note&lt;/__proto__&gt;'
      );
    });

    it.each([...prototypeNames, '__proto__'])(
      'leaves an &%s; reference in attribute values as written',
      (name) => {
        expect(sanitizeHtml(`<a title="x&${name};y" href="/p?&${name};">x</a>`)).toBe(
          `<a title="x&amp;${name};y" href="/p?&amp;${name};">x</a>`
        );
      }
    );
  });
});
