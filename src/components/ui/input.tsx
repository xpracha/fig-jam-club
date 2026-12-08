import { cva } from "class-variance-authority";
import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import type * as React from "react";

const inputVariants = cva(
  "rounded-control edge border-input bg-card text-foreground placeholder:text-muted-foreground focus-visible:shadow-elevation-sm focus-visible:ring-ring/40 disabled:bg-muted aria-invalid:border-destructive aria-invalid:ring-destructive/25 file:text-foreground w-full min-w-0 px-3 font-sans text-sm transition-shadow outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:font-semibold focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:ring-3",
  {
    variants: {
      size: {
        default: "h-11",
        /** Compact, for inline edits inside a table row. */
        sm: "h-9",
      },
    },
    defaultVariants: { size: "default" },
  }
);

const Input = ({
  className,
  type,
  size = "default",
  ...props
}: Omit<React.ComponentProps<"input">, "size"> &
  VariantProps<typeof inputVariants>) => (
  <input
    type={type}
    data-slot="input"
    data-size={size}
    className={cn(inputVariants({ size, className }))}
    {...props}
  />
);

export { Input, inputVariants };
