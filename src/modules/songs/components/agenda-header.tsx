import { Skeleton } from "@/components/ui/skeleton";

import type { SongState } from "../types";
import { SuggestSongDialog } from "./suggest-song-dialog";

interface AgendaHeaderProps {
  /** The viewer may suggest songs (members and up). */
  canSuggest: boolean;
  /** Loading: keeps the place of the "Suggest a song" button. */
  loading?: boolean;
  /** Where the agenda has each music catalog track, by its id (SONG-3). */
  trackStates: Record<string, SongState>;
  genres: string[];
}

// AgendaHeader — page title, intro and the "Suggest a song" action
export const AgendaHeader = ({
  canSuggest,
  loading = false,
  trackStates,
  genres,
}: AgendaHeaderProps) => (
  <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
    <div className="flex flex-col gap-2">
      <h1 className="type-heading-xl">Song agenda</h1>
      <p className="type-body text-muted-foreground">
        Suggest songs you would like to play or hear and upvote others.
        Most-voted songs are picked for setlists first.
      </p>
    </div>
    {loading ? <Skeleton className="h-10 w-40 shrink-0" /> : null}
    {canSuggest && !loading ? (
      <SuggestSongDialog trackStates={trackStates} genres={genres} />
    ) : null}
  </div>
);
