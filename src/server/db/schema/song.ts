import { relations } from "drizzle-orm";
import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { songSuggestion } from "./song-suggestion";

// SONG in docs/erd: the club's own copy of a song (NFR-2). Created when a song
// is first suggested or put on a setlist, and kept even when no suggestion or
// setlist uses it. Whether it is on the song agenda is SONG_SUGGESTION.
// The 30 s preview (SONG-8, later) is not stored: catalog preview URLs expire,
// so it will be fetched by external id when played.
export const song = sqliteTable(
  "song",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    title: text("title").notNull(),
    artist: text("artist").notNull(),
    album: text("album"),
    genre: text("genre"),
    coverUrl: text("cover_url"),
    // Where the song was found: the music catalog ("deezer") and its id there,
    // both null for songs added by hand (SONG-2). An id means something only
    // together with its catalog, so the pair is unique (SONG-3).
    externalSource: text("external_source"),
    externalId: text("external_id"),
    // Optional link for a song added by hand (SONG-2).
    link: text("link"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("song_external_unique").on(
      table.externalSource,
      table.externalId
    ),
  ]
);

// For db.query.song.findMany({ with: { suggestion: true } }).
export const songRelations = relations(song, ({ one }) => ({
  suggestion: one(songSuggestion),
}));
