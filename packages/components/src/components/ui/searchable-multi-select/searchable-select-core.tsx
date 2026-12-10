/**
 * Internal searchable select core.
 *
 * Owns the modal popover, the search combobox, the listbox, filtering, keyboard
 * handling and ARIA wiring. Focus stays in the search box while the list is
 * navigated through `aria-activedescendant`.
 *
 * Internal: NOT exported from the package barrel. `SearchableMultiSelect`
 * wraps it for multi-select; `NetworkSelector` imports it by path for
 * single mode, grouping, disabled items and custom option content.
 */
import { Check, Search } from 'lucide-react';
import * as React from 'react';

import { cn } from '@openzeppelin/ui-utils';

import { Input } from '../input';
import { Popover, PopoverContent, PopoverTrigger } from '../popover';
import { buildListModel, firstEnabledIndex, stepEnabledIndex, type ListOption } from './list-model';

/** Live state of one option, passed to `renderItemContent`. */
export interface OptionState {
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly active: boolean;
}

/**
 * Combobox ARIA for a trigger that should be announced as a combobox (`NetworkSelector`). A
 * trigger that leaves it out keeps Radix's dialog-button ARIA instead (`aria-haspopup="dialog"`,
 * `aria-expanded`, `aria-controls` pointing at the open dialog), as `SearchableMultiSelect` does.
 */
export interface TriggerAria {
  readonly role: 'combobox';
  readonly 'aria-haspopup': 'listbox';
  readonly 'aria-expanded': boolean;
  /** The listbox id while open; absent while closed. */
  readonly 'aria-controls': string | undefined;
}

/** Passed to `renderTrigger`. */
export interface TriggerState {
  readonly open: boolean;
  readonly triggerAria: TriggerAria;
}

/** The selection row between the search box and the listbox (multi mode). */
export interface SelectionSummary {
  /** Selected count. At 0 the row is an empty, aria-hidden band of the same height. */
  readonly count: number;
  /** Row text, e.g. "2 selected". Shown only while `count > 0`. */
  readonly text: string;
  /** Clear button text. */
  readonly clearLabel: string;
  /** Called by the clear button, after focus has moved to the search box. */
  readonly onClear: () => void;
}

/** Accessible name for the listbox and the popover dialog. */
export interface ListName {
  readonly 'aria-label'?: string;
  readonly 'aria-labelledby'?: string;
}

/** Props for {@link SearchableSelectCore}. */
export interface SearchableSelectCoreProps<T> {
  readonly items: readonly T[];
  readonly getItemId: (item: T) => string;
  readonly getItemLabel: (item: T) => string;
  readonly filterItem?: (item: T, query: string) => boolean;
  /** Disabled options are announced, skipped by arrows and inert. */
  readonly isItemDisabled?: (item: T) => boolean;
  /** Group key per item. Without it no `role="group"` is rendered. */
  readonly getItemGroup?: (item: T) => string;
  /** Option body. Default: the label. The core always owns the option element and its ARIA. */
  readonly renderItemContent?: (item: T, state: OptionState) => React.ReactNode;

  /** `true` → multiselectable, stays open on activate. `false` → closes and refocuses the trigger. */
  readonly multiple: boolean;
  readonly isSelected: (item: T) => boolean;
  /** Called once for an enabled option on Enter or click. The caller decides what selection means. */
  readonly onActivate: (item: T) => void;

  /**
   * Renders the trigger. Must be one element that forwards its ref and spreads
   * unknown props onto a focusable `<button>` (Radix `PopoverTrigger asChild`).
   * Spread `state.triggerAria` onto it for a combobox trigger; leave it out for a
   * button that opens a dialog.
   */
  readonly renderTrigger: (state: TriggerState) => React.ReactElement;
  /**
   * The selection row, between the search box and the listbox. While it is passed the row is
   * always rendered, so the first pick or Clear all never shifts the list under the pointer.
   */
  readonly selectionSummary?: SelectionSummary;

