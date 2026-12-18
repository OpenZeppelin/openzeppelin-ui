import * as CollapsiblePrimitive from '@radix-ui/react-collapsible';
import { ChevronRight } from 'lucide-react';
import React, { ReactNode, useState } from 'react';

import { cn } from '@openzeppelin/ui-utils';

/**
 * How a collapsible `SidebarGroup` shows that it can be expanded.
 *
 * - `'chevron'`: a chevron before the icon and title, rotated when open (default).
 * - `'icon-swap'`: only the group `icon` at rest; while the trigger is hovered or has
 *   keyboard focus, the chevron takes the icon's place, rotated when open. A group without
 *   an `icon` falls back to `'chevron'`.
 */
export type SidebarGroupCollapseIndicator = 'chevron' | 'icon-swap';

export interface SidebarGroupProps {
  /** Title displayed in the collapsible trigger */
  title: string;
  /** Optional icon displayed before the title */
  icon?: ReactNode;
  /** Content to render when expanded */
  children: ReactNode;
  /** Whether the group is open by default */
  defaultOpen?: boolean;
  /** Controlled open state */
  open?: boolean;
  /** Callback when open state changes */
  onOpenChange?: (open: boolean) => void;
  /** Additional CSS classes for the container */
  className?: string;
  /** Additional CSS classes for the trigger */
  triggerClassName?: string;
  /** Additional CSS classes for the content wrapper */
  contentClassName?: string;
  /**
   * How the trigger shows that the group collapses. `'icon-swap'` draws only the `icon` at
   * rest and swaps it for the chevron while the trigger is hovered or keyboard-focused, so the
   * row shows one icon instead of two. Both stay decorative (`aria-hidden`); the trigger's
   * `aria-expanded` carries the state. The swap and the rotation are instant under
   * `prefers-reduced-motion: reduce`. Without an `icon` it renders as `'chevron'`.
   * @default 'chevron'
   */
  collapseIndicator?: SidebarGroupCollapseIndicator;
}

// Named group, so the swap reacts only to this trigger and not to an unrelated `.group`
// ancestor in the consumer's layout.
const SWAP_GROUP = 'group/sidebar-group-trigger';

/**
 * A collapsible group component for organizing sidebar navigation items.
 * Supports both controlled and uncontrolled modes.
 */
export function SidebarGroup({
  title,
  icon,
  children,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  className,
  triggerClassName,
  contentClassName,
  collapseIndicator = 'chevron',
}: SidebarGroupProps): React.ReactElement {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;

  const handleOpenChange = (nextOpen: boolean) => {
    if (!isControlled) {
      setUncontrolledOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  };

  const swapsIcon = collapseIndicator === 'icon-swap' && Boolean(icon);

  return (
    <CollapsiblePrimitive.Root
      open={isOpen}
      onOpenChange={handleOpenChange}
      className={cn('w-full', className)}
    >
      <CollapsiblePrimitive.Trigger
        className={cn(
          'group flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold',
          'text-muted-foreground transition-colors hover:text-foreground',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          swapsIcon && SWAP_GROUP,
          triggerClassName
        )}
      >
        {swapsIcon ? (
          <IconSwapIndicator icon={icon} isOpen={isOpen} />
        ) : (
          <>
            <ChevronRight
              className={cn(
                'size-4 shrink-0 transition-transform duration-200',
                isOpen && 'rotate-90'
              )}
            />
            {icon && <span className="shrink-0">{icon}</span>}
          </>
        )}
        <span className="flex-1 text-left">{title}</span>
      </CollapsiblePrimitive.Trigger>

      <CollapsiblePrimitive.Content
        className={cn(
          'overflow-hidden transition-all duration-200 ease-in-out',
          'data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down',
          contentClassName
        )}
      >
        <div className="py-1 pl-4">{children}</div>
      </CollapsiblePrimitive.Content>
    </CollapsiblePrimitive.Root>
  );
}

/**
 * Icon and chevron stacked in one grid cell, so the swap never shifts the title. Visibility is
 * pure CSS (opacity), keeping hover and focus-visible free of React state and re-renders.
 */
function IconSwapIndicator({
  icon,
  isOpen,
}: {
  icon: ReactNode;
  isOpen: boolean;
}): React.ReactElement {
  return (
    <span
      aria-hidden="true"
      data-slot="sidebar-group-indicator"
      className="grid shrink-0 place-items-center"
    >
      <span
        data-slot="sidebar-group-icon"
        className={cn(
          'col-start-1 row-start-1 opacity-100',
          'transition-opacity duration-200 motion-reduce:transition-none',
          'group-hover/sidebar-group-trigger:opacity-0 group-focus-visible/sidebar-group-trigger:opacity-0'
        )}
      >
        {icon}
      </span>
      <ChevronRight
        data-slot="sidebar-group-chevron"
        className={cn(
          'col-start-1 row-start-1 size-4 opacity-0',
          'transition duration-200 motion-reduce:transition-none',
          'group-hover/sidebar-group-trigger:opacity-100 group-focus-visible/sidebar-group-trigger:opacity-100',
          isOpen && 'rotate-90'
        )}
      />
    </span>
  );
}
