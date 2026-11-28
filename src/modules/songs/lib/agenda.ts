import type { SessionDetail, SessionStatus } from "@/modules/sessions/types";
import type { CurrentUser, Role } from "@/modules/users/types";

import type {
  AgendaFilters,
  AgendaSong,
  PlayedSong,
  PlayedSort,
  SessionRef,
  SongBase,
  SongSuggestion,
  SuggestionSort,
} from "../types";

/** Sessions whose setlist still lies ahead (README: song status UPCOMING). */
const UPCOMING_STATUSES: ReadonlySet<SessionStatus> = new Set([
  "DRAFT",
  "SIGNUPS_OPEN",
  "SIGNUPS_CLOSED",
]);

const VOTERS: ReadonlySet<Role> = new Set(["member", "manager", "admin"]);
const SONG_MANAGERS: ReadonlySet<Role> = new Set(["manager", "admin"]);

// canVote — whether a role may suggest songs and upvote them
export const canVote = (role: Role | undefined): boolean =>
  role !== undefined && VOTERS.has(role);

// canManageSongs — whether a role may edit and remove any suggestion
export const canManageSongs = (role: Role | undefined): boolean =>
  role !== undefined && SONG_MANAGERS.has(role);

const startTime = (session: { startsAt: string }) =>
  new Date(session.startsAt).getTime();

const toRef = ({ id, title, startsAt }: SessionDetail): SessionRef => ({
  id,
  title,
  startsAt,
});

const toBase = ({
  id,
  title,
  artist,
  album,
  genre,
  coverUrl,
}: AgendaSong): SongBase => ({ id, title, artist, album, genre, coverUrl });

// findSongSessions — the next upcoming session with the song and the finished ones that played it
export const findSongSessions = (
  songId: number,
  sessions: SessionDetail[]
): { upcoming: SessionDetail | undefined; played: SessionDetail[] } => {
  const withSong = sessions
    .filter((session) =>
      session.setlist.some((item) => item.song.id === songId)
    )
    .toSorted((a, b) => startTime(a) - startTime(b));
  return {
    upcoming: withSong.find((session) => UPCOMING_STATUSES.has(session.status)),
    played: withSong.filter((session) => session.status === "FINISHED"),
  };
};

// toSuggestion — a catalogue song as a "Suggestions" row for the viewer
const toSuggestion = (
  song: AgendaSong,
  upcoming: SessionDetail | undefined,
  viewer: CurrentUser | undefined
): SongSuggestion => {
  const votes = song.voterIds.length;
  const own = viewer !== undefined && song.suggestedBy?.id === viewer.id;
  const onSetlist = upcoming ? toRef(upcoming) : null;
  // A song on a setlist is taken off the setlist first, then removed.
  const removable =
    onSetlist === null &&
    (canManageSongs(viewer?.role) ||
      (own && canVote(viewer?.role) && votes === 0));

  return {
    ...toBase(song),
    fromDeezer: song.deezerId !== null,
    link: song.link,
    suggestedBy: song.suggestedBy,
    suggestedAt: song.suggestedAt,
    votes,
    voted: viewer !== undefined && song.voterIds.includes(viewer.id),
    own,
    removable,
    onSetlist,
  };
};

/**
 * Splits the catalogue into the two agenda tabs. A song on an upcoming
 * setlist stays a suggestion (marked "on setlist"); otherwise a song played
 * at a finished session moves to "Played" (SONG-6, SONG-7).
 */
export const toAgenda = (
  songs: AgendaSong[],
  sessions: SessionDetail[],
  viewer: CurrentUser | undefined
): { suggestions: SongSuggestion[]; played: PlayedSong[] } => {
  const suggestions: SongSuggestion[] = [];
  const played: PlayedSong[] = [];

  for (const song of songs) {
    const { upcoming, played: playedAt } = findSongSessions(song.id, sessions);
    const lastPlayed = playedAt.at(-1);
    if (upcoming === undefined && lastPlayed !== undefined) {
      played.push({
        ...toBase(song),
        lastPlayed: toRef(lastPlayed),
        timesPlayed: playedAt.length,
        finalVotes: song.voterIds.length,
      });
    } else {
      suggestions.push(toSuggestion(song, upcoming, viewer));
    }
  }

  return { suggestions, played };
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

const byTitle = (a: SongBase, b: SongBase) => a.title.localeCompare(b.title);
const byArtist = (a: SongBase, b: SongBase) =>
  a.artist.localeCompare(b.artist) || byTitle(a, b);

const SUGGESTION_ORDER: Record<
  SuggestionSort,
  (a: SongSuggestion, b: SongSuggestion) => number
> = {
  votes: (a, b) => b.votes - a.votes || byTitle(a, b),
  newest: (a, b) =>
    new Date(b.suggestedAt).getTime() - new Date(a.suggestedAt).getTime(),
  title: byTitle,
  artist: byArtist,
};

const PLAYED_ORDER: Record<
  PlayedSort,
  (a: PlayedSong, b: PlayedSong) => number
> = {
  recent: (a, b) =>
    startTime(b.lastPlayed) - startTime(a.lastPlayed) ||
    b.finalVotes - a.finalVotes,
  votes: (a, b) => b.finalVotes - a.finalVotes || byTitle(a, b),
  title: byTitle,
};

// sortSuggestions — suggestions in the chosen order (most votes by default, SONG-5)
export const sortSuggestions = (
  rows: SongSuggestion[],
  sort: SuggestionSort
): SongSuggestion[] => rows.toSorted(SUGGESTION_ORDER[sort]);

// sortPlayed — played songs in the chosen order
export const sortPlayed = (
  rows: PlayedSong[],
  sort: PlayedSort
): PlayedSong[] => rows.toSorted(PLAYED_ORDER[sort]);

// listValues — distinct, sorted values of a field, for a filter menu
export const listValues = <T extends SongBase>(
  rows: T[],
  field: "genre" | "artist"
): string[] =>
  [
    ...new Set(rows.map((row) => row[field]).filter((value) => value !== null)),
  ].toSorted((a, b) => a.localeCompare(b));