  readonly searchPlaceholder: string;
  readonly searchLabel: string;
  readonly emptyText: string;
  readonly listName: ListName;
  /** Nothing opens; an open popover closes. */
  readonly disabled?: boolean;
  /**
   * Like `disabled`, but the trigger stays enabled and focusable: nothing opens and an open
   * popover closes. The caller reports the read-only state on its trigger.
   */
  readonly readOnly?: boolean;
  /**
   * Prefix for the `data-slot` of every element the core renders (`<prefix>-content`,
   * `-search`, `-listbox`, `-option`, `-empty`), so each wrapper's DOM can be targeted on its
   * own. Default `'searchable-multi-select'`.
   */
  readonly slotPrefix?: string;
  /**
   * Extra classes for the popover content, merged after the core's own, so a wrapper can
   * replace its sizing. Default: none (the popover is the trigger's width, at least 240px).
   */
  readonly contentClassName?: string;
  /**
   * Called once per change of the effective open state. User
   * acts report synchronously in their event, before the popover moves focus;
   * a `disabled`- or `readOnly`-forced close reports from a layout effect. Never on mount or unmount.
   */
  readonly onOpenChange?: (open: boolean) => void;
}

/** `aria-activedescendant` target id. Uses the source index, never the item id. */
function optionDomId(listboxId: string, option: ListOption<unknown>): string {
  return `${listboxId}-opt-${option.sourceIndex}`;
}

/** Fixed height (no vertical padding), so the empty and filled selection rows match exactly. */
const SUMMARY_ROW_CLASS = 'flex h-7 items-center justify-between border-b px-3';

/** IME composition Enter belongs to the IME (Dev Notes A4). 229 is the legacy "composing" keyCode. */
const IME_COMPOSING_KEY_CODE = 229;

function isComposing(event: React.KeyboardEvent): boolean {
  return event.nativeEvent.isComposing || event.keyCode === IME_COMPOSING_KEY_CODE;
}

/**
 * Searchable select core: trigger + modal popover with a search combobox that
 * drives a listbox through `aria-activedescendant`.
 */
