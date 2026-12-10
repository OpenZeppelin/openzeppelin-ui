/**
 * NetworkSelector popover width in a real layout (Chromium, the kit's real stylesheet), issue #291.
 *
 * Since 3.14.0 the popover was exactly the trigger's width, so in a narrow trigger a row with
 * two chips (network type + a disabled label such as "Self-host required") squeezed the
 * network name to one letter. The popover is now at least the trigger's width (and 240px)
 * but grows to fit its rows, up to the wider of the trigger and 28rem and never past the
 * viewport. Names show in full; a name gets an ellipsis only once the popover is at its cap.
 * Chips never shrink or wrap.
 */
import '../../__tests__/kit-styles.browser.css';

import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import * as React from 'react';

import { NetworkSelector } from './network-selector';

interface Net {
  readonly id: string;
  readonly name: string;
  readonly type: 'mainnet' | 'testnet';
  readonly off?: string;
}

const SELF_HOST = 'Self-host required';
const LONG_NAME = 'Ethereum Mainnet via a Very Long Self-Hosted Archive Node Endpoint Label';

/** Every row carries two chips: the network type and the disabled label. */
const TWO_CHIP_NETS: Net[] = [
  { id: 'eth', name: 'Ethereum', type: 'mainnet', off: SELF_HOST },
  { id: 'arb', name: 'Arbitrum One', type: 'mainnet', off: SELF_HOST },
  { id: 'sep', name: 'Ethereum Sepolia', type: 'testnet', off: SELF_HOST },
  { id: 'base', name: 'Base', type: 'mainnet' },
];

function Selector({
  networks,
  width,
  multiple = false,
}: {
  networks: Net[];
  width: number;
  multiple?: boolean;
}): React.ReactElement {
  const common = {
    networks,
    getNetworkLabel: (n: Net) => n.name,
    getNetworkId: (n: Net) => n.id,
    getNetworkType: (n: Net) => n.type,
    getNetworkIcon: (n: Net) => (
      <svg aria-hidden="true" data-net-icon={n.id} width="16" height="16" />
    ),
    isNetworkDisabled: (n: Net) => n.off !== undefined,
    getNetworkDisabledLabel: (n: Net) => n.off,
  };
  return (
    <div className="bg-background p-4" style={{ width }}>
      {multiple ? (
        <NetworkSelector<Net>
          {...common}
          multiple
          selectedNetworkIds={[]}
          onSelectionChange={() => undefined}
        />
      ) : (
        <NetworkSelector<Net>
          {...common}
          selectedNetwork={null}
          onSelectNetwork={() => undefined}
        />
      )}
    </div>
  );
}

const trigger = (): HTMLButtonElement =>
  document.querySelector('[data-slot="network-selector-trigger"]') as HTMLButtonElement;
const content = (): HTMLElement =>
  document.querySelector('[data-slot="network-selector-content"]') as HTMLElement;
const optionFor = (name: string): HTMLElement => {
  const option = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
    (o) => o.querySelector('span.truncate')?.textContent === name
  );
  if (!option) throw new Error(`No option named "${name}"`);
  return option;
};
const nameSpan = (option: HTMLElement): HTMLElement =>
  option.querySelector('span.truncate') as HTMLElement;
/** The type chip and the disabled pill, in that order. */
const chipsOf = (option: HTMLElement): HTMLElement[] =>
  Array.from(option.querySelectorAll<HTMLElement>('span.truncate ~ span'));

/**
 * Opens the popover and waits until it is measurable: Radix has placed it below the trigger
 * (until then it parks it off-screen) and the zoom-in animation, which scales it, is over.
 */
async function open(): Promise<void> {
  await userEvent.click(trigger());
  await expect
    .poll(() => {
      const popover = content();
      return (
        popover !== null &&
        popover.getBoundingClientRect().top >= trigger().getBoundingClientRect().bottom
      );
    })
    .toBe(true);
  await Promise.all(
    content()
      .getAnimations()
      .map((animation) => animation.finished)
  );
}

/** Text fits its box: not cut, not ellipsised. */
function expectNotClipped(el: HTMLElement): void {
  expect(el.scrollWidth, `"${el.textContent}" is clipped`).toBeLessThanOrEqual(el.clientWidth);
}

/** A chip keeps its full text on one line. */
function expectChipIntact(chip: HTMLElement): void {
  expectNotClipped(chip);
  const lineHeight = parseFloat(getComputedStyle(chip).lineHeight);
  const { paddingTop, paddingBottom } = getComputedStyle(chip);
  const textHeight = chip.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom);
  expect(textHeight, `"${chip.textContent}" wraps`).toBeLessThan(lineHeight * 1.5);
}

beforeEach(async () => {
  await page.viewport(1000, 700);
});

afterEach(() => {
  cleanup();
});

