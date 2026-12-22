import * as TabsPrimitive from '@radix-ui/react-tabs';
import * as React from 'react';

import { cn } from '@openzeppelin/ui-utils';

/** Tabs container component wrapping Radix UI Tabs Root. */
function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>): React.ReactElement {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn('flex w-full max-w-full min-w-0 flex-col gap-2 overflow-x-hidden', className)}
      {...props}
    />
  );
}

/** Tabs list component containing tab triggers. */
function TabsList({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List>): React.ReactElement {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        'bg-muted text-muted-foreground flex h-9 w-full max-w-full min-w-0 items-center justify-start rounded-lg p-1 overflow-x-auto overflow-y-hidden flex-nowrap overscroll-x-contain [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden sm:overflow-visible',
        className
      )}
      {...props}
    />
  );
}

const tabsTriggerClassName =
  "data-[state=active]:bg-background data-[state=active]:text-selected focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:outline-ring inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium whitespace-nowrap transition-[color,box-shadow] focus-visible:ring-[3px] focus-visible:outline-1 disabled:pointer-events-none disabled:opacity-50 data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[state=active]:shadow-sm [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

/** Props of {@link TabsTrigger}. */
type TabsTriggerProps = React.ComponentProps<typeof TabsPrimitive.Trigger> & {
  /**
   * Renders the trigger as a link to this URL, for tabs that follow the route.
   * It keeps the tab look, keyboard handling and selected state. A plain click
   * selects the tab in place (the frame navigates from `onValueChange`), while
   * a modifier click or a middle click opens the link in a new window or tab.
   */
  href?: string;
};

/** Whether a click should open the link rather than select the tab in place. */
function opensElsewhere(event: React.MouseEvent): boolean {
  return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

/** Individual tab trigger: a button, or a link when `href` is set. */
function TabsTrigger({
  className,
  href,
  disabled,
  children,
  ...props
}: TabsTriggerProps): React.ReactElement {
  if (href === undefined) {
    return (
      <TabsPrimitive.Trigger
        data-slot="tabs-trigger"
        className={cn(tabsTriggerClassName, className)}
        disabled={disabled}
        {...props}
      >
        {children}
      </TabsPrimitive.Trigger>
    );
  }
  const { onClick, ...triggerProps } = props;
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(tabsTriggerClassName, className)}
      disabled={disabled}
      asChild
      {...triggerProps}
    >
      <a
        // A disabled tab is not a link: nothing to open or follow.
        href={disabled ? undefined : href}
        aria-disabled={disabled || undefined}
        onClick={(event) => {
          onClick?.(event as unknown as React.MouseEvent<HTMLButtonElement>);
          if (event.defaultPrevented) return;
          if (disabled || !opensElsewhere(event)) event.preventDefault();
        }}
      >
        {children}
      </a>
    </TabsPrimitive.Trigger>
  );
}

/** Tab content panel displayed when its trigger is active. */
function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>): React.ReactElement {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn('flex-1 outline-none', className)}
      {...props}
    />
  );
}

export { Tabs, TabsContent, TabsList, TabsTrigger };
export type { TabsTriggerProps };