export function SearchableSelectCore<T>({
  items,
  getItemId,
  getItemLabel,
  filterItem,
  isItemDisabled,
  getItemGroup,
  renderItemContent,
  multiple,
  isSelected,
  onActivate,
  renderTrigger,
  selectionSummary,
  searchPlaceholder,
  searchLabel,
  emptyText,
  listName,
  disabled = false,
  readOnly = false,
  slotPrefix = 'searchable-multi-select',
  contentClassName,
  onOpenChange,
}: SearchableSelectCoreProps<T>): React.ReactElement {
  const [openState, setOpenState] = React.useState(false);
  // Query survives close and reopen.
  const [query, setQuery] = React.useState('');
  // `null` = "first enabled option". Resolved against the current model during render.
  const [storedActive, setStoredActive] = React.useState<number | null>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const listboxId = `${React.useId()}listbox`;

  // Disabling (or turning read-only) while open closes for good, not just hidden until
  // re-enabled. Read-only blocks opening exactly like disabled; only the trigger stays enabled.
  const blocked = disabled || readOnly;
  if (blocked && openState) setOpenState(false);
  const open = openState && !blocked;

  // The last open state reported to `onOpenChange`. Starts closed, so mount
  // (StrictMode included) reports nothing.
  const reportedOpenRef = React.useRef(false);
  const reportOpenChange = (next: boolean): void => {
    if (reportedOpenRef.current === next) return; // once per effective change, strictly alternating
    reportedOpenRef.current = next;
    onOpenChange?.(next);
  };
  // Catches changes no event reported, i.e. the render-phase forced close above.
  // A layout effect, so the consumer hears it after commit and never during render.
  React.useLayoutEffect(() => {
    if (reportedOpenRef.current === open) return;
    reportedOpenRef.current = open;
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  // Navigation and hover only touch `storedActive`, so they never rebuild this.
  const model = React.useMemo(
    () =>
      buildListModel({
        items,
        query,
        getItemId,
        getItemLabel,
        filterItem,
        isItemDisabled,
        getItemGroup,
      }),
    [items, query, getItemId, getItemLabel, filterItem, isItemDisabled, getItemGroup]
  );
  const { flat } = model;

  const selectedFlags = React.useMemo(
    () => flat.map((option) => isSelected(option.item)),
    [flat, isSelected]
  );

  // The stored index survives only while in range and enabled; else first enabled.
  const storedOption = storedActive === null ? undefined : flat[storedActive];
  const activeIndex =
    storedActive !== null && storedOption !== undefined && !storedOption.disabled
      ? storedActive
      : firstEnabledIndex(flat);
  const activeOption = activeIndex >= 0 ? flat[activeIndex] : undefined;
  const isEmpty = flat.length === 0;

  const handleOpenChange = (next: boolean): void => {
    if (next && blocked) return;
    // Report inside the event, before the popover's focus move commits.
    reportOpenChange(next);
    // A fresh open starts on the first enabled option.
    if (next) setStoredActive(null);
    setOpenState(next);
  };

  const focusSearch = React.useCallback(() => searchRef.current?.focus(), []);

  const activate = (option: ListOption<T>, index: number): void => {
    // Disabled options do nothing, not even move the highlight.
    if (option.disabled) return;
    setStoredActive(index);
    onActivate(option.item); // The only emit path besides the wrapper's Clear all.
    // Single mode closes; Radix's modal onCloseAutoFocus returns focus to the trigger.
    if (!multiple) {
      reportOpenChange(false);
      setOpenState(false);
    }
  };

  const scrollOptionIntoView = (index: number): void => {
    const option = flat[index];
    if (!option) return;
    // Optional call: jsdom has no scrollIntoView.
    document.getElementById(optionDomId(listboxId, option))?.scrollIntoView?.({ block: 'nearest' });
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      // Keep the caret where it is, wrap over enabled options, scroll into view.
      event.preventDefault();
      const next = stepEnabledIndex(flat, activeIndex, event.key === 'ArrowDown' ? 1 : -1);
      if (next < 0) return;
      setStoredActive(next);
      scrollOptionIntoView(next);
      return;
    }
    if (event.key === 'Enter') {
      if (isComposing(event)) return; // A4: confirm IME text, toggle nothing.
      // Never let an enclosing form submit from the open popover.
      event.preventDefault();
      if (activeOption) activate(activeOption, activeIndex);
    }
    // Home / End / Left / Right / Space: native text editing, not intercepted.
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLElement>): void => {
    // Click / Enter / Space open through the native button; arrows open here (Design § Interaction).
    if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault();
      handleOpenChange(true); // refused while blocked
    }
  };

  const triggerAria: TriggerAria = {
    role: 'combobox',
    'aria-haspopup': 'listbox',
    'aria-expanded': open,
    'aria-controls': open ? listboxId : undefined,
  };

  const renderOption = (option: ListOption<T>, index: number): React.ReactElement => {
    const state: OptionState = {
      selected: selectedFlags[index] ?? false,
      disabled: option.disabled,
      active: index === activeIndex,
    };
    return (
      <div
        key={option.sourceIndex}
        id={optionDomId(listboxId, option)}
        role="option"
        // Explicit "true" / "false", never absent.
        aria-selected={state.selected}
        aria-disabled={state.disabled || undefined}
        data-active={state.active ? '' : undefined}
        data-slot={`${slotPrefix}-option`}
        className={cn(
          'relative flex cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none',
          // Active is a highlight distinct from the selected check.
          'data-[active]:bg-accent data-[active]:text-accent-foreground',
          // Dark theme: the accent fill alone is ~1.3:1 on the surface, so the active row also gets an inset ring.
          '[.dark_&]:data-[active]:ring-1 [.dark_&]:data-[active]:ring-inset [.dark_&]:data-[active]:ring-muted-foreground',
          state.disabled && 'cursor-not-allowed opacity-60'
        )}
        // Keep focus in the search box.
        onPointerDown={(event) => event.preventDefault()}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => activate(option, index)}
        onPointerMove={() => {
          // A5: hover moves the highlight but never scrolls.
          if (!option.disabled && index !== activeIndex) setStoredActive(index);
        }}
      >
        {multiple && (
          <span
            aria-hidden="true"
            className={cn(
              'flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border transition-colors',
              state.selected
                ? 'border-selected bg-selected text-selected-foreground'
                : 'border-muted-foreground bg-background'
            )}
          >
            {state.selected && <Check className="h-3 w-3" />}
          </span>
        )}
        {renderItemContent ? (
          renderItemContent(option.item, state)
        ) : (
          <span className="truncate">{option.label}</span>
        )}
      </div>
    );
  };

  // Flat index of each group's first option, so grouped options keep their keyboard index.
  let flatOffset = 0;

  return (
    <Popover open={open} onOpenChange={handleOpenChange} modal>
      <PopoverTrigger asChild disabled={disabled} onKeyDown={handleTriggerKeyDown}>
        {renderTrigger({ open, triggerAria })}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        data-slot={`${slotPrefix}-content`}
        className={cn('w-[var(--radix-popover-trigger-width)] min-w-[240px] p-0', contentClassName)}
        {...listName}
        onOpenAutoFocus={(event) => {
          // Focus the search box directly rather than the first tabbable node.
          event.preventDefault();
          searchRef.current?.focus();
        }}
      >
        <div className="flex items-center border-b px-3">
          <Search aria-hidden="true" className="mr-2 h-4 w-4 shrink-0 opacity-50" />
          <Input
            ref={searchRef}
            role="combobox"
            aria-label={searchLabel}
            aria-autocomplete="list"
            aria-expanded={true}
            aria-controls={listboxId}
            aria-activedescendant={activeOption ? optionDomId(listboxId, activeOption) : undefined}
            data-slot={`${slotPrefix}-search`}
            placeholder={searchPlaceholder}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setStoredActive(null); // Query change → first enabled option.
            }}
            onKeyDown={handleSearchKeyDown}
            autoComplete="off"
            className="h-9 w-full border-0 bg-transparent p-0 placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
          />
        </div>
        {selectionSummary &&
          (selectionSummary.count > 0 ? (
            <div data-slot={`${slotPrefix}-summary`} className={SUMMARY_ROW_CLASS}>
              <span className="text-xs font-medium text-muted-foreground">
                {selectionSummary.text}
              </span>
              <button
                // Never submits an enclosing form.
                type="button"
                data-slot={`${slotPrefix}-clear`}
                className="text-xs text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                onClick={() => {
                  // Move focus before this button unmounts, so it never falls to <body>.
                  focusSearch();
                  selectionSummary.onClear();
                }}
              >
                {selectionSummary.clearLabel}
              </button>
            </div>
          ) : (
            // Same height, no text: reserves the row so the list does not move.
            <div
              data-slot={`${slotPrefix}-summary`}
              data-empty=""
              aria-hidden="true"
              className={SUMMARY_ROW_CLASS}
            />
          ))}
        <div
          id={listboxId}
          role="listbox"
          aria-multiselectable={multiple || undefined}
          {...listName}
          // Keep the id resolvable for aria-controls, but hide an empty listbox.
          hidden={isEmpty || undefined}
          data-slot={`${slotPrefix}-listbox`}
          className="max-h-[300px] overflow-y-auto p-1"
        >
          {model.groups.map((group, groupIndex) => {
            const offset = flatOffset;
            flatOffset += group.options.length;
            const options = group.options.map((option, i) => renderOption(option, offset + i));
            if (group.key === null) {
              return <React.Fragment key="ungrouped">{options}</React.Fragment>;
            }
            const headerId = `${listboxId}-grp-${groupIndex}`;
            return (
              <div key={headerId} role="group" aria-labelledby={headerId}>
                <div
                  id={headerId}
                  role="presentation"
                  className="px-2 py-1.5 text-xs font-medium text-muted-foreground"
                >
                  {group.key}
                </div>
                {options}
              </div>
            );
          })}
        </div>
        {/* Always mounted while open; only its text changes. */}
        <div
          role="status"
          aria-live="polite"
          data-slot={`${slotPrefix}-empty`}
          className={cn(isEmpty && 'py-6 text-center text-sm text-muted-foreground')}
        >
          {isEmpty ? emptyText : ''}
        </div>
      </PopoverContent>
    </Popover>
  );
}
