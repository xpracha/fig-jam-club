import { cn } from "cn";
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";

import { sessionHref } from "@/modules/sessions/routes";

import { formatPlayedDate } from "../format";
import type { OnSetlistSong, SessionRef } from "../types";
import {
  cellClass,
  songCellClass,
  RowNumber,
  SongInfo,
  SongTable,
  SongTableEmpty,
} from "./song-table";
import type { SongTableColumn } from "./song-table";

const COLUMNS: SongTableColumn[] = [
  { label: "#" },
  { label: "Song" },
  { label: "Genre", className: "hidden lg:table-cell" },
  { label: "Session", className: "hidden md:table-cell" },
  { label: "Date", className: "hidden md:table-cell" },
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
  filtered: boolean;
}

// OnSetlistTable — songs on the setlists of published upcoming sessions, with
// links to them (SONG-6)
export const OnSetlistTable = ({ rows, filtered }: OnSetlistTableProps) => (
  <SongTable caption="Songs on upcoming setlists" columns={COLUMNS}>
    {rows.length === 0 ? (
      <SongTableEmpty colSpan={COLUMNS.length}>
        {filtered
          ? "No songs on setlists match your search."
          : "No upcoming setlists yet. Songs move here once their session is published."}
      </SongTableEmpty>
    ) : null}
    {rows.map((song, index) => (
      <tr key={song.id}>
        <RowNumber value={index + 1} />
        {/* A table cell, not a control; its text sits deeper inside SongInfo. */}
        {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label */}
        <td className={songCellClass}>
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
        </td>
        <td className={cn(cellClass, "hidden lg:table-cell")}>
          {song.genre ?? "—"}
        </td>
        <td className={cn(cellClass, "hidden md:table-cell")}>
          <ul className="flex flex-col gap-1">
            {song.sessions.map((session) => (
              <li key={session.id}>
                <SessionLink session={session} />
              </li>
            ))}
          </ul>
        </td>
        <td className={cn(cellClass, "hidden whitespace-nowrap md:table-cell")}>
          <ul className="flex flex-col gap-1">
            {song.sessions.map((session) => (
              <li key={session.id}>
                <SessionDate session={session} />
              </li>
            ))}
          </ul>
        </td>
      </tr>
    ))}
  </SongTable>
);
