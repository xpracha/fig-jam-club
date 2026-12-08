import Link from "next/link";

import { SortableHead } from "@/components/data-table/sortable-head";
import {
  TableEmpty,
  TableSkeleton,
} from "@/components/data-table/table-states";
import { UrlPagination } from "@/components/pagination/url-pagination";
import { ButtonLink } from "@/components/ui/button-link";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { formatSessionDateTime } from "../../format";
import { sessionEditHref, sessionHref } from "../../routes";
import type { ManagedSessionsFilters } from "../../schemas";
import type { ManagedSessionsPage } from "../../types";
import { SessionStatusBadge } from "../session-status-badge";

interface ManagedSessionsTableProps {
  result: ManagedSessionsPage;
  filters: ManagedSessionsFilters;
  labelledBy: string;
}

/**
 * Every session for managers and admins, with links to the editor (#55).
 * Goes last in a Card: the table runs edge to edge, the pagination is the
 * card's footer.
 */
export const ManagedSessionsTable = ({
  result,
  filters,
  labelledBy,
}: ManagedSessionsTableProps) => (
  <>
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
              <SessionStatusBadge
                status={session.status}
                variant="long"
                raised
              />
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
      <CardFooter className="justify-center">
        <UrlPagination page={result.page} pageCount={result.pageCount} />
      </CardFooter>
    ) : null}
  </>
);

/** Placeholder heading, card, filter bar and rows while the managed sessions load. */
export const ManagedSessionsSkeleton = () => (
  <>
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="type-heading-xl">Sessions</h1>
      <Skeleton className="h-10 w-36" />
    </div>
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>All sessions</h2>
        </CardTitle>
        <Skeleton className="h-5 w-24" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-11 w-full" />
      </CardContent>
      <TableSkeleton
        columns={["Title", "Date", "Status", "Slots", "Listeners", ""]}
      />
    </Card>
  </>
);
