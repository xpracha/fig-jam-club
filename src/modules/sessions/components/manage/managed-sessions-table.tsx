import type { Route } from "next";
import Link from "next/link";

import { SortableHead } from "@/components/data-table/sortable-head";
import { TableEmpty } from "@/components/data-table/table-states";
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
import type { ManagedSessionsFilters } from "../../schemas";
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

/** Every session for managers and admins, with links to the editor (#55). */
export const ManagedSessionsTable = ({
  result,
  filters,
  labelledBy,
}: ManagedSessionsTableProps) => (
  <div className="flex flex-col gap-4">
    <Table aria-labelledby={labelledBy}>
      <TableHeader>
        <TableRow>
          <SortableHead column="title" sort={filters.sort} dir={filters.dir}>
            Title
          </SortableHead>
          <SortableHead column="date" sort={filters.sort} dir={filters.dir}>
            Date
          </SortableHead>
          <SortableHead column="status" sort={filters.sort} dir={filters.dir}>
            Status
          </SortableHead>
          <SortableHead
            column="manager"
            sort={filters.sort}
            dir={filters.dir}
            className="hidden xl:table-cell"
          >
            Manager
          </SortableHead>
          <SortableHead
            column="songs"
            sort={filters.sort}
            dir={filters.dir}
            className="hidden xl:table-cell"
          >
            Songs
          </SortableHead>
          <SortableHead column="slots" sort={filters.sort} dir={filters.dir}>
            Slots
          </SortableHead>
          <SortableHead
            column="listeners"
            sort={filters.sort}
            dir={filters.dir}
          >
            Listeners
          </SortableHead>
          <TableHead scope="col">
            <span className="sr-only">Actions</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {result.total === 0 ? (
          <TableEmpty colSpan={8}>No sessions match these filters.</TableEmpty>
        ) : null}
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
