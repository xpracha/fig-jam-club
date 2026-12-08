import { cn } from "cn";
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { sessionHref } from "@/modules/sessions/routes";

import { formatPlayedDate } from "../format";
import { songsHref } from "../routes";
import { parseAgendaParams } from "../schemas";
import type { PlayedParams, PlayedSong } from "../types";
import {
  cellClass,
  songCellClass,
  SongInfo,
  SongTable,
  SongTableEmpty,
  sortLink,
} from "./song-table";
import type { SongTableColumn } from "./song-table";
import { SuggestAgainButton } from "./suggest-again-button";

const columns = (params: PlayedParams): SongTableColumn[] => [
  {
    label: "Song",
    sorts: [
      sortLink(params, "title", "Title"),
      sortLink(params, "artist", "Artist"),
    ],
  },
  {
    label: "Genre",
    className: "hidden lg:table-cell",
    sorts: [sortLink(params, "genre", "Genre")],
  },
  { label: "Played at", className: "hidden md:table-cell" },
  {
    label: "Date",
    className: "hidden md:table-cell",
    sorts: [sortLink(params, "date", "Date")],
  },
  { label: "Times played", srOnly: true, className: "hidden md:table-cell" },
  { label: "Actions", srOnly: true },
];

const ALSO_IN_LABELS = { suggestions: "In agenda", "on-setlist": "On setlist" };

// PlayedAction — "Suggest again", or where the song already is instead (SONG-7)
const PlayedAction = ({
  song,
  canSuggest,
}: {
  song: PlayedSong;
  canSuggest: boolean;
}) => {
  if (song.alsoIn) {
    return (
      <Badge
        raised
        className="whitespace-nowrap"
        render={
          <Link
            href={songsHref(
              parseAgendaParams({ tab: song.alsoIn, q: song.title })
            )}
          />
        }
      >
        {ALSO_IN_LABELS[song.alsoIn]}
        <ArrowRightIcon aria-hidden />
      </Badge>
    );
  }
  return canSuggest ? (
    <SuggestAgainButton songId={song.id} title={song.title} />
  ) : null;
};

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
  /** The tab's sort and filters, for the sortable column headers. */
  params: PlayedParams;
  /** The viewer may suggest songs (members and up). */
  canSuggest: boolean;
  filtered: boolean;
}

// PlayedTable — songs of sessions that took place, with when and where they were played (SONG-7)
export const PlayedTable = ({
  rows,
  params,
  canSuggest,
  filtered,
}: PlayedTableProps) => {
  const tableColumns = columns(params);
  return (
    <SongTable caption="Played songs" columns={tableColumns}>
      {rows.length === 0 ? (
        <SongTableEmpty colSpan={tableColumns.length}>
          {filtered
            ? "No played songs match your search."
            : "Nothing played yet. Songs move here once their session has taken place."}
        </SongTableEmpty>
      ) : null}
      {rows.map((song) => (
        <tr key={song.id}>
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
          <td
            className={cn(cellClass, "hidden whitespace-nowrap md:table-cell")}
          >
            <time dateTime={song.lastPlayed.startsAt}>
              {formatPlayedDate(song.lastPlayed.startsAt)}
            </time>
          </td>
          <td
            className={cn(
              cellClass,
              "hidden text-right whitespace-nowrap md:table-cell"
            )}
          >
            <TimesPlayed count={song.timesPlayed} />
          </td>
          <td className={cn(cellClass, "w-px text-right")}>
            <PlayedAction song={song} canSuggest={canSuggest} />
          </td>
        </tr>
      ))}
    </SongTable>
  );
};
