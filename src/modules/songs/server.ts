// Queries and business logic for the songs module. Server-only: never import this from a client component.
import "server-only";
import { getVisibleSessions } from "@/modules/sessions/server";
import type { CurrentUser } from "@/modules/users/types";

import {
  filterSongs,
  listValues,
  sortPlayed,
  sortSuggestions,
  toAgenda,
} from "./lib/agenda";
import { MOCK_SONGS } from "./mock";
import type { AgendaParams, SongAgenda, SongSuggestion } from "./types";

// getSongAgenda — one tab of the agenda, filtered and sorted, mocked until the db is chosen
export const getSongAgenda = async (
  params: AgendaParams,
  viewer?: CurrentUser
): Promise<SongAgenda> => {
  const sessions = await getVisibleSessions(viewer);
  const { suggestions, played } = toAgenda(MOCK_SONGS, sessions, viewer);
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
  const sessions = await getVisibleSessions(viewer);
  const { suggestions } = toAgenda(MOCK_SONGS, sessions, viewer);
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
