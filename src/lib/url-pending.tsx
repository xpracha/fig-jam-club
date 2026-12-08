"use client";

import { cn } from "cn";
import { createContext, use, useMemo, useTransition } from "react";
import type { ReactNode, TransitionStartFunction } from "react";

interface UrlPending {
  isPending: boolean;
  startTransition: TransitionStartFunction;
}

/** One transition shared by the filters (useUrlParams) and the list they filter. */
export const UrlPendingContext = createContext<UrlPending | null>(null);

/**
 * Wrap a filter bar and its list: while a search or filter change is loading,
 * the list inside UrlPendingRegion is marked busy.
 */
export const UrlPendingProvider = ({ children }: { children: ReactNode }) => {
  const [isPending, startTransition] = useTransition();
  const value = useMemo(
    () => ({ isPending, startTransition }),
    [isPending, startTransition]
  );
  return <UrlPendingContext value={value}>{children}</UrlPendingContext>;
};

/** The filtered list: aria-busy and dimmed while the new results load. */
export const UrlPendingRegion = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => {
  const isPending = use(UrlPendingContext)?.isPending ?? false;
  return (
    <div
      data-slot="url-pending-region"
      aria-busy={isPending}
      data-pending={isPending ? "" : undefined}
      className={cn(
        "min-w-0 transition-opacity data-pending:opacity-60",
        className
      )}
    >
      {children}
    </div>
  );
};
