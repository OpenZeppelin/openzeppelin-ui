/**
 * @vitest-environment jsdom
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import * as React from 'react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs';

function RouteTabs({
  onValueChange,
  disabledSecond = false,
}: {
  onValueChange?: (value: string) => void;
  disabledSecond?: boolean;
}): React.ReactElement {
  const [value, setValue] = React.useState('tokens');
  return (
    <Tabs
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onValueChange?.(next);
      }}
    >
      <TabsList>
        <TabsTrigger value="tokens" href="/products/tokens">
          Tokens
        </TabsTrigger>
        <TabsTrigger value="requests" href="/products/requests" disabled={disabledSecond}>
          Requests
        </TabsTrigger>
      </TabsList>
      <TabsContent value="tokens">Token list</TabsContent>
      <TabsContent value="requests">Request list</TabsContent>
    </Tabs>
  );
}

describe('TabsTrigger with href', () => {
  it('renders a link that keeps the tab role and selected state', () => {
    render(<RouteTabs />);
    const tokens = screen.getByRole('tab', { name: 'Tokens' });
    expect(tokens.tagName).toBe('A');
    expect(tokens.getAttribute('href')).toBe('/products/tokens');
    expect(tokens.getAttribute('data-state')).toBe('active');
    expect(tokens.getAttribute('aria-selected')).toBe('true');
    expect(tokens.getAttribute('data-slot')).toBe('tabs-trigger');
    expect(screen.getByRole('tab', { name: 'Requests' }).getAttribute('data-state')).toBe(
      'inactive'
    );
  });

  it('selects the tab in place on a plain click, without following the link', () => {
    const onValueChange = vi.fn();
    render(<RouteTabs onValueChange={onValueChange} />);
    const requests = screen.getByRole('tab', { name: 'Requests' });

    fireEvent.mouseDown(requests, { button: 0 });
    const followed = fireEvent.click(requests, { button: 0 });

    expect(followed).toBe(false); // the click's default (navigation) was prevented
    expect(onValueChange).toHaveBeenCalledWith('requests');
    expect(requests.getAttribute('data-state')).toBe('active');
    expect(screen.getByText('Request list').hidden).toBe(false);
  });

  it.each([
    ['a ctrl click', { button: 0, ctrlKey: true }],
    ['a cmd click', { button: 0, metaKey: true }],
    ['a shift click', { button: 0, shiftKey: true }],
    ['a middle click', { button: 1 }],
  ])('leaves %s to the browser, so the link opens in a new window or tab', (_name, init) => {
    render(<RouteTabs />);
    const requests = screen.getByRole('tab', { name: 'Requests' });
    expect(fireEvent.click(requests, init)).toBe(true);
  });

  it('moves between link tabs with the arrow keys', async () => {
    render(<RouteTabs />);
    const tokens = screen.getByRole('tab', { name: 'Tokens' });
    tokens.focus();
    fireEvent.keyDown(tokens, { key: 'ArrowRight' });
    // Radix moves roving focus on the next tick.
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Requests' }))
    );
  });

  it('is not a link while disabled', () => {
    const onValueChange = vi.fn();
    render(<RouteTabs onValueChange={onValueChange} disabledSecond />);
    const requests = screen.getByRole('tab', { name: 'Requests' });
    expect(requests.hasAttribute('href')).toBe(false);
    expect(requests.getAttribute('aria-disabled')).toBe('true');
    fireEvent.mouseDown(requests, { button: 0 });
    expect(fireEvent.click(requests, { button: 0, ctrlKey: true })).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('runs its own onClick first and respects a prevented default', () => {
    const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a" href="/a" onClick={onClick}>
            A
          </TabsTrigger>
        </TabsList>
      </Tabs>
    );
    expect(
      fireEvent.click(screen.getByRole('tab', { name: 'A' }), { button: 0, ctrlKey: true })
    ).toBe(false);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe('TabsTrigger without href', () => {
  it('stays a button', () => {
    render(
      <Tabs defaultValue="a">
        <TabsList>
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
      </Tabs>
    );
    const tab = screen.getByRole('tab', { name: 'A' });
    expect(tab.tagName).toBe('BUTTON');
    expect(tab.hasAttribute('href')).toBe(false);
  });
});