describe('NetworkSelector popover width (#291)', () => {
  it.each([
    ['single', false],
    ['multi', true],
  ] as const)(
    '%s mode, narrow trigger: two-chip rows show the full network name',
    async (_mode, multiple) => {
      render(<Selector networks={TWO_CHIP_NETS} width={220} multiple={multiple} />);
      await open();

      const triggerWidth = trigger().getBoundingClientRect().width;
      const popoverWidth = content().getBoundingClientRect().width;
      expect(popoverWidth).toBeGreaterThan(triggerWidth);

      for (const net of TWO_CHIP_NETS) {
        const option = optionFor(net.name);
        expectNotClipped(nameSpan(option));
        const chips = chipsOf(option);
        expect(chips.map((c) => c.textContent)).toEqual(net.off ? [net.type, net.off] : [net.type]);
        chips.forEach(expectChipIntact);
        // The row's content stays inside the popover.
        expect(option.scrollWidth).toBeLessThanOrEqual(option.clientWidth);
      }
    }
  );

  it('a list long enough to scroll still shows the full names', async () => {
    const nets: Net[] = Array.from({ length: 20 }, (_, i) => ({
      id: `net-${i}`,
      name: `Ethereum Rollup ${i}`,
      type: 'mainnet',
      off: SELF_HOST,
    }));
    render(<Selector networks={nets} width={220} />);
    await open();

    const listbox = content().querySelector<HTMLElement>('[role="listbox"]') as HTMLElement;
    expect(listbox.scrollHeight).toBeGreaterThan(listbox.clientHeight);
    for (const net of nets) {
      const option = optionFor(net.name);
      expectNotClipped(nameSpan(option));
      chipsOf(option).forEach(expectChipIntact);
    }
  });

  it('wide trigger: the popover keeps the trigger width when the rows fit', async () => {
    render(<Selector networks={TWO_CHIP_NETS} width={600} />);
    await open();

    const triggerWidth = trigger().getBoundingClientRect().width;
    expect(content().getBoundingClientRect().width).toBeCloseTo(triggerWidth, 0);
    TWO_CHIP_NETS.forEach((net) => expectNotClipped(nameSpan(optionFor(net.name))));
  });

  it('wide trigger: a long name that fits shows in full', async () => {
    const name = 'Polygon zkEVM Cardona Testnet Archive Node';
    const nets: Net[] = [...TWO_CHIP_NETS, { id: 'zk', name, type: 'testnet', off: SELF_HOST }];
    render(<Selector networks={nets} width={700} />);
    await open();

    const triggerWidth = trigger().getBoundingClientRect().width;
    expect(content().getBoundingClientRect().width).toBeCloseTo(triggerWidth, 0);
    const longName = nameSpan(optionFor(name));
    expectNotClipped(longName);
    expect(longName.getBoundingClientRect().width).toBeGreaterThan(256);
    chipsOf(optionFor(name)).forEach(expectChipIntact);
  });

  it('tiny trigger: the popover is still at least 240px wide', async () => {
    render(<Selector networks={[{ id: 'base', name: 'Base', type: 'mainnet' }]} width={120} />);
    await open();

    expect(content().getBoundingClientRect().width).toBeGreaterThanOrEqual(240);
  });

  it('a really long name gets an ellipsis; short names and chips stay whole', async () => {
    const nets: Net[] = [
      ...TWO_CHIP_NETS,
      { id: 'long', name: LONG_NAME, type: 'mainnet', off: SELF_HOST },
    ];
    render(<Selector networks={nets} width={220} />);
    await open();

    const longName = nameSpan(optionFor(LONG_NAME));
    expect(longName.scrollWidth).toBeGreaterThan(longName.clientWidth);
    expect(getComputedStyle(longName).textOverflow).toBe('ellipsis');
    chipsOf(optionFor(LONG_NAME)).forEach(expectChipIntact);
    TWO_CHIP_NETS.forEach((net) => expectNotClipped(nameSpan(optionFor(net.name))));
    expect(content().getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth);
  });

  it('narrow viewport: the popover stays inside the viewport and chips stay whole', async () => {
    await page.viewport(320, 640);
    const nets: Net[] = [
      ...TWO_CHIP_NETS,
      { id: 'long', name: LONG_NAME, type: 'mainnet', off: SELF_HOST },
    ];
    render(<Selector networks={nets} width={200} />);
    await open();

    const rect = content().getBoundingClientRect();
    expect(rect.left).toBeGreaterThanOrEqual(0);
    expect(rect.right).toBeLessThanOrEqual(window.innerWidth);
    for (const net of nets) {
      const option = optionFor(net.name);
      chipsOf(option).forEach(expectChipIntact);
      expect(option.scrollWidth).toBeLessThanOrEqual(option.clientWidth);
    }
  });
});
