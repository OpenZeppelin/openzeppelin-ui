import { JSX } from 'react';

import { cn } from '@openzeppelin/ui-utils';

/** Card container component with rounded borders. */
function Card({ className, ...props }: React.ComponentProps<'div'>): JSX.Element {
  return (
    <div
      data-slot="card"
      className={cn('bg-card text-card-foreground flex flex-col rounded-xl border', className)}
      {...props}
    />
  );
}

/** Card header section for title and description. Provides top padding for the card. */
function CardHeader({ className, ...props }: React.ComponentProps<'div'>): JSX.Element {
  return (
    <div
      data-slot="card-header"
      className={cn('flex flex-col gap-1.5 px-6 pt-6', className)}
      {...props}
    />
  );
}

/** Card title with semibold styling. */
function CardTitle({ className, ...props }: React.ComponentProps<'div'>): JSX.Element {
  return (
    <div
      data-slot="card-title"
      // The default line height is set as `--tw-leading` at zero specificity. Every
      // Tailwind `text-*` size reads it, so a caller's size keeps the tight line height,
      // and any `leading-*` replaces it. tailwind-merge has nothing to merge here, so the
      // result is the same on every version.
      // `text-[length:inherit]` keeps the inherited size and applies the line height.
      className={cn(
        'text-[length:inherit]/[var(--tw-leading)] [:where(&)]:[--tw-leading:1] font-semibold',
        className
      )}
      {...props}
    />
  );
}

/** Card description with muted text styling. */
function CardDescription({ className, ...props }: React.ComponentProps<'div'>): JSX.Element {
  return (
    <div
      data-slot="card-description"
      className={cn('text-muted-foreground text-sm', className)}
      {...props}
    />
  );
}

/** Card content area with horizontal padding, top spacing, and bottom padding. */
function CardContent({ className, ...props }: React.ComponentProps<'div'>): JSX.Element {
  return <div data-slot="card-content" className={cn('px-6 pt-4 pb-6', className)} {...props} />;
}

/** Card footer with flex alignment for actions, top spacing, and bottom padding. */
function CardFooter({ className, ...props }: React.ComponentProps<'div'>): JSX.Element {
  return (
    <div
      data-slot="card-footer"
      className={cn('flex items-center px-6 pt-4 pb-6', className)}
      {...props}
    />
  );
}

export { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };
