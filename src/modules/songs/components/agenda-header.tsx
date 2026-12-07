import { SuggestSongDialog } from "./suggest-song-dialog";

interface AgendaHeaderProps {
  /** The viewer may suggest songs (members and up). */
  canSuggest: boolean;
  /** Ids of the music catalog tracks already in the catalogue (SONG-3). */
  catalogTrackIds: string[];
  genres: string[];
}

// AgendaHeader — page title, intro and the "Suggest a song" action
export const AgendaHeader = ({
  canSuggest,
  catalogTrackIds,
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
    {canSuggest ? (
      <SuggestSongDialog catalogTrackIds={catalogTrackIds} genres={genres} />
    ) : null}
  </div>
);
