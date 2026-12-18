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
      // The default line height is set as `--tw-leading` at zero specificity. Every
      // Tailwind `text-*` size reads it, so a caller's size keeps the tight line height,
      // and any `leading-*` replaces it. tailwind-merge has nothing to merge here, so the
      // result is the same on every version.
      className={cn('text-sm [:where(&)]:[--tw-leading:1] font-medium', className)}
      {...props}
    />
  );
});

Label.displayName = LabelPrimitive.Root.displayName;

export { Label };
