import type {
  SessionState,
  SetlistSongSession,
} from "@/modules/sessions/types";
import { canManageSongs, canVote } from "@/modules/users/permissions";
import type { CurrentUser } from "@/modules/users/types";

import type {
  AgendaFilters,
  AgendaSong,
  ClubSong,
  OnSetlistSong,
  OnSetlistSort,
  PlayedSong,
  PlayedSort,
  SessionRef,
  SongBase,
  SongSuggestion,
  SortDir,
  SuggestionSort,
} from "../types";

/** Published sessions: members see them and sign up (section 4). */
const PUBLISHED: ReadonlySet<SessionState> = new Set([
  "SIGNUPS_OPEN",
  "SIGNUPS_CLOSED",
  "FINISHED",
]);

type SessionTime = Pick<SetlistSongSession, "status" | "startsAt">;

const startTime = (session: { startsAt: string }) =>
  new Date(session.startsAt).getTime();

// tookPlace — a published session whose start time has passed, whether or not
// the manager marked it finished; a draft or cancelled one plays nothing (SONG-7)
export const tookPlace = (session: SessionTime, now: Date): boolean =>
  PUBLISHED.has(session.status) && startTime(session) < now.getTime();

// isUpcoming — a published session that hasn't started yet (SONG-6)
export const isUpcoming = (session: SessionTime, now: Date): boolean =>
  (session.status === "SIGNUPS_OPEN" || session.status === "SIGNUPS_CLOSED") &&
  startTime(session) >= now.getTime();

const toRef = ({
  sessionId,
  title,
  startsAt,
}: SetlistSongSession): SessionRef => ({ id: sessionId, title, startsAt });

const toBase = ({
  id,
  title,
  artist,
  album,
  genre,
  coverUrl,
}: SongBase): SongBase => ({ id, title, artist, album, genre, coverUrl });

/** The sessions whose setlist has one song, each list soonest first. */
interface SongSessions {
  /** Published and not started yet (SONG-6). */
  upcoming: SetlistSongSession[];
  /** Taken place (SONG-7). */
  played: SetlistSongSession[];
}

// findSongSessions — the upcoming sessions with the song and those that played it
export const findSongSessions = (
  songId: string,
  setlistSongs: SetlistSongSession[],
  now: Date
): SongSessions => {
  const withSong = setlistSongs
    .filter((row) => row.songId === songId)
    .toSorted((a, b) => startTime(a) - startTime(b));
  return {
    upcoming: withSong.filter((row) => isUpcoming(row, now)),
    played: withSong.filter((row) => tookPlace(row, now)),
  };
};

// isRemovable — whether the viewer may delete the suggestion: admins and
// managers any (SONG-9), authors their own until someone else upvotes it
// (SONG-1). The author's own upvote doesn't count: `every` is true for no
// votes or only the author's. A suggestion is never on a published setlist,
// and deleting it leaves a draft's setlist as it is.
const isRemovable = (song: AgendaSong, viewer: CurrentUser | undefined) => {
  if (canManageSongs(viewer?.role)) {
    return true;
  }
  const own = viewer !== undefined && song.suggestedBy?.id === viewer.id;
  return own && canVote(viewer?.role) && !isVotedByOthers(song);
};

const isVotedByOthers = (song: AgendaSong) =>
  !song.voterIds.every((id) => id === song.suggestedBy?.id);

// denseRank — the place of a vote count among the given ones, most first;
// equal counts share a place and no number is skipped (5, 5, 3 → 1, 1, 2)
export const denseRank = (counts: number[]) => {
  const distinct = [...new Set(counts)].toSorted((a, b) => b - a);
  return (count: number) => distinct.indexOf(count) + 1;
};

// toSuggestion — a suggestion as a "Suggestions" row for the viewer
const toSuggestion = (
  song: AgendaSong,
  viewer: CurrentUser | undefined,
  rank: number
): SongSuggestion => ({
  ...toBase(song),
  fromCatalog: song.externalId !== null,
  link: song.link,
  suggestedBy: song.suggestedBy,
  suggestedAt: song.suggestedAt,
  votes: song.voterIds.length,
  rank,
  voted: viewer !== undefined && song.voterIds.includes(viewer.id),
  own: viewer !== undefined && song.suggestedBy?.id === viewer.id,
  removable: isRemovable(song, viewer),
  removeBlock: isVotedByOthers(song) ? "voted" : null,
});

/** What the agenda is built from. */
export interface AgendaData {
  /** Every suggestion with its song. */
  suggestions: AgendaSong[];
  /** Every song on the setlist of a session that isn't cancelled. */
  songs: ClubSong[];
  /** Their sessions, as `getSetlistSongSessions` returns them. */
  setlistSongs: SetlistSongSession[];
}

export interface Agenda {
  suggestions: SongSuggestion[];
  onSetlist: OnSetlistSong[];
  played: PlayedSong[];
}

/**
 * Splits the songs into the three agenda tabs. Suggestions are the stored
 * suggestions; "On setlist" and "Played" follow from the setlists and the
 * session dates, whether or not a song was ever suggested (SONG-6, SONG-7).
 * A song can be in "Played" and in one of the others at the same time.
 */
