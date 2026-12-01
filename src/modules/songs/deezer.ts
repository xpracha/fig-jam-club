// Song search in the external music database (Deezer). Browser-safe: used by
// the setlist builder, the "Suggest a song" dialog and the songs server actions.
import { MOCK_DEEZER_CATALOG } from "./deezer-mock";

/** A Deezer track with the fields the club copies into its catalogue (NFR-2). */
export interface DeezerTrack {
  deezerId: number;
  title: string;
  artist: string;
  album: string | null;
  coverUrl: string | null;
  /** Deezer keeps genres on the album, so a lookup may not have one. */
  genre: string | null;
}

/**
 * Tracks matching `query` by title or artist.
 * Not implemented yet: call the Deezer search API through a route handler
 * (with TanStack Query); for now it filters a mocked catalogue.
 */
export const searchDeezer = (query: string): DeezerTrack[] => {
  const q = query.trim().toLowerCase();
  if (!q) {
    return [];
  }
  return MOCK_DEEZER_CATALOG.filter(
    (track) =>
      track.title.toLowerCase().includes(q) ||
      track.artist.toLowerCase().includes(q)
  );
};

/** One track by its Deezer id. Not implemented yet: the Deezer track API. */
export const getDeezerTrack = (deezerId: number): DeezerTrack | undefined =>
  MOCK_DEEZER_CATALOG.find((track) => track.deezerId === deezerId);
