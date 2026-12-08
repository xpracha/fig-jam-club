// Shared types for the songs module (song agenda, SONG-1 … SONG-9).

export type AgendaTab = "suggestions" | "on-setlist" | "played";

export const SUGGESTION_SORTS = ["votes", "newest", "title", "artist"] as const;
export type SuggestionSort = (typeof SUGGESTION_SORTS)[number];

export const ON_SETLIST_SORTS = ["date", "title", "artist"] as const;
export type OnSetlistSort = (typeof ON_SETLIST_SORTS)[number];

export const PLAYED_SORTS = ["recent", "title"] as const;
export type PlayedSort = (typeof PLAYED_SORTS)[number];

/** Search, genre and artist filters shared by all tabs. */
export interface AgendaFilters {
  /** Search text (the `q` URL param); "" when not searching. */
  q: string;
  genre: string | null;
  artist: string | null;
}

/** The agenda's state as kept in the URL (/songs?tab=…&sort=…). */
export type AgendaParams =
  | (AgendaFilters & { tab: "suggestions"; sort: SuggestionSort })
  | (AgendaFilters & { tab: "on-setlist"; sort: OnSetlistSort })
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
export interface ClubSong extends SongBase {
  /** The music catalog the song was found in ("deezer"); null for songs added manually (SONG-2). */
  externalSource: string | null;
  /** The song's id in that catalog; null for songs added manually. */
  externalId: string | null;
  /** Optional link for manually added songs. */
  link: string | null;
}

/** A suggested song with its suggestion, as stored. */
export interface AgendaSong extends ClubSong {
  /** Null when the author deleted their account. */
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
 * Why its author can't delete a suggestion: someone else upvoted it (SONG-1).
 * Managers and admins delete it anyway (SONG-9).
 */
export type RemoveBlock = "voted";

/** A row of the "Suggestions" tab, seen by one viewer. */
export interface SongSuggestion extends SongBase {
  /** Found in the music catalog, not added manually (SONG-2). */
  fromCatalog: boolean;
  link: string | null;
  suggestedBy: SongPerson | null;
  suggestedAt: string;
  votes: number;
  /**
   * Place by votes among all suggestions, ignoring search and filters: equal
   * votes share a place and no number is skipped (5, 5, 3 votes → 1, 1, 2).
   */
  rank: number;
  /** The viewer has upvoted it. */
  voted: boolean;
  /** The viewer suggested it. */
  own: boolean;
  /** The viewer may delete or remove it (SONG-1, SONG-9). */
  removable: boolean;
  /** What stops its author deleting it; null when nothing does. */
  removeBlock: RemoveBlock | null;
}

/** A row of the "On setlist" tab (SONG-6). */
export interface OnSetlistSong extends SongBase {
  /** The published upcoming sessions whose setlist has the song, soonest first. */
  sessions: SessionRef[];
}

/** A row of the "Played" tab (SONG-7). */
export interface PlayedSong extends SongBase {
  /** The latest session that played it. */
  lastPlayed: SessionRef;
  timesPlayed: number;
  /** Also in Suggestions or On setlist; null when it can be suggested again. */
  alsoIn: "suggestions" | "on-setlist" | null;
}

export type SongAgendaCounts = Record<AgendaTab, number>;

/**
 * Where the agenda already has a song: in Suggestions or On setlist it can't
 * be suggested; a played one can be suggested again (SONG-3, SONG-7).
 */
export type SongState =
  | { tab: "suggestions" | "on-setlist" }
  | { tab: "played"; lastPlayed: SessionRef };

/** One tab of the agenda, filtered and sorted, with the filter options. */
export type SongAgendaView =
  | { tab: "suggestions"; rows: SongSuggestion[] }
  | { tab: "on-setlist"; rows: OnSetlistSong[] }
  | { tab: "played"; rows: PlayedSong[] };

export type SongAgenda = SongAgendaView & {
  counts: SongAgendaCounts;
  /** Genres and artists of the whole tab, for the filter menus. */
  genres: string[];
  artists: string[];
};
