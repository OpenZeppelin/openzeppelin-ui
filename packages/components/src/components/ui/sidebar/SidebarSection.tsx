import React, { ReactNode } from 'react';

import { cn } from '@openzeppelin/ui-utils';

export interface SidebarSectionProps {
  /** Optional section title displayed above the content */
  title?: string;
  /** Content to render within the section */
  children: ReactNode;
  /** Additional CSS classes */
  className?: string;
  /** CSS classes for the title element */
  titleClassName?: string;
  /** Whether this section should grow to fill available space */
  grow?: boolean;
}

/**
 * A generic sidebar section wrapper with optional title.
 * Used to group related sidebar items together.
 */
export function SidebarSection({
  title,
  children,
  className,
  titleClassName,
  grow = false,
}: SidebarSectionProps): React.ReactElement {
  return (
    <div className={cn('flex flex-col w-full', grow && 'flex-1', className)}>
      {title && (
        <div
          className={cn(
            // Line height sits on the font-size class and falls back through `--tw-leading`,
            // so a caller's `text-*` brings its own line height and a caller's `leading-*`
            // still wins, on every tailwind-merge version (3.7 stopped dropping a separate
            // `leading-*` when `text-*` follows).
            'text-muted-foreground text-xs/[var(--tw-leading,calc(var(--spacing)*4))] font-semibold mb-1',
            titleClassName
          )}
        >
          {title}
        </div>
      )}
      <div className={cn('flex flex-col', grow && 'flex-1 overflow-hidden')}>{children}</div>
    </div>
  );
}
