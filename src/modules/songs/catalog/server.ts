// The music catalog the server searches (NFR-2): the one place that picks the
// adapter. Server-only: an adapter may call an external API with secrets.
import "server-only";
import { fakeCatalog } from "./fake";
import type { MusicCatalog } from "./types";

// The fake catalog until the Deezer adapter is written.
export const musicCatalog: MusicCatalog = fakeCatalog;
