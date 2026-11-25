import { cn } from "cn";
import { ChevronDownIcon } from "lucide-react";
import type * as React from "react";

type NativeSelectProps = Omit<React.ComponentProps<"select">, "size"> & {
  size?: "sm" | "default";
};

const NativeSelect = ({
  className,
  size = "default",
  ...props
}: NativeSelectProps) => (
  <div
    className={cn(
      "group/native-select relative w-fit has-[select:disabled]:opacity-50",
      className
    )}
    data-slot="native-select-wrapper"
    data-size={size}
  >
    <select
      data-slot="native-select"
      data-size={size}
      className="rounded-control edge border-input bg-card text-foreground font-heading focus-ring aria-invalid:border-destructive aria-invalid:ring-destructive/25 h-9 w-full min-w-0 cursor-pointer appearance-none pr-8 pl-3 text-sm font-bold disabled:pointer-events-none disabled:cursor-not-allowed aria-invalid:ring-3 data-[size=sm]:h-8"
      {...props}
    />
    <ChevronDownIcon
      className="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 select-none"
      aria-hidden="true"
      data-slot="native-select-icon"
    />
  </div>
);

const NativeSelectOption = ({
  className,
  ...props
}: React.ComponentProps<"option">) => (
  <option
    data-slot="native-select-option"
    className={cn("bg-[Canvas] text-[CanvasText]", className)}
    {...props}
  />
);

const NativeSelectOptGroup = ({
  className,
  ...props
}: React.ComponentProps<"optgroup">) => (
  <optgroup
    data-slot="native-select-optgroup"
    className={cn("bg-[Canvas] text-[CanvasText]", className)}
    {...props}
  />
);

export { NativeSelect, NativeSelectOptGroup, NativeSelectOption };
