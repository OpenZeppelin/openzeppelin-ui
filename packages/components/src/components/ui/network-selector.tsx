/**
 * NetworkSelector: the network picker, built on the kit's internal
 * searchable select core. The core owns the popover, the search
 * combobox, the listbox, filtering and the keyboard model. This file adapts
 * the network props onto it and keeps today's copy, trigger markup, option
 * text, group headers and emitted values.
 *
 * Stateless apart from `useId`, with no effects, no throws
 * and no console output.
 */
import { Slot } from '@radix-ui/react-slot';
import { Check, ChevronDown } from 'lucide-react';
import * as React from 'react';

import type { NetworkType } from '@openzeppelin/ui-types';
import { cn } from '@openzeppelin/ui-utils';

import { toggleId } from './searchable-multi-select/list-model';
import {
  SearchableSelectCore,
  type ListName,
  type OptionState,
  type SelectionSummary,
  type TriggerState,
} from './searchable-multi-select/searchable-select-core';

import { Button } from './button';

// The pre-rebuild network copy, character for character. Every string is overridable.
const DEFAULT_PLACEHOLDER = 'Select Network';
const DEFAULT_SEARCH_PLACEHOLDER = 'Search network...';
const DEFAULT_SEARCH_LABEL = 'Search networks';
const DEFAULT_EMPTY_TEXT = 'No network found.';
const DEFAULT_CLEAR_ALL_LABEL = 'Clear all';
const defaultFormatSelectedCount = (count: number): string =>
  `${count} network${count > 1 ? 's' : ''} selected`;
const defaultFormatSelectionSummary = (count: number): string => `${count} selected`;

/**
 * The group key when grouping is on without `getEcosystem`, which keeps
 * the visible "All" header. Module-level so the adapter keeps its identity.
 */
const UNGROUPED_KEY = 'All';
const groupAsAll = (): string => UNGROUPED_KEY;

// Chips never shrink or wrap: when a row is short of room, the name gives way, not a chip.
const TYPE_CHIP_CLASS =
  'shrink-0 whitespace-nowrap rounded-sm bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase text-muted-foreground';
const DISABLED_PILL_CLASS =
  'shrink-0 whitespace-nowrap rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground';
/**
 * Popover sizing. At least the trigger's width (and 240px), but grows to fit its widest row,
 * so two chips never squeeze a name in a narrow trigger (#291). Grows up to the wider of the
 * trigger and 28rem, never past the viewport; it shifts left when it would run off the edge.
 * Names use all the width and get an ellipsis only once the popover is at its cap.
 */
const CONTENT_CLASS =
  'w-max min-w-[max(var(--radix-popover-trigger-width),240px)] max-w-[min(calc(100vw-2rem),max(var(--radix-popover-trigger-width),28rem))]';
const CHEVRON_CLASS = 'ml-2 h-4 w-4 shrink-0 opacity-50';

interface NetworkSelectorBaseProps<T> {
  networks: T[];
  getNetworkLabel: (network: T) => string;
  getNetworkIcon?: (network: T) => React.ReactNode;
  getNetworkType?: (network: T) => NetworkType | undefined;
  getNetworkId: (network: T) => string;
  groupByEcosystem?: boolean;
  getEcosystem?: (network: T) => string;
  /**
   * Custom match rule. Called only for a non-empty query, with the query exactly
   * as typed. Default: case-insensitive substring match on the label.
   */
  filterNetwork?: (network: T, query: string) => boolean;
  /** When true, the network cannot be selected */
  isNetworkDisabled?: (network: T) => boolean;
  /** Optional label for disabled networks (e.g. "Self-host required") */
  getNetworkDisabledLabel?: (network: T) => string | undefined;
  className?: string;
  /**
   * Id for the trigger, so a `<label htmlFor>` can name it. Default, also for `""`: a generated id.
   * The popup stays labelled by the trigger under whichever id is used.
   */
  id?: string;
  /** Accessible name for the trigger. Use it when there is no visible label. */
  'aria-label'?: string;
  /** Id of the element that names the trigger. */
  'aria-labelledby'?: string;
  /** Trigger text when nothing is selected. Default `'Select Network'`. */
  placeholder?: string;
  /** Search box placeholder. Default `'Search network...'`. */
  searchPlaceholder?: string;
  /** Search box accessible name. Default `'Search networks'`. */
  searchLabel?: string;
  /** Shown and announced when the query matches nothing. Default `'No network found.'`. */
  emptyText?: string;
}

interface SingleSelectProps<T> {
  multiple?: false;
  selectedNetwork: T | null;
  onSelectNetwork: (network: T) => void;
  selectedNetworkIds?: never;
  onSelectionChange?: never;
  renderTrigger?: never;
  formatSelectedCount?: never;
  formatSelectionSummary?: never;
  clearAllLabel?: never;
}

