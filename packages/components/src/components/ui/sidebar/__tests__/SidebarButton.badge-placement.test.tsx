/**
 * `badgePlacement` (issue #282). `'inline'` is the default and renders exactly what the row
 * rendered before the prop existed; `'below'` moves the badge onto its own line under the label.
 * Real geometry (no truncation, badge under the label) is in
 * `SidebarButton.badge-placement.browser.test.tsx`.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import React from 'react';

import { SidebarButton, type SidebarButtonProps } from '../SidebarButton';

const LABEL = 'Open Accounts';
const BADGE = 'Coming Soon';
const icon = <svg data-testid="icon" />;
const dot = <span data-testid="dot" />;

type Variant = Omit<SidebarButtonProps, 'children' | 'badgePlacement'>;

const VARIANTS: Array<[string, Variant]> = [
  ['plain', {}],
  ['icon', { icon }],
  ['badge', { badge: BADGE }],
  ['icon + badge', { icon, badge: BADGE }],
  ['badge + trailing', { badge: BADGE, trailing: dot }],
  ['trailing only', { trailing: dot }],
  ['selected link', { href: '/accounts', isSelected: true, badge: BADGE }],
  ['disabled', { disabled: true, badge: BADGE, icon }],
  ['small', { size: 'small', badge: BADGE }],
];

function renderBelow(props: Variant = {}, label: React.ReactNode = LABEL) {
  return render(
    <SidebarButton badge={BADGE} badgePlacement="below" {...props}>
      {label}
    </SidebarButton>
  );
}

/** The element that holds the label and the badge in the `'below'` layout. */
function labelGrid(): HTMLElement {
  return screen.getByText(BADGE).parentElement as HTMLElement;
}

describe("SidebarButton badgePlacement 'inline' (default) is unchanged", () => {
  it.each(VARIANTS)('%s: explicit inline renders the same DOM as no prop', (_name, props) => {
    const { container, rerender } = render(<SidebarButton {...props}>{LABEL}</SidebarButton>);
    const baseline = container.innerHTML;
    rerender(
      <SidebarButton {...props} badgePlacement="inline">
        {LABEL}
      </SidebarButton>
    );
    expect(container.innerHTML).toBe(baseline);
  });
});

describe("SidebarButton badgePlacement 'below' without a badge", () => {
  it.each(VARIANTS.filter(([, props]) => !props.badge))(
    '%s: renders the same DOM as the default',
    (_name, props) => {
      const { container, rerender } = render(<SidebarButton {...props}>{LABEL}</SidebarButton>);
      const baseline = container.innerHTML;
      rerender(
        <SidebarButton {...props} badgePlacement="below">
          {LABEL}
        </SidebarButton>
      );
      expect(container.innerHTML).toBe(baseline);
    }
  );

  it('an empty badge string counts as no badge', () => {
    const { container, rerender } = render(<SidebarButton badge="">{LABEL}</SidebarButton>);
    const baseline = container.innerHTML;
    rerender(
      <SidebarButton badge="" badgePlacement="below">
        {LABEL}
      </SidebarButton>
    );
    expect(container.innerHTML).toBe(baseline);
  });
});

