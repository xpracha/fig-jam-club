import { findDuplicate } from "@/modules/songs/lib/agenda";

/** What tells two setlist songs apart, whatever their source. */
export interface SetlistSong {
  /** The club's song, when it already has one. */
  songId?: string;
  /** The music catalog track, when the song came from there. */
  externalId?: string;
  title: string;
  artist: string;
}

const identity = ({ externalId, title, artist }: SetlistSong) => ({
  // Only one music catalog is used, so any track id is from the same one.
  externalSource: externalId === undefined ? null : "catalog",
  externalId: externalId ?? null,
  title,
  artist,
});

// isOnSetlist — whether a song is already on the setlist: the same club song,
// the same music catalog track, or the same title and artist (a track picked
// from the catalog and its agenda entry come in different shapes)
export const isOnSetlist = (setlist: SetlistSong[], song: SetlistSong) =>
  setlist.some(
    (item) => song.songId !== undefined && item.songId === song.songId
  ) || findDuplicate(setlist.map(identity), identity(song)) !== undefined;

// hasDuplicateSongs — whether any song appears on the setlist more than once
export const hasDuplicateSongs = (setlist: SetlistSong[]) =>
  setlist.some((song, index) => isOnSetlist(setlist.slice(0, index), song));
