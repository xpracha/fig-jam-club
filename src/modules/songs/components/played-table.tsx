import { cn } from "cn";
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";

import { sessionHref } from "@/modules/sessions/routes";

import { formatPlayedDate } from "../format";
import type { PlayedSong } from "../types";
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
  { label: "Played at", className: "hidden md:table-cell" },
  { label: "Date", className: "hidden md:table-cell" },
  { label: "Final votes" },
  { label: "Times played", srOnly: true, className: "hidden md:table-cell" },
];

const SessionLink = ({ song }: { song: PlayedSong }) => (
  <Link
    href={sessionHref(song.lastPlayed.id)}
    className="text-primary focus-ring inline-flex items-center gap-1 rounded-sm font-semibold hover:underline"
  >
    {song.lastPlayed.title}
    <ArrowRightIcon aria-hidden className="size-3.5" />
  </Link>
);

const TimesPlayed = ({ count }: { count: number }) =>
  count > 1 ? (
    <span className="text-success font-semibold">Played {count}×</span>
  ) : null;

interface PlayedTableProps {
  rows: PlayedSong[];
  filtered: boolean;
}

// PlayedTable — songs of archived sessions with when and where they were played (SONG-7)
export const PlayedTable = ({ rows, filtered }: PlayedTableProps) => (
  <SongTable caption="Played songs" columns={COLUMNS}>
    {rows.length === 0 ? (
      <SongTableEmpty colSpan={COLUMNS.length}>
        {filtered
          ? "No played songs match your search."
          : "Nothing played yet. Songs move here once their session is archived."}
      </SongTableEmpty>
    ) : null}
    {rows.map((song, index) => (
      <tr key={song.id}>
        <RowNumber value={index + 1} />
        {/* A table cell, not a control; its text sits deeper inside SongInfo. */}
        {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label */}
        <td className={songCellClass}>
          <SongInfo song={song}>
            <span className="mt-1 flex flex-wrap gap-x-2 text-sm md:hidden">
              <SessionLink song={song} />
              <time dateTime={song.lastPlayed.startsAt}>
                {formatPlayedDate(song.lastPlayed.startsAt)}
              </time>
              <TimesPlayed count={song.timesPlayed} />
            </span>
          </SongInfo>
        </td>
        <td className={cn(cellClass, "hidden lg:table-cell")}>
          {song.genre ?? "—"}
        </td>
        <td className={cn(cellClass, "hidden md:table-cell")}>
          <SessionLink song={song} />
        </td>
        <td className={cn(cellClass, "hidden whitespace-nowrap md:table-cell")}>
          <time dateTime={song.lastPlayed.startsAt}>
            {formatPlayedDate(song.lastPlayed.startsAt)}
          </time>
        </td>
        <td className={cn(cellClass, "text-muted-foreground font-mono")}>
          {song.finalVotes}
        </td>
        <td
          className={cn(
            cellClass,
            "hidden text-right whitespace-nowrap md:table-cell"
          )}
        >
          <TimesPlayed count={song.timesPlayed} />
        </td>
      </tr>
    ))}
  </SongTable>
);
