import { isVisibleTo } from "@/modules/sessions/lib/list";
import type {
  SessionState,
  SetlistSongSession,
} from "@/modules/sessions/types";
import type { CurrentUser, Role } from "@/modules/users/types";

import type {
  AgendaFilters,
  AgendaSong,
  PlayedSong,
  PlayedSort,
  RemoveBlock,
  SessionRef,
  SongBase,
  SongSuggestion,
  SuggestionSort,
} from "../types";

/** Sessions whose setlist still lies ahead (README: song status UPCOMING). */
const UPCOMING_STATUSES: ReadonlySet<SessionState> = new Set([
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
}: AgendaSong): SongBase => ({ id, title, artist, album, genre, coverUrl });

// findSongSessions — the next upcoming session with the song and the finished ones that played it
export const findSongSessions = (
  songId: number,
  setlistSongs: SetlistSongSession[]
): {
  upcoming: SetlistSongSession | undefined;
  played: SetlistSongSession[];
} => {
  const withSong = setlistSongs
    .filter((row) => row.songId === songId)
    .toSorted((a, b) => startTime(a) - startTime(b));
  return {
    upcoming: withSong.find((row) => UPCOMING_STATUSES.has(row.status)),
    played: withSong.filter((row) => row.status === "FINISHED"),
  };
};

// toRemoveBlock — what stops deleting the song, whoever looks at it.
// A song on a setlist is taken off the setlist first. The author's own upvote
// doesn't count: `every` is true for no votes or only the author's (SONG-1).
const toRemoveBlock = (
  song: AgendaSong,
  upcoming: SetlistSongSession | undefined
): RemoveBlock | null => {
  if (upcoming !== undefined) {
    return "onSetlist";
  }
  const authorId = song.suggestedBy?.id;
  return song.voterIds.every((id) => id === authorId) ? null : "voted";
};

// toSuggestion — a catalogue song as a "Suggestions" row for the viewer
const toSuggestion = (
  song: AgendaSong,
  upcoming: SetlistSongSession | undefined,
  viewer: CurrentUser | undefined
): SongSuggestion => {
  const votes = song.voterIds.length;
  const own = viewer !== undefined && song.suggestedBy?.id === viewer.id;
  // A draft setlist blocks deleting for everyone, but only viewers who may see
  // the draft get the link to it.
  const removeBlock = toRemoveBlock(song, upcoming);
  const onSetlist =
    upcoming && isVisibleTo(upcoming, viewer?.role) ? toRef(upcoming) : null;
  // Managers remove any suggestion that isn't on a setlist (SONG-9);
  // authors delete theirs while nothing blocks it (SONG-1).
  const removable = canManageSongs(viewer?.role)
    ? removeBlock !== "onSetlist"
    : own && canVote(viewer?.role) && removeBlock === null;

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
    removeBlock,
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
  setlistSongs: SetlistSongSession[],
  viewer: CurrentUser | undefined
): { suggestions: SongSuggestion[]; played: PlayedSong[] } => {
  const suggestions: SongSuggestion[] = [];
  const played: PlayedSong[] = [];

  for (const song of songs) {
    const { upcoming, played: playedAt } = findSongSessions(
      song.id,
      setlistSongs
    );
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

/** What tells two songs apart when looking for a duplicate. */
export interface SongIdentity {
  deezerId: number | null;
  title: string;
  artist: string;
}

const identityKey = ({ title, artist }: SongIdentity) =>
  `${normalize(title.trim())}
${normalize(artist.trim())}`;

// findDuplicate — the catalogue song a new suggestion would repeat (SONG-3):
// the same Deezer track, or the same title and artist ignoring case and accents
export const findDuplicate = <T extends SongIdentity>(
  songs: T[],
  candidate: SongIdentity
): T | undefined =>
  songs.find(
    (song) =>
      (candidate.deezerId !== null && song.deezerId === candidate.deezerId) ||
      identityKey(song) === identityKey(candidate)
  );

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
