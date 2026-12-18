/**
 * SidebarGroup `collapseIndicator` (issue #274), structure and state in jsdom. What the user
 * sees on hover, keyboard focus and under reduced motion is CSS, so it is checked in Chromium in
 * `SidebarGroup.icon-swap.browser.test.tsx`.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { SidebarGroup, type SidebarGroupCollapseIndicator } from '../SidebarGroup';
// Markup rendered by SidebarGroup on main at 0a5bfc3d3, before the prop existed.
import baseline from './SidebarGroup.default-markup.baseline.0a5bfc3d3.json';

const Icon = (): React.ReactElement => <svg data-testid="group-icon" width="16" height="16" />;

function markup(
  { withIcon, open }: { withIcon: boolean; open: boolean },
  collapseIndicator?: SidebarGroupCollapseIndicator
): string {
  return renderToStaticMarkup(
    <SidebarGroup
      title="Controls"
      icon={withIcon ? <Icon /> : undefined}
      defaultOpen={open}
      collapseIndicator={collapseIndicator}
    >
      <a href="#a">A</a>
    </SidebarGroup>
  );
}

const CASES = [
  { key: 'closedIcon', withIcon: true, open: false },
  { key: 'openIcon', withIcon: true, open: true },
  { key: 'closedNoIcon', withIcon: false, open: false },
  { key: 'openNoIcon', withIcon: false, open: true },
] as const;

describe('SidebarGroup collapseIndicator: default unchanged', () => {
  it.each(CASES)('$key: default and "chevron" render the markup of main', (c) => {
    expect(markup(c)).toBe(baseline[c.key]);
    expect(markup(c, 'chevron')).toBe(baseline[c.key]);
  });

  it.each(CASES.filter((c) => !c.withIcon))(
    '$key: "icon-swap" without an icon falls back to the chevron markup',
    (c) => {
      expect(markup(c, 'icon-swap')).toBe(baseline[c.key]);
    }
  );
});

describe('SidebarGroup collapseIndicator="icon-swap" with an icon', () => {
  function renderSwap(open = false) {
    return render(
      <SidebarGroup
        title="Controls"
        icon={<Icon />}
        defaultOpen={open}
        collapseIndicator="icon-swap"
      >
        <a href="#a">A</a>
      </SidebarGroup>
    );
  }

  it('stacks icon and chevron in one decorative slot before the title', () => {
    renderSwap();
    const trigger = screen.getByRole('button', { name: 'Controls' });
    const slot = trigger.firstElementChild as HTMLElement;

    expect(slot.getAttribute('data-slot')).toBe('sidebar-group-indicator');
    expect(slot.getAttribute('aria-hidden')).toBe('true');
    expect(slot.contains(screen.getByTestId('group-icon'))).toBe(true);
    expect(slot.querySelector('[data-slot="sidebar-group-chevron"]')).not.toBeNull();
    // One slot, one chevron: nothing else is drawn next to the icon.
    expect(trigger.querySelectorAll('svg.lucide-chevron-right')).toHaveLength(1);
    expect(trigger.children).toHaveLength(2);
    expect(trigger.lastElementChild?.textContent).toBe('Controls');
  });

  it('keeps aria-expanded on the trigger in step with the open state', async () => {
    const user = userEvent.setup();
    renderSwap();
    const trigger = screen.getByRole('button', { name: 'Controls' });

    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await user.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('link', { name: 'A' })).toBeTruthy();
    await user.keyboard('{Enter}');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });
});
