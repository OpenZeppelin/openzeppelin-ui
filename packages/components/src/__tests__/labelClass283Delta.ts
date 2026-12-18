// Serialised HTML escapes the `&` in the class name.
const LABEL_DEFAULT = '[:where(&amp;)]:[--tw-leading:1]';
const LABEL_CLASS_DELTA: ReadonlyArray<[string, string]> = [
  // A Label with no className.
  [
    'data-slot="label" class="text-sm leading-none font-medium"',
    `data-slot="label" class="text-sm ${LABEL_DEFAULT} font-medium"`,
  ],
  // A Label with className="text-sm font-medium" (RadioField), recorded on tailwind-merge 3.6.
  [
    'data-slot="label" class="text-sm font-medium"',
    `data-slot="label" class="${LABEL_DEFAULT} text-sm font-medium"`,
  ],
];

/**
 * #283 replaced `Label`'s `leading-none` with a zero-specificity `--tw-leading` default, so the
 * line height no longer depends on what tailwind-merge does with a caller's `text-*`. HTML
 * baselines recorded before that hold the old class strings. This applies that one accepted change
 * to a recorded baseline; nothing else in it may differ.
 */
export function withLabelClass283Delta(html: string): string {
  return LABEL_CLASS_DELTA.reduce((acc, [from, to]) => acc.split(from).join(to), html);
}
