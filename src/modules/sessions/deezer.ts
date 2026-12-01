// Song search in the external music database. Browser-safe.
import { MOCK_DEEZER_CATALOG } from "./editor-mock";
import type { Song } from "./types";

/**
 * Songs matching `query` by title or artist.
 * Not implemented yet: call the Deezer search API through a route handler
 * (with TanStack Query); for now it filters a mocked catalog.
 */
export const searchDeezer = (query: string): Song[] => {
  const q = query.trim().toLowerCase();
  if (!q) {
    return [];
  }
  return MOCK_DEEZER_CATALOG.filter(
    (song) =>
      song.title.toLowerCase().includes(q) ||
      song.artist.toLowerCase().includes(q)
  );
};
