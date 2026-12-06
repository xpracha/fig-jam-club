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
import type { ManagedSessionsFilters } from "../../schemas";
import type { ManagedSessionsPage } from "../../types";
import { SessionStateBadge } from "../session-state-badge";

interface ManagedSessionsTableProps {
  result: ManagedSessionsPage;
  filters: ManagedSessionsFilters;
  labelledBy: string;
}

// pageHref — the same filters on another page
const pageHref = (filters: ManagedSessionsFilters, page: number): Route => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, page })) {
    // Defaults stay out of the URL.
    if (value !== "all" && value !== "" && !(key === "page" && value === 1)) {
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
            <TableHead scope="col">Title</TableHead>
            <TableHead scope="col">Date</TableHead>
            <TableHead scope="col">Status</TableHead>
            <TableHead scope="col">Manager</TableHead>
            <TableHead scope="col">Songs</TableHead>
            <TableHead scope="col">Slots filled</TableHead>
            <TableHead scope="col">Listeners</TableHead>
            <TableHead scope="col">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {result.sessions.map((session) => (
            <TableRow key={session.id}>
              <TableHead scope="row">
                <Link
                  href={sessionHref(session.id)}
                  className="focus-ring rounded-control hover:underline"
                >
                  {session.title}
                </Link>
              </TableHead>
              <TableCell className="whitespace-nowrap">
                {formatSessionDateTime(session.startsAt)}
              </TableCell>
              <TableCell>
                <SessionStateBadge state={session.status} />
              </TableCell>
              <TableCell>{session.manager ?? "—"}</TableCell>
              <TableCell>{session.songCount}</TableCell>
              <TableCell>
                {session.filledPlaces} / {session.totalPlaces}
              </TableCell>
              <TableCell>
                {session.listenerCount} / {session.listenerCapacity}
              </TableCell>
              <TableCell>
                <div className="flex gap-1">
                  <ButtonLink
                    href={sessionEditHref(session.id)}
                    variant="outline"
                    size="sm"
                    aria-label={`Edit ${session.title}`}
                  >
                    Edit
                  </ButtonLink>
                  <ButtonLink
                    href={sessionHref(session.id)}
                    variant="ghost"
                    size="sm"
                    aria-label={`View ${session.title}`}
                  >
                    View
                  </ButtonLink>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {result.pageCount > 1 ? (
        <nav aria-label="Pages" className="flex items-center gap-3 text-sm">
          {result.page > 1 ? (
            <ButtonLink
              href={pageHref(filters, result.page - 1)}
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
              href={pageHref(filters, result.page + 1)}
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
