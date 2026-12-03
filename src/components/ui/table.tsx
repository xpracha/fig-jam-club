import { cn } from "cn";
import type * as React from "react";

const Table = ({ className, ...props }: React.ComponentProps<"table">) => {
  const labelledBy = props["aria-labelledby"];
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable region must be keyboard-reachable
    <div
      data-slot="table-container"
      role={labelledBy ? "region" : undefined}
      aria-labelledby={labelledBy}
      tabIndex={labelledBy ? 0 : undefined}
      className="focus-ring relative w-full overflow-x-auto"
    >
      <table
        data-slot="table"
        className={cn(
          "w-full caption-bottom border-separate border-spacing-0 text-sm",
          className
        )}
        {...props}
      />
    </div>
  );
};

const TableHeader = ({
  className,
  ...props
}: React.ComponentProps<"thead">) => (
  <thead
    data-slot="table-header"
    className={cn("bg-muted", className)}
    {...props}
  />
);

const TableBody = ({ className, ...props }: React.ComponentProps<"tbody">) => (
  <tbody data-slot="table-body" className={className} {...props} />
);

const TableFooter = ({
  className,
  ...props
}: React.ComponentProps<"tfoot">) => (
  <tfoot
    data-slot="table-footer"
    className={cn("bg-muted font-medium", className)}
    {...props}
  />
);

const TableRow = ({ className, ...props }: React.ComponentProps<"tr">) => (
  <tr
    data-slot="table-row"
    className={cn(
      "data-[state=selected]:bg-muted data-[state=inactive]:opacity-70",
      className
    )}
    {...props}
  />
);

const TableHead = ({ className, ...props }: React.ComponentProps<"th">) => (
  <th
    data-slot="table-head"
    className={cn(
      "border-border border-t-(length:--border-w) px-4 text-left align-middle whitespace-nowrap",
      "[thead_&]:text-muted-foreground [thead_&]:h-10 [thead_&]:text-xs [thead_&]:font-semibold [thead_&]:tracking-wide [thead_&]:uppercase",
      "[tbody_&]:font-heading [tbody_&]:py-3 [tbody_&]:font-bold",
      className
    )}
    {...props}
  />
);

const TableCell = ({ className, ...props }: React.ComponentProps<"td">) => (
  <td
    data-slot="table-cell"
    className={cn(
      "border-border text-muted-foreground border-t-(length:--border-w) px-4 py-3 align-middle whitespace-nowrap",
      className
    )}
    {...props}
  />
);

const TableCaption = ({
  className,
  ...props
}: React.ComponentProps<"caption">) => (
  <caption
    data-slot="table-caption"
    className={cn("text-muted-foreground mt-4 text-sm", className)}
    {...props}
  />
);

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};
