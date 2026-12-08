import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type { Route } from "next";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";

import { pageNumbers } from "./paginate";

type PaginationProps = {
  page: number;
  pageCount: number;
} & (
  | {
      /** Link to a page: for lists whose page is in the URL. */
      hrefFor: (page: number) => Route;
      onPageChange?: never;
    }
  | {
      /** Shows another page: for lists in local state, e.g. in a dialog. */
      onPageChange: (page: number) => void;
      hrefFor?: never;
    }
);

interface PageControlProps {
  target: number;
  label: string;
  current?: boolean;
  hrefFor?: (page: number) => Route;
  onPageChange?: (page: number) => void;
  children: ReactNode;
}

// PageControl — a link to a page, or a button showing it
const PageControl = ({
  target,
  label,
  current = false,
  hrefFor,
  onPageChange,
  children,
}: PageControlProps) => {
  const variant = current ? "default" : "outline";
  if (hrefFor) {
    return (
      <ButtonLink
        href={hrefFor(target)}
        scroll={false}
        variant={variant}
        size="sm"
        aria-label={label}
        aria-current={current ? "page" : undefined}
      >
        {children}
      </ButtonLink>
    );
  }
  return (
    <Button
      type="button"
      variant={variant}
      size="sm"
      aria-label={label}
      aria-current={current ? "page" : undefined}
      onClick={() => onPageChange?.(target)}
    >
      {children}
    </Button>
  );
};

/**
 * Previous / next, the page numbers where they fit and "Page 2 of 5".
 * Nothing is shown for a single page or an empty list.
 */
export const Pagination = ({
  page,
  pageCount,
  hrefFor,
  onPageChange,
}: PaginationProps) => {
  if (pageCount <= 1) {
    return null;
  }
  const navigation = { hrefFor, onPageChange };

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center gap-2">
      {page > 1 ? (
        <PageControl target={page - 1} label="Previous page" {...navigation}>
          <ChevronLeftIcon aria-hidden data-icon="inline-start" />
          Previous
        </PageControl>
      ) : (
        <Button type="button" variant="outline" size="sm" disabled>
          <ChevronLeftIcon aria-hidden data-icon="inline-start" />
          Previous
        </Button>
      )}
      <ul className="hidden items-center gap-1 sm:flex">
        {pageNumbers(page, pageCount).map((number, index) => (
          // A gap has no number of its own.
          // oxlint-disable-next-line react/no-array-index-key
          <li key={number ?? `gap-${index}`}>
            {number === null ? (
              <span aria-hidden className="text-muted-foreground px-1">
                …
              </span>
            ) : (
              <PageControl
                target={number}
                label={`Page ${number}`}
                current={number === page}
                {...navigation}
              >
                {number}
              </PageControl>
            )}
          </li>
        ))}
      </ul>
      <span className="text-muted-foreground px-1 text-sm">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <PageControl target={page + 1} label="Next page" {...navigation}>
          Next
          <ChevronRightIcon aria-hidden data-icon="inline-end" />
        </PageControl>
      ) : (
        <Button type="button" variant="outline" size="sm" disabled>
          Next
          <ChevronRightIcon aria-hidden data-icon="inline-end" />
        </Button>
      )}
    </nav>
  );
};