export const toAgenda = (
  { suggestions, songs, setlistSongs }: AgendaData,
  viewer: CurrentUser | undefined,
  now: Date
): Agenda => {
  const suggested = new Set(suggestions.map((song) => song.id));
  // Ranked among all suggestions, so search and filters keep the numbers.
  const rankOf = denseRank(suggestions.map((song) => song.voterIds.length));
  // Each song's sessions, looked up once for both tabs.
  const withSessions = songs.map((song) => ({
    song,
    ...findSongSessions(song.id, setlistSongs, now),
  }));
  return {
    suggestions: suggestions.map((song) =>
      toSuggestion(song, viewer, rankOf(song.voterIds.length))
    ),
    onSetlist: withSessions.flatMap(({ song, upcoming }) =>
      upcoming.length > 0
        ? [{ ...toBase(song), sessions: upcoming.map(toRef) }]
        : []
    ),
    played: withSessions.flatMap(({ song, upcoming, played }) => {
      const lastPlayed = played.at(-1);
      if (!lastPlayed) {
        return [];
      }
      let alsoIn: PlayedSong["alsoIn"] = null;
      if (suggested.has(song.id)) {
        alsoIn = "suggestions";
      } else if (upcoming.length > 0) {
        alsoIn = "on-setlist";
      }
      return [
        {
          ...toBase(song),
          lastPlayed: toRef(lastPlayed),
          timesPlayed: played.length,
          alsoIn,
        },
      ];
    }),
  };
};

// Case- and accent-insensitive, so "tomas" finds "Tomáš".
const normalize = (text: string): string =>
  text
    .normalize("NFD")
    .replaceAll(/\p{Diacritic}/gu, "")
    .toLowerCase();

// filterSongs — rows matching the search text, genre and artist
export const filterSongs = <T extends SongBase>(
  rows: T[],
  { q, genre, artist }: AgendaFilters
): T[] => {
  const query = normalize(q.trim());
  return rows.filter(
    (row) =>
      (genre === null || row.genre === genre) &&
      (artist === null || row.artist === artist) &&
      (query === "" ||
        [row.title, row.artist, row.album ?? ""].some((text) =>
          normalize(text).includes(query)
        ))
  );
};

/** What tells two songs apart when looking for a duplicate. */
export interface SongIdentity {
  externalSource: string | null;
  externalId: string | null;
  title: string;
  artist: string;
}

const identityKey = ({ title, artist }: SongIdentity) =>
  `${normalize(title.trim())}
${normalize(artist.trim())}`;

// findDuplicate — the club song a new suggestion would repeat (SONG-3):
// the same track of the same music catalog, or the same title and artist
// ignoring case and accents
export const findDuplicate = <T extends SongIdentity>(
  songs: T[],
  candidate: SongIdentity
): T | undefined =>
  songs.find(
    (song) =>
      (candidate.externalId !== null &&
        song.externalSource === candidate.externalSource &&
        song.externalId === candidate.externalId) ||
      identityKey(song) === identityKey(candidate)
  );

const byTitle = (a: SongBase, b: SongBase) => a.title.localeCompare(b.title);
// A row always has a session; the fallback only satisfies the type.
const nextStart = (song: OnSetlistSong) =>
  song.sessions[0] ? startTime(song.sessions[0]) : Infinity;
const byArtist = (a: SongBase, b: SongBase) => a.artist.localeCompare(b.artist);
// Songs without a genre come first, like an empty text.
const byGenre = (a: SongBase, b: SongBase) =>
  (a.genre ?? "").localeCompare(b.genre ?? "");

const SUGGESTION_ORDER: Record<
  SuggestionSort,
  (a: SongSuggestion, b: SongSuggestion) => number
> = {
  votes: (a, b) => a.votes - b.votes,
  suggested: (a, b) =>
    new Date(a.suggestedAt).getTime() - new Date(b.suggestedAt).getTime(),
  title: byTitle,
  artist: byArtist,
  genre: byGenre,
};

const ON_SETLIST_ORDER: Record<
  OnSetlistSort,
  (a: OnSetlistSong, b: OnSetlistSong) => number
> = {
  date: (a, b) => nextStart(a) - nextStart(b),
  title: byTitle,
  artist: byArtist,
  genre: byGenre,
};

const PLAYED_ORDER: Record<
  PlayedSort,
  (a: PlayedSong, b: PlayedSong) => number
> = {
  date: (a, b) => startTime(a.lastPlayed) - startTime(b.lastPlayed),
  title: byTitle,
  artist: byArtist,
  genre: byGenre,
};

// sortRows — rows in the order of `compare` (ascending) or reversed; ties
// always by title A → Z
const sortRows = <T extends SongBase>(
  rows: T[],
  compare: (a: T, b: T) => number,
  dir: SortDir
): T[] => {
  const sign = dir === "asc" ? 1 : -1;
  return rows.toSorted((a, b) => sign * compare(a, b) || byTitle(a, b));
};

// sortSuggestions — suggestions in the chosen order (most votes by default, SONG-5)
export const sortSuggestions = (
  rows: SongSuggestion[],
  sort: SuggestionSort,
  dir: SortDir
): SongSuggestion[] => sortRows(rows, SUGGESTION_ORDER[sort], dir);

// sortOnSetlist — songs on upcoming setlists in the chosen order (soonest first by default)
export const sortOnSetlist = (
  rows: OnSetlistSong[],
  sort: OnSetlistSort,
  dir: SortDir
): OnSetlistSong[] => sortRows(rows, ON_SETLIST_ORDER[sort], dir);

// sortPlayed — played songs in the chosen order (latest first by default)
export const sortPlayed = (
  rows: PlayedSong[],
  sort: PlayedSort,
  dir: SortDir
): PlayedSong[] => sortRows(rows, PLAYED_ORDER[sort], dir);

// listValues — distinct, sorted values of a field, for a filter menu
export const listValues = <T extends SongBase>(
  rows: T[],
  field: "genre" | "artist"
): string[] =>
  [
    ...new Set(rows.map((row) => row[field]).filter((value) => value !== null)),
  ].toSorted((a, b) => a.localeCompare(b));
