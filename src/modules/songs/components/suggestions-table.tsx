import { cn } from "cn";

import { formatPersonName, formatSuggestedAt } from "../format";
import type { SongSuggestion } from "../types";
import { SongStatus } from "./song-status";
import {
  cellClass,
  songCellClass,
  RowNumber,
  SongInfo,
  SongTable,
  SongTableEmpty,
} from "./song-table";
import type { SongTableColumn } from "./song-table";
import { SongVoteButton } from "./song-vote-button";
import { DeleteSuggestionButton, SuggestionMenu } from "./suggestion-actions";

const COLUMNS: SongTableColumn[] = [
  { label: "#" },
  { label: "Song" },
  { label: "Genre", className: "hidden lg:table-cell" },
  { label: "Suggested by", className: "hidden lg:table-cell" },
  { label: "Status", className: "hidden md:table-cell" },
  { label: "Votes" },
  { label: "Actions", srOnly: true },
];

// SuggestionDetails — "Artist · Album", or "Artist · added manually · link" (SONG-2)
const SuggestionDetails = ({ song }: { song: SongSuggestion }) => {
  if (song.fromDeezer) {
    return [song.artist, song.album]
      .filter((part) => part !== null)
      .join(" · ");
  }
  return (
    <>
      {song.artist} · added manually
      {song.link ? (
        <>
          {" · "}
          <a
            href={song.link}
            target="_blank"
            rel="noreferrer"
            className="text-primary focus-ring rounded-sm hover:underline"
          >
            link<span className="sr-only"> to {song.title}</span>
          </a>
        </>
      ) : null}
    </>
  );
};

// SuggestedBy — "Lucie P. · Oct 20", or "You · today" for the viewer's own
const SuggestedBy = ({ song, now }: { song: SongSuggestion; now: Date }) => {
  const date = formatSuggestedAt(song.suggestedAt, now);
  if (song.own) {
    return <span className="text-primary">You · {date}</span>;
  }
  return (
    <span className="text-muted-foreground">
      {song.suggestedBy ? formatPersonName(song.suggestedBy) : "Setlist pick"} ·{" "}
      {date}
    </span>
  );
};

interface SuggestionsTableProps {
  rows: SongSuggestion[];
  now: Date;
  /** The viewer may vote (members and up). */
  canVote: boolean;
  /** The viewer may manage every suggestion (managers and admins). */
  canManage: boolean;
  /** Search or filters are applied: changes the empty message. */
  filtered: boolean;
}

// SuggestionsTable — the song agenda's suggestions with votes (SONG-4 … SONG-6)
export const SuggestionsTable = ({
  rows,
  now,
  canVote,
  canManage,
  filtered,
}: SuggestionsTableProps) => (
  <SongTable caption="Song suggestions" columns={COLUMNS}>
    {rows.length === 0 ? (
      <SongTableEmpty colSpan={COLUMNS.length}>
        {filtered
          ? "No suggestions match your search."
          : "No suggestions yet. Suggest the first song!"}
      </SongTableEmpty>
    ) : null}
    {rows.map((song, index) => (
      <tr key={song.id}>
        <RowNumber value={index + 1} />
        <td className={songCellClass}>
          <SongInfo song={song} details={<SuggestionDetails song={song} />}>
            {song.onSetlist || !song.fromDeezer ? (
              <span className="mt-1 md:hidden">
                <SongStatus song={song} />
              </span>
            ) : null}
          </SongInfo>
        </td>
        <td className={cn(cellClass, "hidden lg:table-cell")}>
          {song.genre ?? "—"}
        </td>
        <td className={cn(cellClass, "hidden whitespace-nowrap lg:table-cell")}>
          <SuggestedBy song={song} now={now} />
        </td>
        <td className={cn(cellClass, "hidden md:table-cell")}>
          <SongStatus song={song} />
        </td>
        <td className={cellClass}>
          <SongVoteButton
            songId={song.id}
            title={song.title}
            votes={song.votes}
            voted={song.voted}
            disabled={!canVote}
          />
        </td>
        <td className={cn(cellClass, "w-px")}>
          <div className="flex flex-col items-end gap-1 md:flex-row md:items-center md:justify-end">
            {song.own && canVote ? (
              <DeleteSuggestionButton
                songId={song.id}
                title={song.title}
                block={song.removable ? null : song.removeBlock}
                onSetlist={song.removeBlock === "onSetlist"}
              />
            ) : null}
            {canManage ? (
              <SuggestionMenu
                songId={song.id}
                title={song.title}
                removable={song.removable}
                onSetlist={song.removeBlock === "onSetlist"}
              />
            ) : null}
          </div>
        </td>
      </tr>
    ))}
  </SongTable>
);
