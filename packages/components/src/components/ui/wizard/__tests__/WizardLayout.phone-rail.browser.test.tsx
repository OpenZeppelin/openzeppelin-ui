/**
 * WizardLayout step rail on phones (Chromium, the kit's real stylesheet), issue #286.
 *
 * The `vertical` and `scrollable` variants gave the step rail a fixed 220px at every width, so
 * at 390px the step body was left with a few dozen pixels. Below 768px they now show the
 * horizontal stepper above the body, which gets the full width; from 768px up the side rail
 * is unchanged. The stepper keeps its buttons, names, `aria-current` and Tab order.
 */
import '../../../../__tests__/kit-styles.browser.css';

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import React, { useState } from 'react';

import { WizardLayout, type WizardStepConfig } from '../WizardLayout';

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 800 };

function stepBody(title: string) {
  return (
    <div data-testid={`body-${title}`}>
      <h2>{title} heading</h2>
      <label>
        {title} field
        <input />
      </label>
    </div>
  );
}

const STEPS: WizardStepConfig[] = ['Basics', 'Configuration', 'Permissions', 'Review'].map(
  (title) => ({ id: title.toLowerCase(), title, component: stepBody(title) })
);

function Wizard({
  variant,
  initialStep = 0,
}: {
  variant: 'vertical' | 'scrollable';
  initialStep?: number;
}): React.ReactElement {
  const [step, setStep] = useState(initialStep);
  return (
    <div style={{ height: 600, width: '100%' }}>
      <WizardLayout
        variant={variant}
        steps={STEPS}
        currentStepIndex={step}
        onStepChange={setStep}
        onComplete={() => undefined}
      />
    </div>
  );
}

function rect(el: Element): DOMRect {
  return el.getBoundingClientRect();
}

function stepNav(): HTMLElement {
  return screen.getByRole('navigation', { name: 'Wizard steps' });
}

afterEach(async () => {
  cleanup();
  await page.viewport(DESKTOP.width, DESKTOP.height);
});

describe.each(['vertical', 'scrollable'] as const)('WizardLayout %s at 390px', (variant) => {
  it('gives the step body the full width, with the stepper above it', async () => {
    await page.viewport(PHONE.width, PHONE.height);
    render(<Wizard variant={variant} />);

    const body = screen.getByTestId('body-Basics');
    // 390px minus the body's 32px padding on each side; the side rail used to leave ~80px.
    expect(rect(body).width).toBeGreaterThanOrEqual(PHONE.width - 64);
    expect(rect(stepNav()).bottom).toBeLessThanOrEqual(rect(body).top);
    expect(rect(stepNav()).right).toBeLessThanOrEqual(PHONE.width);
  });

  it('keeps one stepper with the same step names and current step', async () => {
    await page.viewport(PHONE.width, PHONE.height);
    render(<Wizard variant={variant} initialStep={variant === 'vertical' ? 1 : 0} />);

    expect(screen.getAllByRole('navigation', { name: 'Wizard steps' })).toHaveLength(1);
    const current = variant === 'vertical' ? 'Step 2: Configuration' : 'Step 1: Basics';
    expect(screen.getByRole('button', { name: current })).toHaveAttribute('aria-current', 'step');
    for (const title of ['Basics', 'Configuration', 'Permissions', 'Review']) {
      expect(screen.getByRole('button', { name: new RegExp(`^Step \\d: ${title}`) })).toBeVisible();
    }
  });
});

describe('WizardLayout vertical stepper keyboard use at 390px', () => {
  it('reaches the step buttons before the body with Tab and goes back to a visited step with Enter', async () => {
    await page.viewport(PHONE.width, PHONE.height);
    render(<Wizard variant="vertical" initialStep={1} />);

    await userEvent.tab();
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Step 1: Basics, completed' })
    );
    await userEvent.tab();
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Step 2: Configuration' })
    );

    await userEvent.tab({ shift: true });
    await userEvent.keyboard('{Enter}');
    expect(screen.getByTestId('body-Basics')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Step 1: Basics' })).toHaveAttribute(
      'aria-current',
      'step'
    );
  });
});

describe.each(['vertical', 'scrollable'] as const)('WizardLayout %s at 1280px', (variant) => {
  it('keeps the 220px side rail beside the step body', async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height);
    render(<Wizard variant={variant} />);

    const rail = stepNav().parentElement as HTMLElement;
    const body = screen.getByTestId('body-Basics');
    expect(rect(rail).width).toBe(220);
    expect(rect(rail).right).toBeLessThanOrEqual(rect(body).left);
    expect(rect(stepNav()).height).toBeGreaterThan(rect(body).height);
  });
});

describe('WizardLayout crossing the 768px breakpoint', () => {
  it('swaps the stepper and keeps the step body mounted with what the user typed', async () => {
    await page.viewport(DESKTOP.width, DESKTOP.height);
    render(<Wizard variant="vertical" />);

    const input = screen.getByRole('textbox', { name: 'Basics field' });
    await userEvent.type(input, 'kept');
    const railBefore = stepNav();

    await page.viewport(PHONE.width, PHONE.height);
    await expect.poll(() => rect(stepNav()).bottom <= rect(input).top).toBe(true);

    expect(stepNav()).not.toBe(railBefore);
    expect(screen.getByRole('textbox', { name: 'Basics field' })).toBe(input);
    expect(input).toHaveValue('kept');
  });
});
