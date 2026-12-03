// Queries and business logic for the songs module. Server-only: never import this from a client component.
import "server-only";
import { getSetlistSongSessions } from "@/modules/sessions/server";
import type { CurrentUser } from "@/modules/users/types";

import { getDeezerTrack } from "./deezer";
import {
  filterSongs,
  findDuplicate,
  listValues,
  sortPlayed,
  sortSuggestions,
  toAgenda,
} from "./lib/agenda";
import { MOCK_SONGS, mockSongPerson } from "./mock";
import type { SuggestSongInput } from "./schemas";
import type {
  AgendaParams,
  AgendaSong,
  AgendaTab,
  SongAgenda,
  SongSuggestion,
} from "./types";

// getSongAgenda — one tab of the agenda, filtered and sorted, mocked until the db is chosen
export const getSongAgenda = async (
  params: AgendaParams,
  viewer?: CurrentUser
): Promise<SongAgenda> => {
  const setlistSongs = await getSetlistSongSessions();
  const { suggestions, played } = toAgenda(MOCK_SONGS, setlistSongs, viewer);
  const counts = { suggestions: suggestions.length, played: played.length };

  if (params.tab === "played") {
    return {
      tab: "played",
      rows: sortPlayed(filterSongs(played, params), params.sort),
      counts,
      genres: listValues(played, "genre"),
      artists: listValues(played, "artist"),
    };
  }

  const shown = params.hideOnSetlist
    ? suggestions.filter((song) => song.onSetlist === null)
    : suggestions;
  return {
    tab: "suggestions",
    rows: sortSuggestions(filterSongs(shown, params), params.sort),
    counts,
    genres: listValues(suggestions, "genre"),
    artists: listValues(suggestions, "artist"),
  };
};

// getSuggestion — one "Suggestions" row as the viewer sees it, or null
export const getSuggestion = async (
  songId: number,
  viewer: CurrentUser
): Promise<SongSuggestion | null> => {
  const setlistSongs = await getSetlistSongSessions();
  const { suggestions } = toAgenda(MOCK_SONGS, setlistSongs, viewer);
  return suggestions.find((song) => song.id === songId) ?? null;
};

// toggleSongVote — adds or takes back the user's vote (SONG-4)
export const toggleSongVote = async (
  songId: number,
  userId: string
): Promise<void> => {
  await Promise.resolve();
  const song = MOCK_SONGS.find((candidate) => candidate.id === songId);
  if (!song) {
    return;
  }
  song.voterIds = song.voterIds.includes(userId)
    ? song.voterIds.filter((id) => id !== userId)
    : [...song.voterIds, userId];
};

// removeSong — deletes a suggestion from the catalogue (SONG-1, SONG-9)
export const removeSong = async (songId: number): Promise<void> => {
  await Promise.resolve();
  const index = MOCK_SONGS.findIndex((candidate) => candidate.id === songId);
  if (index !== -1) {
    MOCK_SONGS.splice(index, 1);
  }
};

// getCatalogueDeezerIds — Deezer tracks already in the catalogue, marked in
// the "Suggest a song" search instead of offered (SONG-3)
export const getCatalogueDeezerIds = async (): Promise<number[]> => {
  await Promise.resolve();
  return MOCK_SONGS.flatMap((song) =>
    song.deezerId === null ? [] : [song.deezerId]
  );
};

// getSongGenres — every genre in the catalogue, for picking one (SONG-2, JAM-2)
export const getSongGenres = async (): Promise<string[]> => {
  await Promise.resolve();
  return listValues(MOCK_SONGS, "genre");
};

/** The new song without what the catalogue adds (id, author, votes). */
type NewSong = Omit<
  AgendaSong,
  "id" | "suggestedBy" | "suggestedAt" | "voterIds"
>;

// toNewSong — a Deezer track looked up by id (NFR-2) or a manual song (SONG-2)
const toNewSong = (input: SuggestSongInput): NewSong | null => {
  if (input.source === "manual") {
    return {
      title: input.title,
      artist: input.artist,
      album: null,
      genre: input.genre || null,
      coverUrl: null,
      deezerId: null,
      link: input.link || null,
    };
  }
  const track = getDeezerTrack(input.deezerId);
  return track ? { ...track, link: null } : null;
};

export type AddSuggestionResult =
  | { ok: true; song: AgendaSong }
  | { ok: false; reason: "notFound" }
  | { ok: false; reason: "duplicate"; existing: AgendaSong; tab: AgendaTab };

// addSuggestion — adds the user's suggestion with their own upvote, unless the
// song is already in the catalogue (SONG-1 … SONG-3)
export const addSuggestion = async (
  input: SuggestSongInput,
  user: CurrentUser
): Promise<AddSuggestionResult> => {
  const newSong = toNewSong(input);
  if (!newSong) {
    return { ok: false, reason: "notFound" };
  }

  const existing = findDuplicate(MOCK_SONGS, newSong);
  if (existing) {
    const setlistSongs = await getSetlistSongSessions();
    const { played } = toAgenda(MOCK_SONGS, setlistSongs, user);
    const tab = played.some((song) => song.id === existing.id)
      ? "played"
      : "suggestions";
    return { ok: false, reason: "duplicate", existing, tab };
  }

  // Not implemented yet: insert the song and the author's vote in one transaction.
  const song: AgendaSong = {
    ...newSong,
    id: Math.max(0, ...MOCK_SONGS.map((candidate) => candidate.id)) + 1,
    suggestedBy: mockSongPerson(user),
    suggestedAt: new Date().toISOString(),
    voterIds: [user.id],
  };
  MOCK_SONGS.push(song);
  return { ok: true, song };
};
