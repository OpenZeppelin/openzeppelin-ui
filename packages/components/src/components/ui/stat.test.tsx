/**
 * @vitest-environment jsdom
 */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as React from 'react';

import { Stat } from './stat';

function slot(root: HTMLElement, name: string): HTMLElement | null {
  return root.querySelector(`[data-slot="${name}"]`);
}

describe('Stat', () => {
  it('shows the value with its label', () => {
    render(<Stat label="Total supply" value="1,250,000" />);
    const stat = screen.getByRole('group', { name: 'Total supply' });

    expect(stat.getAttribute('data-slot')).toBe('stat');
    expect(stat.getAttribute('data-state')).toBe('measured');
    expect(slot(stat, 'stat-label')?.textContent).toBe('Total supply');
    expect(slot(stat, 'stat-value')?.textContent).toBe('1,250,000');
    expect(slot(stat, 'stat-note')).toBeNull();
    expect(slot(stat, 'stat-unmeasured')).toBeNull();
    expect(stat.hasAttribute('aria-describedby')).toBe(false);
  });

  it('treats 0 as a measured value', () => {
    render(<Stat label="Failed requests" value={0} />);
    const stat = screen.getByRole('group', { name: 'Failed requests' });

    expect(stat.getAttribute('data-state')).toBe('measured');
    expect(slot(stat, 'stat-value')?.textContent).toBe('0');
    expect(stat.textContent).not.toContain('—');
  });

  it('puts the note on the value line when placed beside', () => {
    render(<Stat label="Holders" value="342" note="+12 this week" notePlacement="beside" />);
    const stat = screen.getByRole('group', { name: 'Holders' });
    const body = slot(stat, 'stat-body');
    const note = slot(stat, 'stat-note');

    expect(stat.getAttribute('data-note-placement')).toBe('beside');
    expect(note?.textContent).toBe('+12 this week');
    expect(note?.parentElement).toBe(body);
    expect(slot(stat, 'stat-value')?.nextElementSibling).toBe(note);
  });

  it('puts the note on its own line under the value by default', () => {
    render(<Stat label="Holders" value="342" note="+12 this week" />);
    const stat = screen.getByRole('group', { name: 'Holders' });
    const body = slot(stat, 'stat-body');
    const note = slot(stat, 'stat-note');

    expect(stat.getAttribute('data-note-placement')).toBe('under');
    expect(note?.textContent).toBe('+12 this week');
    expect(body?.contains(note)).toBe(false);
    expect(body?.nextElementSibling).toBe(note);
  });

  it('describes the group with the note', () => {
    render(<Stat label="Holders" value="342" note="+12 this week" />);
    const stat = screen.getByRole('group', { name: 'Holders' });
    const noteId = stat.getAttribute('aria-describedby');

    expect(noteId).toBeTruthy();
    expect(document.getElementById(noteId as string)?.textContent).toBe('+12 this week');
  });

  it('shows a dash and the reason, and no value, when unmeasured', () => {
    render(<Stat label="Redemptions" note="last 30 days" />);
    const stat = screen.getByRole('group', { name: 'Redemptions' });
    const dash = slot(stat, 'stat-unmeasured');

    expect(stat.getAttribute('data-state')).toBe('unmeasured');
    expect(slot(stat, 'stat-value')).toBeNull();
    expect(dash?.textContent).toBe('—');
    expect(dash?.getAttribute('aria-hidden')).toBe('true');
    expect(slot(stat, 'stat-note')?.textContent).toBe('Not measured yet');
    // The note describes a value, so it is not shown without one.
    expect(stat.textContent).not.toContain('last 30 days');
    expect(stat.textContent).toBe('Redemptions—Not measured yet');
  });

  it('uses a custom reason and reads it as the description', () => {
    render(
      <Stat label="Reserve ratio" value={null} unmeasuredReason="Waiting for the first audit" />
    );
    const stat = screen.getByRole('group', { name: 'Reserve ratio' });
    const noteId = stat.getAttribute('aria-describedby');

    expect(slot(stat, 'stat-value')).toBeNull();
    expect(document.getElementById(noteId as string)?.textContent).toBe(
      'Waiting for the first audit'
    );
  });

  it('treats an empty string value as unmeasured', () => {
    render(<Stat label="Redemptions" value="" />);
    const stat = screen.getByRole('group', { name: 'Redemptions' });

    expect(stat.getAttribute('data-state')).toBe('unmeasured');
    expect(slot(stat, 'stat-value')).toBeNull();
    expect(slot(stat, 'stat-unmeasured')?.textContent).toBe('—');
  });

  it('keeps the reason beside the dash when the note is placed beside', () => {
    render(<Stat label="Redemptions" notePlacement="beside" />);
    const stat = screen.getByRole('group', { name: 'Redemptions' });
    const reason = slot(stat, 'stat-note');

    expect(reason?.parentElement).toBe(slot(stat, 'stat-body'));
    expect(slot(stat, 'stat-unmeasured')?.nextElementSibling).toBe(reason);
  });

  it('passes className, extra attributes and the ref to the root', () => {
    const ref = React.createRef<HTMLDivElement>();
    render(
      <Stat ref={ref} label="Holders" value="342" className="col-span-2" data-testid="holders" />
    );
    const stat = screen.getByTestId('holders');

    expect(ref.current).toBe(stat);
    expect(stat.className).toContain('col-span-2');
    expect(stat.className).toContain('flex');
  });
});
