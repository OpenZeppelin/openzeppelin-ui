/**
 * SidebarGroup `collapseIndicator="icon-swap"` as the user sees it (Chromium, the kit's real
 * stylesheet), issue #274. At rest the row shows only the group icon; while the trigger is
 * hovered or keyboard-focused the chevron shows in the same slot, rotated when open. Under
 * `prefers-reduced-motion: reduce` the swap happens with no transition.
 */
import '../../../../__tests__/kit-styles.browser.css';

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import * as React from 'react';

import { SidebarGroup, type SidebarGroupCollapseIndicator } from '../SidebarGroup';

declare module 'vitest/browser' {
  interface BrowserCommands {
    emulateReducedMotion: (reduce: boolean) => Promise<void>;
  }
}

const Icon = (): React.ReactElement => (
  <svg data-testid="group-icon" aria-hidden="true" width="16" height="16" />
);

function Sidebar({
  collapseIndicator,
  defaultOpen = false,
}: {
  collapseIndicator?: SidebarGroupCollapseIndicator;
  defaultOpen?: boolean;
}): React.ReactElement {
  return (
    <div style={{ width: 289, padding: 16 }}>
      {/* Something focusable before the trigger, so Tab lands on it from the keyboard. */}
      <a href="#before">Before</a>
      <SidebarGroup
        title="Controls"
        icon={<Icon />}
        defaultOpen={defaultOpen}
        collapseIndicator={collapseIndicator}
      >
        <a href="#child">Child</a>
      </SidebarGroup>
    </div>
  );
}

function parts(container: HTMLElement) {
  const trigger = container.querySelector<HTMLButtonElement>('button[aria-expanded]');
  const icon = container.querySelector<HTMLElement>('[data-slot="sidebar-group-icon"]');
  const chevron = container.querySelector<SVGElement>('[data-slot="sidebar-group-chevron"]');
  if (!trigger || !icon || !chevron) throw new Error('icon-swap parts not rendered');
  return { trigger, icon, chevron };
}

const opacity = (el: Element) => getComputedStyle(el).opacity;
const rotation = (el: Element) => getComputedStyle(el).rotate;
const box = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.x), y: Math.round(r.y) };
};

afterEach(async () => {
  cleanup();
  await commands.emulateReducedMotion(false);
});

describe('SidebarGroup collapseIndicator="icon-swap" in Chromium', () => {
  it('shows only the icon at rest, closed and open', () => {
    for (const defaultOpen of [false, true]) {
      const { container, unmount } = render(
        <Sidebar collapseIndicator="icon-swap" defaultOpen={defaultOpen} />
      );
      const { icon, chevron } = parts(container);
      expect(opacity(icon)).toBe('1');
      expect(opacity(chevron)).toBe('0');
      unmount();
    }
  });

  it('swaps to the chevron in the same slot on hover, and back on leave', async () => {
    const { container } = render(<Sidebar collapseIndicator="icon-swap" />);
    const { trigger, icon, chevron } = parts(container);

    await userEvent.hover(trigger);
    await expect.poll(() => opacity(chevron)).toBe('1');
    await expect.poll(() => opacity(icon)).toBe('0');
    // Same slot: the chevron is centred where the icon sits, so the title does not move.
    const iconCenter = icon.getBoundingClientRect();
    const chevronCenter = chevron.getBoundingClientRect();
    expect(Math.round(chevronCenter.x + chevronCenter.width / 2)).toBe(
      Math.round(iconCenter.x + iconCenter.width / 2)
    );
    expect(rotation(chevron)).toBe('none');

    await userEvent.unhover(trigger);
    await expect.poll(() => opacity(icon)).toBe('1');
    await expect.poll(() => opacity(chevron)).toBe('0');
  });

  it('shows the chevron rotated on hover when open', async () => {
    const { container } = render(<Sidebar collapseIndicator="icon-swap" defaultOpen />);
    const { trigger, chevron } = parts(container);

    await userEvent.hover(trigger);
    await expect.poll(() => opacity(chevron)).toBe('1');
    await expect.poll(() => rotation(chevron)).toBe('90deg');
  });

  it('swaps to the chevron on keyboard focus (focus-visible)', async () => {
    const { container, getByText } = render(<Sidebar collapseIndicator="icon-swap" />);
    const { trigger, icon, chevron } = parts(container);
    // The pointer stays where an earlier test left it, often over the trigger. Park it on
    // another element so only keyboard focus can drive the swap.
    await userEvent.hover(getByText('Before'));
    expect(trigger.matches(':hover')).toBe(false);

    await userEvent.tab();
    await userEvent.tab();
    expect(document.activeElement).toBe(trigger);
    expect(trigger.matches(':focus-visible')).toBe(true);
    await expect.poll(() => opacity(chevron)).toBe('1');
    await expect.poll(() => opacity(icon)).toBe('0');
  });

  it('toggles aria-expanded from the keyboard and keeps the chevron rotation in step', async () => {
    const { container } = render(<Sidebar collapseIndicator="icon-swap" />);
    const { trigger, chevron } = parts(container);

    await userEvent.tab();
    await userEvent.tab();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await userEvent.keyboard('{Enter}');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    await expect.poll(() => rotation(chevron)).toBe('90deg');
    await userEvent.keyboard('{Enter}');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await expect.poll(() => rotation(chevron)).toBe('none');
  });

  it('animates the swap by default and not under prefers-reduced-motion: reduce', async () => {
    const first = render(<Sidebar collapseIndicator="icon-swap" />);
    const animated = parts(first.container);
    for (const el of [animated.icon, animated.chevron]) {
      expect(getComputedStyle(el).transitionDuration).toBe('0.2s');
    }
    first.unmount();

    await commands.emulateReducedMotion(true);
    expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    const { container } = render(<Sidebar collapseIndicator="icon-swap" defaultOpen />);
    const { trigger, icon, chevron } = parts(container);
    for (const el of [icon, chevron]) {
      expect(getComputedStyle(el).transitionProperty).toBe('none');
    }

    // With no transition the swap and rotation are already final on the first read after hover.
    await userEvent.hover(trigger);
    expect(opacity(chevron)).toBe('1');
    expect(opacity(icon)).toBe('0');
    expect(rotation(chevron)).toBe('90deg');
  });

  it('keeps the default chevron and icon side by side', () => {
    const { container } = render(<Sidebar />);
    const trigger = container.querySelector('button[aria-expanded]') as HTMLElement;
    const chevron = trigger.querySelector('svg.lucide-chevron-right') as SVGElement;
    const icon = container.querySelector('[data-testid="group-icon"]') as SVGElement;

    expect(container.querySelector('[data-slot="sidebar-group-indicator"]')).toBeNull();
    expect(opacity(chevron)).toBe('1');
    expect(box(icon).x).toBeGreaterThan(box(chevron).x);
  });
});
