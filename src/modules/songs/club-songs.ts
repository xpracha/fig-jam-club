// The club's own copy of songs (NFR-2), shared by the song agenda and the
// setlists. Server-only: never import this from a client component.
import "server-only";
import type { db } from "@/server/db";
import { song } from "@/server/db/schema";

import { catalogProvider } from "./catalog/provider";
import { musicCatalog } from "./catalog/server";
import { findDuplicate } from "./lib/agenda";
import type { SuggestSongInput } from "./schemas";
import type { AgendaSong } from "./types";

// Tx — a transaction
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** A song as the club stores it, before it has an id. */
export type NewSong = Omit<
  AgendaSong,
  "id" | "suggestedBy" | "suggestedAt" | "voterIds"
>;

// lookUpSong — a music catalog track looked up by id on the server (NFR-2),
// or a song entered by hand (SONG-2); null when the catalog doesn't know the
// track. Throws when the catalog can't be asked, so call it before a
// transaction, not inside one.
export const lookUpSong = async (
  input: SuggestSongInput
): Promise<NewSong | null> => {
  if (input.source === "manual") {
    return {
      title: input.title,
      artist: input.artist,
      album: null,
      genre: input.genre || null,
      coverUrl: null,
      externalSource: null,
      externalId: null,
      link: input.link || null,
    };
  }
  const track = await musicCatalog.getTrack(input.externalId);
  return track
    ? { ...track, externalSource: catalogProvider.source, link: null }
    : null;
};

// findOrCreateSong — the id of the club's song for a looked-up song: the same
// music catalog track, or the same title and artist ignoring case and accents
// (SONG-3); a new song when the club doesn't have it yet. Matching runs in
// memory, since SQLite can't ignore accents; the unique external source and id
// still stop two copies of one track.
export const findOrCreateSong = async (
  tx: Tx,
  newSong: NewSong
): Promise<string> => {
  const songs = await tx
    .select({
      id: song.id,
      title: song.title,
      artist: song.artist,
      externalSource: song.externalSource,
      externalId: song.externalId,
    })
    .from(song);
  const existing = findDuplicate(songs, newSong);
  if (existing) {
    return existing.id;
  }
  const [inserted] = await tx
    .insert(song)
    .values(newSong)
    .returning({ id: song.id });
  if (!inserted) {
    throw new Error(`“${newSong.title}” wasn't saved`);
  }
  return inserted.id;
};
