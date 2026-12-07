// The music catalog port (NFR-2): what the club needs from an online music
// database, whichever one it is. Adapters (./fake.ts, later ./deezer.ts)
// implement MusicCatalog; ./server.ts picks the one in use. Browser-safe.
import { z } from "zod";

/** A track found in the music catalog, with the fields the club copies into its catalogue. */
export const catalogTrackSchema = z.object({
  /** The track's id in the music catalog. */
  externalId: z.string(),
  title: z.string(),
  artist: z.string(),
  album: z.string().nullable(),
  coverUrl: z.string().nullable(),
  /** Not every catalog knows a track's genre. */
  genre: z.string().nullable(),
});

export type CatalogTrack = z.infer<typeof catalogTrackSchema>;

/**
 * What the club asks of a music catalog. Both methods reject (preferably with
 * CatalogUnavailableError) when the catalog can't answer: it is down, too
 * slow, refuses more requests or sends something unexpected.
 */
export interface MusicCatalog {
  /** Tracks matching `query` by title or artist; none for an empty query. */
  search: (query: string) => Promise<CatalogTrack[]>;
  /** One track by its id in the catalog, or null when there is none. */
  getTrack: (externalId: string) => Promise<CatalogTrack | null>;
}

/** The music catalog can't answer right now; the reason is in `cause` or the message. */
export class CatalogUnavailableError extends Error {
  override readonly name = "CatalogUnavailableError";
}
