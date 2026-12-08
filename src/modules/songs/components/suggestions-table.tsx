import { cn } from "cn";

import { formatPersonName, formatSuggestedAt } from "../format";
import type { SongSuggestion, SuggestionParams } from "../types";
import {
  cellClass,
  songCellClass,
  RowNumber,
  SongInfo,
  SongTable,
  SongTableEmpty,
  sortLink,
} from "./song-table";
import type { SongTableColumn } from "./song-table";
import { SongVoteButton } from "./song-vote-button";
import { DeleteSuggestionButton, SuggestionMenu } from "./suggestion-actions";

const columns = (params: SuggestionParams): SongTableColumn[] => [
  { label: "#" },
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
  {
    // Sorts by when, not by whom: the cell reads "Lucie P. · Oct 20".
    label: "Suggested",
    className: "hidden lg:table-cell",
    sorts: [sortLink(params, "suggested", "Suggested")],
  },
  { label: "Votes", sorts: [sortLink(params, "votes", "Votes")] },
  { label: "Actions", srOnly: true },
];

// SuggestionDetails — "Artist · Album", or "Artist · added manually · link" (SONG-2)
const SuggestionDetails = ({ song }: { song: SongSuggestion }) => {
  if (song.fromCatalog) {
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
      {song.suggestedBy ? formatPersonName(song.suggestedBy) : "Former member"}{" "}
      · {date}
    </span>
  );
};

interface SuggestionsTableProps {
  rows: SongSuggestion[];
  /** The tab's sort and filters, for the sortable column headers. */
  params: SuggestionParams;
  now: Date;
  /** The viewer may vote (members and up). */
  canVote: boolean;
  /** The viewer may manage every suggestion (managers and admins). */
  canManage: boolean;
  /** Search or filters are applied: changes the empty message. */
  filtered: boolean;
}

// SuggestionsTable — the song agenda's suggestions with votes (SONG-4, SONG-5)
export const SuggestionsTable = ({
  rows,
  params,
  now,
  canVote,
  canManage,
  filtered,
}: SuggestionsTableProps) => {
  const tableColumns = columns(params);
  return (
    <SongTable caption="Song suggestions" columns={tableColumns}>
      {rows.length === 0 ? (
        <SongTableEmpty colSpan={tableColumns.length}>
          {filtered
            ? "No suggestions match your search."
            : "No suggestions yet. Suggest the first song!"}
        </SongTableEmpty>
      ) : null}
      {rows.map((song) => (
        <tr key={song.id}>
          <RowNumber value={song.rank} />
          <td className={songCellClass}>
            <SongInfo song={song} details={<SuggestionDetails song={song} />} />
          </td>
          <td className={cn(cellClass, "hidden lg:table-cell")}>
            {song.genre ?? "—"}
          </td>
          <td
            className={cn(cellClass, "hidden whitespace-nowrap lg:table-cell")}
          >
            <SuggestedBy song={song} now={now} />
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
                />
              ) : null}
              {canManage ? (
                <SuggestionMenu
                  songId={song.id}
                  title={song.title}
                  removable={song.removable}
                />
              ) : null}
            </div>
          </td>
        </tr>
      ))}
    </SongTable>
  );
};
