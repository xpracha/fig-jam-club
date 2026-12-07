// The music catalog the server searches (NFR-2): the one place that picks the
// adapter. Server-only: an adapter may call an external API.
import "server-only";
import { deezerCatalog } from "./deezer";
import { fakeCatalog } from "./fake";
import type { MusicCatalog } from "./types";

// Deezer, which ./provider.ts names; MUSIC_CATALOG=fake swaps in the fake
// catalog for tests and for working offline.
export const musicCatalog: MusicCatalog =
  process.env.MUSIC_CATALOG === "fake" ? fakeCatalog : deezerCatalog;
