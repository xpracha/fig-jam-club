import { cn } from "cn";
import type * as React from "react";

// Base UI has no Label primitive: a native <label htmlFor> is already accessible.
const Label = ({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"label"> & {
  /** "field" = small muted caption above a form control. */
  variant?: "default" | "field";
}) => (
  // Generic wrapper: the association comes from the caller's `htmlFor` prop.
  // oxlint-disable-next-line jsx-a11y/label-has-associated-control
  <label
    data-slot="label"
    data-variant={variant}
    className={cn(
      "font-heading data-[variant=field]:text-muted-foreground flex items-center gap-2 text-sm leading-none font-bold select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 data-[variant=field]:text-xs",
      className
    )}
    {...props}
  />
);

export { Label };