interface MultiSelectProps<_T> {
  multiple: true;
  selectedNetworkIds: string[];
  onSelectionChange: (ids: string[]) => void;
  /**
   * Override the default trigger button with a custom element. It must be a
   * single element that forwards its ref and spreads unknown props onto a
   * focusable element. It keeps its own role; it receives `id`,
   * `aria-haspopup`, `aria-expanded`, `aria-controls` and the open handlers.
   */
  renderTrigger?: (props: { selectedCount: number; open: boolean }) => React.ReactNode;
  /**
   * Default-trigger text when one or more networks are selected. `total` is
   * `networks.length`. Default: `(n) => \`${n} network${n > 1 ? 's' : ''} selected\``.
   */
  formatSelectedCount?: (count: number, total: number) => string;
  /** Text in the popover's selection row. Default: `(n) => \`${n} selected\``. */
  formatSelectionSummary?: (count: number, total: number) => string;
  /** The selection row's clear button text. Default `'Clear all'`. */
  clearAllLabel?: string;
  selectedNetwork?: never;
  onSelectNetwork?: never;
}

export type NetworkSelectorProps<T> = NetworkSelectorBaseProps<T> &
  (SingleSelectProps<T> | MultiSelectProps<T>);

/**
 * Searchable selector for blockchain networks, single or multiple, with
 * optional grouping. Opens a popover with a search box and a listbox; focus
 * stays in the search box while the arrow keys move through the list.
 */
