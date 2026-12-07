// Shared types for the songs module (song agenda, SONG-1 … SONG-9).

export type AgendaTab = "suggestions" | "played";

export const SUGGESTION_SORTS = ["votes", "newest", "title", "artist"] as const;
export type SuggestionSort = (typeof SUGGESTION_SORTS)[number];

export const PLAYED_SORTS = ["recent", "votes", "title"] as const;
export type PlayedSort = (typeof PLAYED_SORTS)[number];

/** Search, genre and artist filters shared by both tabs. */
export interface AgendaFilters {
  /** Search text (the `q` URL param); "" when not searching. */
  q: string;
  genre: string | null;
  artist: string | null;
}

/** The agenda's state as kept in the URL (/songs?tab=…&sort=…). */
export type AgendaParams =
  | (AgendaFilters & {
      tab: "suggestions";
      sort: SuggestionSort;
      hideOnSetlist: boolean;
    })
  | (AgendaFilters & { tab: "played"; sort: PlayedSort });

export interface SongPerson {
  id: string;
  name: string;
  surname: string;
}

/** What every song row shows: title, artist, cover, genre. */
export interface SongBase {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  genre: string | null;
  coverUrl: string | null;
}

/** A song in the club's catalogue, as stored. */
export interface AgendaSong extends SongBase {
  /** The music catalog the song was found in ("deezer"); null for songs added manually (SONG-2). */
  externalSource: string | null;
  /** The song's id in that catalog; null for songs added manually. */
  externalId: string | null;
  /** Optional link for manually added songs. */
  link: string | null;
  /** Null when a manager put the song straight on a setlist. */
  suggestedBy: SongPerson | null;
  /** ISO date-time of the suggestion. */
  suggestedAt: string;
  voterIds: string[];
}

/** The session a song is linked to. */
export interface SessionRef {
  id: string;
  title: string;
  /** ISO date-time of the start. */
  startsAt: string;
}

/**
 * Why a suggestion can't be deleted, whoever looks at it: it is on an upcoming
 * setlist, or someone other than its author upvoted it (SONG-1).
 */
export type RemoveBlock = "onSetlist" | "voted";

/** A row of the "Suggestions" tab, seen by one viewer. */
export interface SongSuggestion extends SongBase {
  /** Found in the music catalog, not added manually (SONG-2). */
  fromCatalog: boolean;
  link: string | null;
  suggestedBy: SongPerson | null;
  suggestedAt: string;
  votes: number;
  /** The viewer has upvoted it. */
  voted: boolean;
  /** The viewer suggested it. */
  own: boolean;
  /** The viewer may delete or remove it (SONG-1, SONG-9). */
  removable: boolean;
  /** What stops deleting it; null when nothing does. */
  removeBlock: RemoveBlock | null;
  /** The upcoming session whose setlist has the song (SONG-6). */
  onSetlist: SessionRef | null;
}

/** A row of the "Played" tab (SONG-7). */
export interface PlayedSong extends SongBase {
  /** The latest finished session that played it. */
  lastPlayed: SessionRef;
  timesPlayed: number;
  finalVotes: number;
}

export interface SongAgendaCounts {
  suggestions: number;
  played: number;
}

/** One tab of the agenda, filtered and sorted, with the filter options. */
export type SongAgendaView =
  | { tab: "suggestions"; rows: SongSuggestion[] }
  | { tab: "played"; rows: PlayedSong[] };

export type SongAgenda = SongAgendaView & {
  counts: SongAgendaCounts;
  /** Genres and artists of the whole tab, for the filter menus. */
  genres: string[];
  artists: string[];
};
