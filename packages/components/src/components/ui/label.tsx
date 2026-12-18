import * as LabelPrimitive from '@radix-ui/react-label';
import * as React from 'react';

import { cn } from '@openzeppelin/ui-utils';

type LabelProps = React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>;
/**
 * Label component for form fields, following shadcn/ui styling
 */
const Label = React.forwardRef<HTMLLabelElement, LabelProps>(({ className, ...props }, ref) => {
  return (
    <LabelPrimitive.Root
      ref={ref}
      data-slot="label"
      // Line height sits on the font-size class and falls back through `--tw-leading`,
      // so a caller's `text-*` brings its own line height and a caller's `leading-*`
      // still wins, on every tailwind-merge version (3.7 stopped dropping a separate
      // `leading-*` when `text-*` follows).
      className={cn('text-sm/[var(--tw-leading,1)] font-medium', className)}
      {...props}
    />
  );
});

Label.displayName = LabelPrimitive.Root.displayName;

export { Label };