export function NetworkSelector<T>({
  networks,
  getNetworkLabel,
  getNetworkIcon,
  getNetworkType,
  getNetworkId,
  groupByEcosystem = false,
  getEcosystem,
  filterNetwork,
  isNetworkDisabled,
  getNetworkDisabledLabel,
  className,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  placeholder = DEFAULT_PLACEHOLDER,
  searchPlaceholder = DEFAULT_SEARCH_PLACEHOLDER,
  searchLabel = DEFAULT_SEARCH_LABEL,
  emptyText = DEFAULT_EMPTY_TEXT,
  ...modeProps
}: NetworkSelectorProps<T>): React.ReactElement {
  const isMultiple = modeProps.multiple === true;

  const selectedNetworkIds = isMultiple ? modeProps.selectedNetworkIds : undefined;
  const onSelectionChange = isMultiple ? modeProps.onSelectionChange : undefined;
  const renderCustomTrigger = isMultiple ? modeProps.renderTrigger : undefined;
  const formatSelectedCount =
    (isMultiple ? modeProps.formatSelectedCount : undefined) ?? defaultFormatSelectedCount;
  const formatSelectionSummary =
    (isMultiple ? modeProps.formatSelectionSummary : undefined) ?? defaultFormatSelectionSummary;
  const clearAllLabel =
    (isMultiple ? modeProps.clearAllLabel : undefined) ?? DEFAULT_CLEAR_ALL_LABEL;
  const selectedNetwork = !isMultiple ? modeProps.selectedNetwork : undefined;
  const onSelectNetwork = !isMultiple ? modeProps.onSelectNetwork : undefined;

  // One id per instance, the consumer's `id` when given. Every trigger carries it,
  // and the popup is labelled by it.
  const generatedId = React.useId();
  const triggerId = id || generatedId;
  const listName = React.useMemo<ListName>(() => ({ 'aria-labelledby': triggerId }), [triggerId]);

  // Count is the raw length (stale and duplicate ids included); total is never filtered.
  const count = selectedNetworkIds?.length ?? 0;
  const total = networks.length;

  // No grouping → no groups; grouping without `getEcosystem` → one "All" group.
  const getItemGroup = React.useMemo(
    () => (groupByEcosystem ? (getEcosystem ?? groupAsAll) : undefined),
    [groupByEcosystem, getEcosystem]
  );

  // Identity is always `getNetworkId`, read from the props on every render.
  // The multi set is rebuilt only when `selectedNetworkIds` changes identity.
  const selectedIdSet = React.useMemo(() => new Set(selectedNetworkIds), [selectedNetworkIds]);
  // Truthiness, as before the rebuild: a falsy `selectedNetwork` means nothing is selected.
  const selectedNetworkId = selectedNetwork ? getNetworkId(selectedNetwork) : null;
  const isSelected = React.useCallback(
    (network: T): boolean =>
      isMultiple
        ? selectedIdSet.has(getNetworkId(network))
        : selectedNetworkId !== null && getNetworkId(network) === selectedNetworkId,
    [isMultiple, selectedIdSet, selectedNetworkId, getNetworkId]
  );

  // The core never calls this for a disabled network.
  const onActivate = React.useCallback(
    (network: T): void => {
      if (selectedNetworkIds && onSelectionChange) {
        // Append, or remove every copy in place. Never mutates the prop. Stays open.
        onSelectionChange(toggleId(selectedNetworkIds, getNetworkId(network)));
      } else if (onSelectNetwork) {
        // The object from `networks`, by reference, on every pick (re-picks included).
        // The core closes single mode.
        onSelectNetwork(network);
      }
    },
    [selectedNetworkIds, onSelectionChange, onSelectNetwork, getNetworkId]
  );

  // The pre-rebuild option text nodes, in the same order. The core owns the option
  // element, its ARIA and the multi checkbox.
  const renderItemContent = React.useCallback(
    (network: T, state: OptionState): React.ReactNode => {
      const disabledLabel = state.disabled ? getNetworkDisabledLabel?.(network) : undefined;
      return (
        <>
          {getNetworkIcon?.(network)}
          <div className="flex flex-1 items-center gap-2 min-w-0">
            <span className="truncate">{getNetworkLabel(network)}</span>
            {getNetworkType && <span className={TYPE_CHIP_CLASS}>{getNetworkType(network)}</span>}
            {disabledLabel ? <span className={DISABLED_PILL_CLASS}>{disabledLabel}</span> : null}
          </div>
          {!isMultiple && state.selected && <Check className="h-4 w-4 text-selected opacity-100" />}
        </>
      );
    },
    [isMultiple, getNetworkIcon, getNetworkLabel, getNetworkType, getNetworkDisabledLabel]
  );

  // The selection row exists only in multi mode; the core shows its text and Clear all
  // only with a selection, and keeps its height at zero.
  const selectionSummary = React.useMemo<SelectionSummary | undefined>(() => {
    if (!onSelectionChange) return undefined;
    return {
      count,
      text: count > 0 ? formatSelectionSummary(count, total) : '',
      clearLabel: clearAllLabel,
      onClear: () => onSelectionChange([]),
    };
  }, [onSelectionChange, count, total, formatSelectionSummary, clearAllLabel]);

  const renderTrigger = React.useCallback(
    ({ open, triggerAria }: TriggerState): React.ReactElement => {
      if (renderCustomTrigger) {
        // The consumer's element keeps its own role and name. `role="combobox"` would
        // drop the name an icon button takes from its content, so it is not forwarded.
        // Slot merges these onto the consumer's element; the consumer's own props win (A1, A2).
        return (
          <Slot
            id={triggerId}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-haspopup={triggerAria['aria-haspopup']}
            aria-expanded={triggerAria['aria-expanded']}
            aria-controls={triggerAria['aria-controls']}
          >
            {renderCustomTrigger({ selectedCount: count, open })}
          </Slot>
        );
      }

      // The pre-rebuild trigger markup. `triggerAria` is spread last, so the core's
      // combobox ARIA wins over Radix's `aria-haspopup="dialog"`. A name is added only when the
      // consumer passes one (the trigger markup stays byte-identical without the new props).
      return (
        <Button
          id={triggerId}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          type="button"
          variant="outline"
          data-slot="network-selector-trigger"
          className={cn('w-full justify-between', className)}
          {...triggerAria}
        >
          {isMultiple ? (
            <span className="truncate text-muted-foreground">
              {count > 0 ? formatSelectedCount(count, total) : placeholder}
            </span>
          ) : (
            <span className="flex items-center gap-2 truncate">
              {selectedNetwork ? (
                <>
                  {getNetworkIcon?.(selectedNetwork)}
                  <span className="truncate">{getNetworkLabel(selectedNetwork)}</span>
                  {getNetworkType && (
                    <span className={TYPE_CHIP_CLASS}>{getNetworkType(selectedNetwork)}</span>
                  )}
                </>
              ) : (
                <span className="text-muted-foreground">{placeholder}</span>
              )}
            </span>
          )}
          <ChevronDown className={CHEVRON_CLASS} />
        </Button>
      );
    },
    [
      renderCustomTrigger,
      triggerId,
      ariaLabel,
      ariaLabelledBy,
      count,
      total,
      className,
      isMultiple,
      formatSelectedCount,
      placeholder,
      selectedNetwork,
      getNetworkIcon,
      getNetworkLabel,
      getNetworkType,
    ]
  );

  return (
    <SearchableSelectCore
      items={networks}
      getItemId={getNetworkId}
      getItemLabel={getNetworkLabel}
      filterItem={filterNetwork}
      isItemDisabled={isNetworkDisabled}
      getItemGroup={getItemGroup}
      renderItemContent={renderItemContent}
      multiple={isMultiple}
      isSelected={isSelected}
      onActivate={onActivate}
      renderTrigger={renderTrigger}
      selectionSummary={selectionSummary}
      searchPlaceholder={searchPlaceholder}
      searchLabel={searchLabel}
      // Shown and announced in every mode; no grouped-only fallback.
      emptyText={emptyText}
      listName={listName}
      // Its own slot names, so CSS or tests aimed at SearchableMultiSelect don't hit it.
      slotPrefix="network-selector"
      contentClassName={CONTENT_CLASS}
    />
  );
}
