import { cn } from "cn";
import type { ReactNode } from "react";

// Page-local layout helpers (not part of the design system).

export const Group = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-10">
    <h2 className="type-heading-xl border-border border-b-(length:--border-w) pb-3">
      {title}
    </h2>
    {children}
  </section>
);

export const Section = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <section className="flex min-w-0 flex-col gap-5">
    <h3 className="type-heading-lg">{title}</h3>
    {children}
  </section>
);

export const Row = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="flex flex-col gap-2">
    <span className="text-muted-foreground font-mono text-xs uppercase">
      {label}
    </span>
    <div className="flex flex-wrap items-center gap-3">{children}</div>
  </div>
);

export const Labeled = ({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) => (
  <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
    <span className="text-muted-foreground font-mono text-xs uppercase">
      {label}
    </span>
    {children}
  </div>
);

export const TypeSample = ({
  name,
  children,
}: {
  name: string;
  children: ReactNode;
}) => (
  <div className="border-border/30 flex flex-col gap-1 border-b-(length:--border-w) border-dashed pb-3 sm:flex-row sm:items-baseline sm:gap-6">
    <span className="text-muted-foreground w-36 shrink-0 font-mono text-xs">
      {name}
    </span>
    <div className="min-w-0">{children}</div>
  </div>
);
