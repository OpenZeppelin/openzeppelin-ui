/**
 * SidebarButton `badgePlacement` in a real layout (Chromium, the kit's real stylesheet), issue #282.
 *
 * Since 3.10 a badge sits inline at the right of the row, so in the default 289px SidebarLayout a
 * label such as "Open Accounts" next to a "Coming Soon" badge truncates. With
 * `badgePlacement="below"` the badge moves under the label, the label gets the full row width and
 * shows on one line in full, and the badge lines up with the label text.
 */
import '../../../../__tests__/kit-styles.browser.css';

import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import * as React from 'react';

import { SidebarButton, type SidebarBadgePlacement } from '../SidebarButton';
import { SidebarLayout } from '../SidebarLayout';
import { SidebarSection } from '../SidebarSection';

const BADGE = 'Coming Soon';
const LABELS = ['Create EVM RWA', 'Open Accounts'] as const;

const Icon = (): React.ReactElement => <svg aria-hidden="true" width="16" height="16" />;

function Sidebar({
  placement,
  mobile = false,
}: {
  placement?: SidebarBadgePlacement;
  mobile?: boolean;
}): React.ReactElement {
  const buttons = (
    <SidebarSection title="Tools">
      <nav className="flex flex-col gap-1">
        {LABELS.map((label) => (
          <SidebarButton key={label} icon={<Icon />} badge={BADGE} badgePlacement={placement}>
            {label}
          </SidebarButton>
        ))}
        <SidebarButton
          icon={<Icon />}
          badge={BADGE}
          badgePlacement={placement}
          trailing={<span data-testid="dot" style={{ width: 8, height: 8, display: 'block' }} />}
        >
          Reports
        </SidebarButton>
      </nav>
    </SidebarSection>
  );
  // No width prop: SidebarLayout's default (289px) is what the issue is about.
  return mobile ? (
    <SidebarLayout mobileOpen onMobileOpenChange={() => undefined}>
      {buttons}
    </SidebarLayout>
  ) : (
    <SidebarLayout>{buttons}</SidebarLayout>
  );
}

/** The visible row for a label: the desktop sidebar, or the drawer when `within` is given. */
function rowFor(label: string, within: ParentNode = document): HTMLElement {
  const row = Array.from(within.querySelectorAll<HTMLElement>('button')).find(
    (b) => b.offsetParent !== null && b.textContent?.startsWith(label)
  );
  if (!row) throw new Error(`No visible row for "${label}"`);
  return row;
}

function partsOf(row: HTMLElement, label: string): { label: HTMLElement; badge: HTMLElement } {
  const spans = Array.from(row.querySelectorAll<HTMLElement>('span'));
  const find = (text: string): HTMLElement => {
    const span = spans.find((s) => s.textContent === text);
    if (!span) throw new Error(`No span "${text}" in row`);
    return span;
  };
  return { label: find(label), badge: find(BADGE) };
}

/** Where the text itself is drawn, which can differ from its box (e.g. centred text). */
function textBox(el: HTMLElement): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect();
}

function isClipped(el: HTMLElement): boolean {
  return el.scrollWidth > el.clientWidth;
}

/** Number of text lines in an element without vertical padding. */
function lineCount(el: HTMLElement): number {
  const style = getComputedStyle(el);
  const content =
    el.getBoundingClientRect().height -
    parseFloat(style.paddingTop) -
    parseFloat(style.paddingBottom);
  return Math.round(content / parseFloat(style.lineHeight));
}

function expectBadgeBelow(row: HTMLElement, label: string): void {
  const parts = partsOf(row, label);
  expect(isClipped(parts.label), `"${label}" is truncated`).toBe(false);
  expect(lineCount(parts.label), `"${label}" wraps`).toBe(1);
  expect(isClipped(parts.badge), 'badge is clipped').toBe(false);
  expect(lineCount(parts.badge), 'badge wraps').toBe(1);

  const labelText = textBox(parts.label);
  const badgeBox = parts.badge.getBoundingClientRect();
  expect(badgeBox.top, 'badge is not below the label').toBeGreaterThanOrEqual(labelText.bottom);
  expect(badgeBox.left, 'badge is not aligned with the label text').toBeCloseTo(labelText.left, 0);
  // The label text starts right after the icon, as in the default placement.
  const icon = row.querySelector('svg') as SVGElement;
  const gap = labelText.left - icon.getBoundingClientRect().right;
  expect(gap, 'label text is not next to the icon').toBeCloseTo(8, 0);
  // Both stay inside the row.
  const rowBox = row.getBoundingClientRect();
  expect(badgeBox.bottom).toBeLessThanOrEqual(rowBox.bottom);
  expect(badgeBox.right).toBeLessThanOrEqual(rowBox.right);
}

beforeEach(async () => {
  await page.viewport(1440, 900);
});

afterEach(() => {
  cleanup();
});

describe('SidebarButton badgePlacement in a 289px SidebarLayout (#282)', () => {
  it('the sidebar is the default 289px wide', () => {
    render(<Sidebar placement="below" />);
    const sidebar = rowFor(LABELS[0]).closest('.fixed') as HTMLElement;
    expect(sidebar.getBoundingClientRect().width).toBe(289);
  });

  it.each(LABELS)('below: "%s" shows on one line, untruncated, badge under it', (label) => {
    render(<Sidebar placement="below" />);
    expectBadgeBelow(rowFor(label), label);
  });

  it('below: the label is as wide as the row content allows, not squeezed by the badge', () => {
    render(<Sidebar placement="below" />);
    const row = rowFor('Open Accounts');
    const { label, badge } = partsOf(row, 'Open Accounts');
    const style = getComputedStyle(row);
    const contentRight = row.getBoundingClientRect().right - parseFloat(style.paddingRight);
    // The label column reaches the row's content edge; the badge does not share its line.
    const labelColumn = label.parentElement?.getBoundingClientRect();
    expect(labelColumn?.right).toBeCloseTo(contentRight, 0);
    expect(badge.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      label.getBoundingClientRect().bottom
    );
  });

  it('below with trailing: the slot stays at the right edge of the row', () => {
    render(<Sidebar placement="below" />);
    const row = rowFor('Reports');
    expectBadgeBelow(row, 'Reports');
    const dot = row.querySelector<HTMLElement>('[data-testid="dot"]') as HTMLElement;
    const style = getComputedStyle(row);
    const contentRight = row.getBoundingClientRect().right - parseFloat(style.paddingRight);
    expect(dot.getBoundingClientRect().right).toBeCloseTo(contentRight, 0);
  });

  it('inline (default) is unchanged: the badge shares the label line and the label truncates', () => {
    render(<Sidebar />);
    const row = rowFor('Open Accounts');
    const { label, badge } = partsOf(row, 'Open Accounts');
    const labelBox = label.getBoundingClientRect();
    const badgeBox = badge.getBoundingClientRect();
    expect(badgeBox.left).toBeGreaterThan(labelBox.right);
    expect(badgeBox.top).toBeLessThan(labelBox.bottom);
    expect(isClipped(label)).toBe(true);
    expect(getComputedStyle(label).textOverflow).toBe('ellipsis');
  });

  it('below in the mobile drawer (390px): labels stay whole and the badge sits under them', async () => {
    await page.viewport(390, 844);
    render(<Sidebar placement="below" mobile />);
    const drawer = document.querySelector<HTMLElement>('[role="dialog"]') as HTMLElement;
    for (const label of LABELS) expectBadgeBelow(rowFor(label, drawer), label);
  });
});
