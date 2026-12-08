"use client";

import { Select as SelectPrimitive } from "@base-ui/react/select";
import { cn } from "cn";
import { CheckIcon, ChevronDownIcon } from "lucide-react";

const Select = SelectPrimitive.Root;

/** Looks like <Input>: the chosen value (or placeholder) and a chevron. */
const SelectTrigger = ({
  className,
  children,
  ...props
}: SelectPrimitive.Trigger.Props) => (
  <SelectPrimitive.Trigger
    data-slot="select-trigger"
    className={cn(
      "rounded-control edge border-input bg-card text-foreground focus-visible:shadow-elevation-sm focus-visible:ring-ring/40 aria-invalid:border-destructive aria-invalid:ring-destructive/25 data-disabled:bg-muted flex h-11 w-full min-w-0 items-center justify-between gap-2 px-3 text-left font-sans text-sm transition-shadow outline-none focus-visible:ring-3 aria-invalid:ring-3 data-disabled:cursor-not-allowed data-disabled:opacity-60",
      className
    )}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon className="text-muted-foreground shrink-0">
      <ChevronDownIcon aria-hidden className="size-4" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
);

const SelectValue = ({ className, ...props }: SelectPrimitive.Value.Props) => (
  <SelectPrimitive.Value
    data-slot="select-value"
    className={cn("data-placeholder:text-muted-foreground truncate", className)}
    {...props}
  />
);

/** The options list, styled like the dropdown menus. */
const SelectContent = ({
  className,
  children,
  ...props
}: SelectPrimitive.Popup.Props) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Positioner
      className="isolate z-50 outline-none"
      sideOffset={6}
      alignItemWithTrigger={false}
    >
      <SelectPrimitive.Popup
        data-slot="select-content"
        className={cn(
          "rounded-card edge border-border bg-popover text-popover-foreground shadow-elevation-md data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 z-50 max-h-(--available-height) min-w-(--anchor-width) origin-(--transform-origin) overflow-y-auto p-1.5 duration-100 outline-none",
          className
        )}
        {...props}
      >
        <SelectPrimitive.List>{children}</SelectPrimitive.List>
      </SelectPrimitive.Popup>
    </SelectPrimitive.Positioner>
  </SelectPrimitive.Portal>
);

/** Groups options; every SelectItem belongs in one. */
const SelectGroup = ({ className, ...props }: SelectPrimitive.Group.Props) => (
  <SelectPrimitive.Group
    data-slot="select-group"
    className={cn("scroll-my-1", className)}
    {...props}
  />
);

const SelectItem = ({
  className,
  children,
  ...props
}: SelectPrimitive.Item.Props) => (
  <SelectPrimitive.Item
    data-slot="select-item"
    className={cn(
      "rounded-control data-highlighted:bg-accent data-highlighted:text-accent-foreground relative flex cursor-default items-center gap-2 py-2 pr-8 pl-2.5 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50",
      className
    )}
    {...props}
  >
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    <SelectPrimitive.ItemIndicator className="absolute right-2.5 flex items-center">
      <CheckIcon aria-hidden className="size-4" />
    </SelectPrimitive.ItemIndicator>
  </SelectPrimitive.Item>
);

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
};
