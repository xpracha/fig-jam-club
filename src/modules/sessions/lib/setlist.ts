import { findDuplicate } from "@/modules/songs/lib/agenda";

interface SetlistSong {
  id: string;
  title: string;
  artist: string;
}

const identity = ({ title, artist }: SetlistSong) => ({
  externalSource: null,
  externalId: null,
  title,
  artist,
});

// isOnSetlist — whether a song is already on the setlist: the same id, or the
// same title and artist (a catalog track and its agenda entry have different ids)
export const isOnSetlist = (setlist: SetlistSong[], song: SetlistSong) =>
  setlist.some((item) => item.id === song.id) ||
  findDuplicate(setlist.map(identity), identity(song)) !== undefined;

// hasDuplicateSongs — whether any song appears on the setlist more than once
export const hasDuplicateSongs = (setlist: SetlistSong[]) =>
  setlist.some((song, index) => isOnSetlist(setlist.slice(0, index), song));
