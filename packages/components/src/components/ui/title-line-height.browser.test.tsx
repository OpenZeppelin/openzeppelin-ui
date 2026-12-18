/**
 * Title and label line heights in Chromium with the kit's real stylesheet, issue #283.
 *
 * tailwind-merge 3.7 stopped dropping an earlier `leading-*` when a later `text-*` arrives, so
 * `<DialogTitle className="text-xl">` got a 28px line height on 3.6 and 20px on 3.7. Each case runs
 * with the installed tailwind-merge and under both merge rules, so the result must not depend on
 * which version ui-utils resolves. The titles and Label keep a line height equal to their font size
 * for any caller size, the SidebarSection title keeps 16px, and a caller's `leading-*` wins.
 */
import '../../__tests__/kit-styles.browser.css';

import { cleanup, render } from '@testing-library/react';
import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SidebarSection } from './sidebar/SidebarSection';

import { AlertTitle } from './alert';
import { CardTitle } from './card';
import { Dialog, DialogContent, DialogTitle } from './dialog';
import { Label } from './label';

const merge = vi.hoisted(() => ({ rule: 'installed' as string }));

vi.mock('@openzeppelin/ui-utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@openzeppelin/ui-utils')>();
  return {
    ...actual,
    cn: (...inputs: ClassValue[]) =>
      merge.rule === 'installed'
        ? actual.cn(...inputs)
        : MERGE_RULES[merge.rule as keyof typeof MERGE_RULES](clsx(inputs)),
  };
});

const MERGE_RULES = {
  // tailwind-merge < 3.7: a later `text-*` removes an earlier `leading-*`.
  'text-* drops leading-*': extendTailwindMerge({
    override: { conflictingClassGroups: { 'font-size': ['leading'] } },
  }),
  // tailwind-merge >= 3.7: both stay, and Tailwind's CSS lets `leading-*` win.
  'text-* keeps leading-*': extendTailwindMerge({
    override: { conflictingClassGroups: { 'font-size': [] } },
  }),
};
const RULES = ['installed', ...Object.keys(MERGE_RULES)];

type Subject = 'DialogTitle' | 'Label' | 'CardTitle' | 'AlertTitle' | 'SidebarSection title';

function renderSubject(subject: Subject, className?: string, parentClassName = ''): HTMLElement {
  const { baseElement } = render(
    // 16px body text, as in the gallery and consumer apps.
    <div className={`text-base ${parentClassName}`}>
      {subject === 'DialogTitle' && (
        <Dialog open>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle className={className} data-subject>
              Title
            </DialogTitle>
          </DialogContent>
        </Dialog>
      )}
      {subject === 'Label' && (
        <Label className={className} data-subject>
          Label
        </Label>
      )}
      {subject === 'CardTitle' && (
        <CardTitle className={className} data-subject>
          Title
        </CardTitle>
      )}
      {subject === 'AlertTitle' && (
        <AlertTitle className={className} data-subject>
          Title
        </AlertTitle>
      )}
      {subject === 'SidebarSection title' && (
        <div data-subject-root>
          <SidebarSection title="Section" titleClassName={className}>
            item
          </SidebarSection>
        </div>
      )}
    </div>
  );
  const el =
    subject === 'SidebarSection title'
      ? baseElement.querySelector('[data-subject-root] > div > div')
      : baseElement.querySelector('[data-subject]');
  if (!(el instanceof HTMLElement)) throw new Error(`${subject} did not render`);
  return el;
}

/** [subject, className passed by the caller, expected font-size, expected line-height] */
const CASES: [Subject, string | undefined, string, string][] = [
  // No override: the component's own size at line-height 1 (sidebar titles at 16px).
  ['DialogTitle', undefined, '18px', '18px'],
  ['Label', undefined, '14px', '14px'],
  ['CardTitle', undefined, '16px', '16px'],
  ['AlertTitle', undefined, '16px', '16px'],
  ['SidebarSection title', undefined, '12px', '16px'],
  // A size override keeps the component's line height. These are the kit's own call sites.
  ['DialogTitle', 'flex items-center gap-2 text-xl', '20px', '20px'], // ExecutionConfigDisplay
  ['CardTitle', 'flex items-center gap-2 text-lg', '18px', '18px'], // AddressBookWidget
  ['CardTitle', 'text-sm font-medium', '14px', '14px'], // ContractStateWidget
  ['Label', 'text-sm', '14px', '14px'], // EnumField
  ['Label', 'text-sm font-medium', '14px', '14px'], // RadioField
  ['AlertTitle', 'text-sm', '14px', '14px'], // ContractDefinitionSettingsPanel
  ['AlertTitle', 'mb-1 text-base font-medium', '16px', '16px'], // TransactionStatusDisplay
  ['SidebarSection title', 'text-sm', '14px', '16px'],
  // So does a size behind a variant.
  ['Label', 'min-[1px]:text-xl', '20px', '20px'],
  ['DialogTitle', 'min-[1px]:text-xl', '20px', '20px'],
  // A size without a theme line height inherits it, as Tailwind's own utilities do.
  ['DialogTitle', 'text-[10px]', '10px', '15px'],
  // A leading override still wins, alone or with a size.
  ['DialogTitle', 'leading-relaxed', '18px', '29.25px'],
  ['Label', 'leading-relaxed', '14px', '22.75px'],
  ['CardTitle', 'leading-relaxed', '16px', '26px'],
  ['AlertTitle', 'leading-relaxed', '16px', '26px'],
  ['SidebarSection title', 'leading-relaxed', '12px', '19.5px'],
  ['DialogTitle', 'text-xl leading-snug', '20px', '27.5px'],
  ['Label', 'text-sm font-medium leading-none', '14px', '14px'], // AddressListField
  ['Label', 'min-[1px]:text-xl leading-relaxed', '20px', '32.5px'],
  // So does a line height given with the size.
  ['DialogTitle', 'text-xl/7', '20px', '28px'],
];

describe.each(RULES)('merge rule: %s', (rule) => {
  afterEach(() => {
    cleanup();
  });

  it.each(CASES)('%s with className=%j', (subject, className, fontSize, lineHeight) => {
    merge.rule = rule;
    const style = getComputedStyle(renderSubject(subject, className));
    expect({ fontSize: style.fontSize, lineHeight: style.lineHeight }).toEqual({
      fontSize,
      lineHeight,
    });
  });
});

describe('a parent line height', () => {
  afterEach(() => {
    cleanup();
  });

  // The line height comes from `--tw-leading`, which Tailwind registers as not inherited.
  it.each([
    ['DialogTitle', '18px'],
    ['Label', '14px'],
    ['CardTitle', '16px'],
    ['AlertTitle', '16px'],
    ['SidebarSection title', '16px'],
  ] as [Subject, string][])('does not reach %s', (subject, lineHeight) => {
    const style = getComputedStyle(renderSubject(subject, undefined, 'leading-relaxed'));
    expect(style.lineHeight).toBe(lineHeight);
  });
});