describe("SidebarButton badgePlacement 'below' structure", () => {
  it('puts the badge after the label in a two-column grid, under the label column', () => {
    renderBelow({ icon });
    const row = screen.getByRole('button');
    const grid = labelGrid();
    const label = screen.getByText(LABEL);
    const badge = screen.getByText(BADGE);

    expect(row.children).toHaveLength(1);
    expect(row.firstElementChild).toBe(grid);
    expect(grid.className).toContain('grid');
    expect(grid.className).toContain('grid-cols-[auto_minmax(0,1fr)]');
    expect(grid.className).toContain('flex-1');
    expect(grid.className).toContain('min-w-0');
    expect(grid.className).toContain('gap-y-0.5');
    // A <button> centres text by default; the label cell spans the column, so pin it left.
    expect(grid.className).toContain('text-left');
    expect(Array.from(grid.children)).toEqual([
      screen.getByTestId('icon').parentElement,
      label,
      badge,
    ]);
    expect(badge.className).toContain('col-start-2');
    expect(badge.className).toContain('justify-self-start');
  });

  it('keeps the label truncating and the badge on one line, with the same badge look', () => {
    renderBelow({ icon });
    const label = screen.getByText(LABEL);
    const badge = screen.getByText(BADGE);
    expect(label.tagName).toBe('SPAN');
    expect(label.className).toContain('truncate');
    for (const cls of ['shrink-0', 'whitespace-nowrap', 'rounded-full', 'bg-muted', 'text-xs']) {
      expect(badge.className).toContain(cls);
    }
  });

  it('without an icon uses one column and no column offset', () => {
    renderBelow();
    const grid = labelGrid();
    expect(grid.className).toContain('grid-cols-[minmax(0,1fr)]');
    expect(grid.className).not.toContain('grid-cols-[auto');
    expect(grid.children).toHaveLength(2);
    expect(screen.getByText(BADGE).className).not.toContain('col-start-2');
  });

  it('treats icon={false} as no icon', () => {
    renderBelow({ icon: false });
    expect(labelGrid().children).toHaveLength(2);
    expect(screen.getByText(BADGE).className).not.toContain('col-start-2');
  });

  it('wraps a fragment label in one cell so the badge stays in the label column', () => {
    renderBelow(
      { icon },
      <>
        <span>Open</span>
        <span>Accounts</span>
      </>
    );
    const grid = labelGrid();
    expect(grid.children).toHaveLength(3);
    const labelCell = grid.children[1] as HTMLElement;
    expect(labelCell.textContent).toBe('OpenAccounts');
    expect(labelCell.className).toContain('min-w-0');
  });

  it('keeps the trailing slot at the end of the row, outside the label grid', () => {
    renderBelow({ icon, trailing: dot });
    const row = screen.getByRole('button');
    const grid = labelGrid();
    const slot = screen.getByTestId('dot').parentElement as HTMLElement;

    expect(Array.from(row.children)).toEqual([grid, slot]);
    expect(slot.className).toContain('ml-auto');
    expect(slot.className).toContain('shrink-0');
    expect(grid.contains(slot)).toBe(false);
    expect(row.querySelectorAll('.ml-auto')).toHaveLength(1);
    expect(row.className).toContain('justify-between');
  });

  it('drops the trailing wrapper for null or false', () => {
    for (const empty of [null, false]) {
      const { unmount } = renderBelow({ trailing: empty });
      expect(screen.getByRole('button').children).toHaveLength(1);
      unmount();
    }
  });

  it('keeps the row classes of the default placement', () => {
    const { rerender } = render(
      <SidebarButton icon={icon} badge={BADGE} isSelected className="extra">
        {LABEL}
      </SidebarButton>
    );
    const inlineClass = screen.getByRole('button').className;
    rerender(
      <SidebarButton icon={icon} badge={BADGE} isSelected className="extra" badgePlacement="below">
        {LABEL}
      </SidebarButton>
    );
    expect(screen.getByRole('button').className).toBe(inlineClass);
  });
});

describe("SidebarButton badgePlacement 'below' accessibility and behaviour", () => {
  it('names the button with the label then the badge, as inline does', () => {
    renderBelow({ icon });
    expect(screen.getByRole('button', { name: `${LABEL} ${BADGE}` })).toBeTruthy();
  });

  it('names the link variant the same way and keeps aria-current on the selected row', () => {
    renderBelow({ href: '/accounts', isSelected: true, trailing: dot });
    const link = screen.getByRole('link', { name: `${LABEL} ${BADGE}` });
    expect(link.getAttribute('aria-current')).toBe('page');
    expect(link.getAttribute('href')).toBe('/accounts');
  });

  it('adds a labelled trailing element to the name after the badge', () => {
    renderBelow({ trailing: <span role="img" aria-label="unread" /> });
    expect(screen.getByRole('button', { name: `${LABEL} ${BADGE} unread` })).toBeTruthy();
  });

  it('sets aria-current only on the selected, enabled row', () => {
    const { rerender } = renderBelow({ isSelected: true });
    expect(screen.getByRole('button').getAttribute('aria-current')).toBe('page');
    rerender(
      <SidebarButton badge={BADGE} badgePlacement="below" isSelected disabled>
        {LABEL}
      </SidebarButton>
    );
    expect(screen.getByRole('button').hasAttribute('aria-current')).toBe(false);
    rerender(
      <SidebarButton badge={BADGE} badgePlacement="below">
        {LABEL}
      </SidebarButton>
    );
    expect(screen.getByRole('button').hasAttribute('aria-current')).toBe(false);
  });

  it('clicks through the label, the badge and the trailing slot; a disabled row does not', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = renderBelow({ onClick, trailing: dot });
    await user.click(screen.getByText(LABEL));
    await user.click(screen.getByText(BADGE));
    await user.click(screen.getByTestId('dot'));
    expect(onClick).toHaveBeenCalledTimes(3);

    onClick.mockClear();
    rerender(
      <SidebarButton badge={BADGE} badgePlacement="below" onClick={onClick} disabled>
        {LABEL}
      </SidebarButton>
    );
    await user.click(screen.getByText(BADGE));
    expect(onClick).not.toHaveBeenCalled();
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true);
  });
});
