import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";

import { TableEmpty } from "@/components/data-table/table-states";
import { TableCell, TableRow } from "@/components/ui/table";
import { sessionHref } from "@/modules/sessions/routes";

import { formatPlayedDate } from "../format";
import type { OnSetlistParams, OnSetlistSong, SessionRef } from "../types";
import { SongInfo, SongTable, sortLink } from "./song-table";
import type { SongTableColumn } from "./song-table";

const columns = (params: OnSetlistParams): SongTableColumn[] => [
  {
    label: "Song",
    sorts: [
      sortLink(params, "title", "Title"),
      sortLink(params, "artist", "Artist"),
    ],
  },
  {
    label: "Genre",
    hide: "lg",
    sorts: [sortLink(params, "genre", "Genre")],
  },
  { label: "Session", hide: "md" },
  {
    label: "Date",
    hide: "md",
    sorts: [sortLink(params, "date", "Date")],
  },
];

const SessionLink = ({ session }: { session: SessionRef }) => (
  <Link
    href={sessionHref(session.id)}
    className="text-primary focus-ring inline-flex items-center gap-1 rounded-sm font-semibold hover:underline"
  >
    {session.title}
    <ArrowRightIcon aria-hidden className="size-3.5" />
  </Link>
);

const SessionDate = ({ session }: { session: SessionRef }) => (
  <time dateTime={session.startsAt}>{formatPlayedDate(session.startsAt)}</time>
);

interface OnSetlistTableProps {
  rows: OnSetlistSong[];
  /** The tab's sort and filters, for the sortable column headers. */
  params: OnSetlistParams;
  filtered: boolean;
}

// OnSetlistTable — songs on the setlists of published upcoming sessions, with
// links to them (SONG-6)
export const OnSetlistTable = ({
  rows,
  params,
  filtered,
}: OnSetlistTableProps) => {
  const tableColumns = columns(params);
  return (
    <SongTable
      caption="Songs on upcoming setlists"
      columns={tableColumns}
      params={params}
    >
      {rows.length === 0 ? (
        <TableEmpty colSpan={tableColumns.length}>
          {filtered
            ? "No songs on setlists match your search."
            : "No upcoming setlists yet. Songs move here once their session is published."}
        </TableEmpty>
      ) : null}
      {rows.map((song) => (
        <TableRow key={song.id}>
          {/* A table cell, not a control; its text sits deeper inside SongInfo. */}
          {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label */}
          <TableCell className="whitespace-normal max-md:w-full max-md:max-w-0">
            <SongInfo song={song}>
              <ul className="mt-1 flex flex-col gap-0.5 text-sm md:hidden">
                {song.sessions.map((session) => (
                  <li key={session.id} className="flex flex-wrap gap-x-2">
                    <SessionLink session={session} />
                    <SessionDate session={session} />
                  </li>
                ))}
              </ul>
            </SongInfo>
          </TableCell>
          <TableCell className="hidden lg:table-cell">
            {song.genre ?? "—"}
          </TableCell>
          <TableCell className="hidden whitespace-normal md:table-cell">
            <ul className="flex flex-col gap-1">
              {song.sessions.map((session) => (
                <li key={session.id}>
                  <SessionLink session={session} />
                </li>
              ))}
            </ul>
          </TableCell>
          <TableCell className="hidden whitespace-nowrap md:table-cell">
            <ul className="flex flex-col gap-1">
              {song.sessions.map((session) => (
                <li key={session.id}>
                  <SessionDate session={session} />
                </li>
              ))}
            </ul>
          </TableCell>
        </TableRow>
      ))}
    </SongTable>
  );
};
