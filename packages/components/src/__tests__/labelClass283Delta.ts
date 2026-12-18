const LABEL_CLASS_BEFORE = 'class="text-sm leading-none font-medium"';
const LABEL_CLASS_AFTER = 'class="text-sm/[var(--tw-leading,1)] font-medium"';

/**
 * #283 moved `Label`'s line height onto its font-size class, so tailwind-merge 3.7 cannot keep a
 * `leading-none` that a caller's `text-*` should replace. HTML baselines recorded before that hold
 * the old class string. This applies that one accepted change to a recorded baseline; nothing else
 * in it may differ.
 */
export function withLabelClass283Delta(html: string): string {
  return html.split(LABEL_CLASS_BEFORE).join(LABEL_CLASS_AFTER);
}
