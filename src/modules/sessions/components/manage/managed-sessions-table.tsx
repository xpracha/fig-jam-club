import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button-link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { formatSessionDateTime } from "../../format";
import {
  MANAGE_SESSIONS_HREF,
  sessionEditHref,
  sessionHref,
} from "../../routes";
import type { ManagedSessionSort, ManagedSessionsFilters } from "../../schemas";
import type { ManagedSessionsPage } from "../../types";
import { SessionStateBadge } from "../session-state-badge";

interface ManagedSessionsTableProps {
  result: ManagedSessionsPage;
  filters: ManagedSessionsFilters;
  labelledBy: string;
}

// listHref — the page with these filters; defaults stay out of the URL
const listHref = (filters: ManagedSessionsFilters): Route => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    const isDefault =
      value === "all" ||
      value === "" ||
      value === null ||
      (key === "page" && value === 1) ||
      (key === "dir" && value === "asc");
    if (!isDefault) {
      params.set(key, String(value));
    }
  }
  const query = params.toString();
  return (
    query ? `${MANAGE_SESSIONS_HREF}?${query}` : MANAGE_SESSIONS_HREF
  ) as Route;
};

interface SortableHeadProps {
  sort: ManagedSessionSort;
  filters: ManagedSessionsFilters;
  className?: string;
  children: React.ReactNode;
}

// SortableHead — a column header that sorts by the column; a second click
// reverses the order. Sorting starts again on the first page.
const SortableHead = ({
  sort,
  filters,
  className,
  children,
}: SortableHeadProps) => {
  const active = filters.sort === sort;
  const dir = active && filters.dir === "asc" ? "desc" : "asc";
  const ascending = filters.dir === "asc";
  let Icon = ArrowUpDown;
  let ariaSort: "ascending" | "descending" | undefined;
  if (active) {
    Icon = ascending ? ArrowUp : ArrowDown;
    ariaSort = ascending ? "ascending" : "descending";
  }
  return (
    <TableHead scope="col" className={className} aria-sort={ariaSort}>
      <Link
        href={listHref({ ...filters, sort, dir, page: 1 })}
        className="focus-ring rounded-control hover:text-foreground inline-flex items-center gap-1"
      >
        {children}
        <Icon aria-hidden className="size-3.5" />
      </Link>
    </TableHead>
  );
};

/** Every session for managers and admins, with links to the editor (#55). */
export const ManagedSessionsTable = ({
  result,
  filters,
  labelledBy,
}: ManagedSessionsTableProps) => {
  if (result.total === 0) {
    return (
      <div className="rounded-card edge border-border bg-muted flex flex-col items-start gap-3 p-6">
        <p>No sessions match these filters.</p>
        <ButtonLink href={MANAGE_SESSIONS_HREF} variant="outline" size="sm">
          Clear filters
        </ButtonLink>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Table aria-labelledby={labelledBy}>
        <TableHeader>
          <TableRow>
            <SortableHead sort="title" filters={filters}>
              Title
            </SortableHead>
            <SortableHead sort="date" filters={filters}>
              Date
            </SortableHead>
            <SortableHead sort="status" filters={filters}>
              Status
            </SortableHead>
            <SortableHead
              sort="manager"
              filters={filters}
              className="hidden xl:table-cell"
            >
              Manager
            </SortableHead>
            <SortableHead
              sort="songs"
              filters={filters}
              className="hidden xl:table-cell"
            >
              Songs
            </SortableHead>
            <SortableHead sort="slots" filters={filters}>
              Slots
            </SortableHead>
            <SortableHead sort="listeners" filters={filters}>
              Listeners
            </SortableHead>
            <TableHead scope="col">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {result.sessions.map((session) => (
            <TableRow key={session.id}>
              <TableHead scope="row" className="min-w-40 whitespace-normal">
                <Link
                  href={sessionHref(session.id)}
                  className="focus-ring rounded-control hover:underline"
                >
                  {session.title}
                </Link>
              </TableHead>
              <TableCell>{formatSessionDateTime(session.startsAt)}</TableCell>
              <TableCell>
                <SessionStateBadge state={session.status} />
              </TableCell>
              <TableCell className="hidden whitespace-normal xl:table-cell">
                {session.manager ?? "—"}
              </TableCell>
              <TableCell className="hidden xl:table-cell">
                {session.songCount}
              </TableCell>
              <TableCell>
                {session.filledPlaces} / {session.totalPlaces}
              </TableCell>
              <TableCell>
                {session.listenerCount} / {session.listenerCapacity}
              </TableCell>
              <TableCell>
                <ButtonLink
                  href={sessionEditHref(session.id)}
                  variant="outline"
                  size="sm"
                  aria-label={`Edit ${session.title}`}
                >
                  Edit
                </ButtonLink>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {result.pageCount > 1 ? (
        <nav aria-label="Pages" className="flex items-center gap-3 text-sm">
          {result.page > 1 ? (
            <ButtonLink
              href={listHref({ ...filters, page: result.page - 1 })}
              variant="outline"
              size="sm"
            >
              Previous
            </ButtonLink>
          ) : null}
          <span>
            Page {result.page} of {result.pageCount}
          </span>
          {result.page < result.pageCount ? (
            <ButtonLink
              href={listHref({ ...filters, page: result.page + 1 })}
              variant="outline"
              size="sm"
            >
              Next
            </ButtonLink>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
};
