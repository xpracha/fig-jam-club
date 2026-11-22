import { cn } from "cn";
import * as React from "react";

const Input = ({
  className,
  type,
  ...props
}: React.ComponentProps<"input">) => (
  <input
    type={type}
    data-slot="input"
    className={cn(
      "rounded-control edge border-input bg-card text-foreground placeholder:text-muted-foreground focus-visible:shadow-elevation-sm focus-visible:ring-ring/40 disabled:bg-muted aria-invalid:border-destructive aria-invalid:ring-destructive/25 file:text-foreground h-11 w-full min-w-0 px-3 font-sans text-sm transition-shadow outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:font-semibold focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:ring-3",
      className
    )}
    {...props}
  />
);

export { Input };
