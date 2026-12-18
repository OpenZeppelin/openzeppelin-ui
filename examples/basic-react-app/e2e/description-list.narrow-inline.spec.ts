import { expect, test, type Locator, type Page } from 'playwright/test';

/**
 * DescriptionList inline pairs in narrow cards (#273): a value that is wider than the room
 * left by its label must not paint over the label. Measured in Chromium against the real kit
 * CSS, with `valueAlign="end"`, plain-word values and `Badge` values.
 */

async function clickVisibleText(page: Page, text: string): Promise<void> {
  const matches = await page.getByText(text, { exact: true }).all();
  for (const match of matches) {
    if (await match.isVisible()) {
      await match.click();
      return;
    }
  }
  throw new Error(`No visible "${text}" navigation item`);
}

async function openDemo(page: Page, width: number): Promise<Locator> {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.getByText('Data Display', { exact: true }).first().waitFor({ state: 'attached' });
  await clickVisibleText(page, 'Data Display');
  await clickVisibleText(page, 'DescriptionList');
  const section = page.getByTestId('description-list-narrow-inline');
  await expect(section).toBeVisible();
  await page.setViewportSize({ width, height: 900 });
  return section;
}

interface PairGeometry {
  label: string;
  dtRight: number;
  dtBottom: number;
  dtWidth: number;
  /** The painted extent of the value's content, which can overflow the `dd` box. */
  valueLeft: number;
  valueTop: number;
  valueRight: number;
  pairRight: number;
}

async function pairGeometry(section: Locator): Promise<PairGeometry[]> {
  return section.locator('dl > div').evaluateAll((pairs) =>
    pairs.map((pair) => {
      const dt = pair.querySelector('dt');
      const dd = pair.querySelector('dd');
      if (!dt || !dd) throw new Error('pair missing dt/dd');
      const range = document.createRange();
      range.selectNodeContents(dd);
      const value = range.getBoundingClientRect();
      const dtBox = dt.getBoundingClientRect();
      return {
        label: dt.textContent ?? '',
        dtRight: dtBox.right,
        dtBottom: dtBox.bottom,
        dtWidth: dtBox.width,
        valueLeft: value.left,
        valueTop: value.top,
        valueRight: value.right,
        pairRight: pair.getBoundingClientRect().right,
      };
    })
  );
}

// Below `sm` (640px) every pair is stacked, so the inline layout starts there.
for (const width of [640, 768, 1024, 1280, 1440]) {
  test(`a value never paints over its label at ${width}px`, async ({ page }) => {
    const section = await openDemo(page, width);
    for (const pair of await pairGeometry(section)) {
      const beside = pair.valueTop < pair.dtBottom - 1;
      if (beside) {
        // On the label's line, the value starts after the label ends.
        expect(
          pair.valueLeft,
          `${pair.label} value starts inside its label`
        ).toBeGreaterThanOrEqual(pair.dtRight - 0.5);
      }
      // Beside or under the label, the value stays inside its pair.
      expect(pair.valueRight, `${pair.label} value overflows its pair`).toBeLessThanOrEqual(
        pair.pairRight + 0.5
      );
    }
  });
}

test('the label wraps before a narrow value moves under it', async ({ page }) => {
  const section = await openDemo(page, 1280);
  const pairs = await pairGeometry(section);
  const identity = pairs.find((p) => p.label === 'Identity standard');
  if (!identity) throw new Error('no Identity standard pair');
  // "ONCHAINID" stays on the label's line, and the label takes the room that is left.
  expect(identity.valueTop).toBeLessThan(identity.dtBottom - 1);
  expect(identity.valueLeft).toBeGreaterThanOrEqual(identity.dtRight - 0.5);
});

test('a badge with no room beside its label moves under it', async ({ page }) => {
  const section = await openDemo(page, 1280);
  const pairs = await pairGeometry(section);
  const status = pairs.find((p) => p.label === 'Status');
  if (!status) throw new Error('no Status pair');
  expect(status.valueTop).toBeGreaterThanOrEqual(status.dtBottom - 0.5);
  expect(status.valueRight).toBeLessThanOrEqual(status.pairRight + 0.5);
});

test('a value wider than the pair wraps under its label', async ({ page }) => {
  const section = await openDemo(page, 1280);
  const pairs = await pairGeometry(section);
  const hash = pairs.find((p) => p.label === 'Transaction');
  if (!hash) throw new Error('no Transaction pair');
  expect(hash.valueTop).toBeGreaterThanOrEqual(hash.dtBottom - 0.5);
  expect(hash.valueRight).toBeLessThanOrEqual(hash.pairRight + 0.5);
});
