import { cn } from "cn";
import type * as React from "react";

// Same look as <Input>, grows with its content.
const Textarea = ({
  className,
  ...props
}: React.ComponentProps<"textarea">) => (
  <textarea
    data-slot="textarea"
    className={cn(
      "rounded-control edge border-input bg-card text-foreground placeholder:text-muted-foreground focus-visible:shadow-elevation-sm focus-visible:ring-ring/40 disabled:bg-muted aria-invalid:border-destructive aria-invalid:ring-destructive/25 field-sizing-content min-h-20 w-full min-w-0 px-3 py-2.5 font-sans text-sm transition-shadow outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:ring-3",
      className
    )}
    {...props}
  />
);

export { Textarea };
