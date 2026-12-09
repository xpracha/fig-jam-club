"use client";

import { cn } from "cn";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { TableHead } from "@/components/ui/table";
import { useUrlParams } from "@/lib/use-url-params";

import { ARIA_SORT, ariaSort } from "./sort";
import type { SortDir } from "./sort";

const ICONS = { asc: ArrowUp, desc: ArrowDown };

export interface SortLinkProps {
  /** The value of `?sort=` for this column. */
  column: string;
  /** The current sort of the table; null when it uses its default order. */
  sort: string | null;
  dir: SortDir;
  /** The direction of the first click, e.g. "desc" for votes. */
  firstDir?: SortDir;
  children: ReactNode;
}

/**
 * Sorts the table by the column; when it is sorted by it already, reverses
 * the order. Sorting starts again on the first page; filters and search stay.
 * It navigates through useUrlParams, so inside a UrlPendingProvider the list
 * dims while the sorted rows load.
 */
export const SortLink = ({
  column,
  sort,
  dir,
  firstDir = "asc",
  children,
}: SortLinkProps) => {
  const { hrefFor, setParams } = useUrlParams();
  const active = sort === column;
  const reversed = dir === "asc" ? "desc" : "asc";
  const Icon = active ? ICONS[dir] : ArrowUpDown;
  const updates = {
    sort: column,
    dir: active ? reversed : firstDir,
    page: null,
  };

  return (
    <Link
      href={hrefFor(updates)}
      replace
      scroll={false}
      onNavigate={(event) => {
        event.preventDefault();
        setParams(updates);
      }}
      className={cn(
        "focus-ring rounded-control hover:text-foreground inline-flex items-center gap-1",
        active && "text-foreground"
      )}
    >
      {children}
      {active ? (
        <span className="sr-only">, sorted {ARIA_SORT[dir]}</span>
      ) : null}
      <Icon aria-hidden className="size-3.5" />
    </Link>
  );
};

interface SortableHeadProps extends SortLinkProps {
  className?: string;
}

/** A column header that sorts the table by the column (see SortLink). */
export const SortableHead = ({ className, ...link }: SortableHeadProps) => (
  <TableHead
    scope="col"
    aria-sort={ariaSort([link.column], link.sort, link.dir)}
    className={className}
  >
    <SortLink {...link} />
  </TableHead>
);
