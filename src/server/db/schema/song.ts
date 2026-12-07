import { relations } from "drizzle-orm";
import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

import { user } from "./auth";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { songVote } from "./song-vote";

// SONG in docs/erd: the club's song catalogue (SONG-1 … SONG-9). Whether a song
// is on an upcoming setlist or already played is derived from the setlists, not stored.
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
    // 30 s preview from the music catalog (SONG-8); not filled in yet.
    previewUrl: text("preview_url"),
    // Where the song was found: the music catalog ("deezer") and its id there,
    // both null for songs added by hand (SONG-2). An id means something only
    // together with its catalog, so the pair is unique (SONG-3).
    externalSource: text("external_source"),
    externalId: text("external_id"),
    // Optional link for a song added by hand (SONG-2).
    link: text("link"),
    // Null when a manager put the song straight on a setlist, or the author deleted their account.
    suggestedBy: text("suggested_by").references(() => user.id, {
      onDelete: "set null",
    }),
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

// For db.query.song.findMany({ with: { author: true, votes: true } }).
export const songRelations = relations(song, ({ one, many }) => ({
  author: one(user, { fields: [song.suggestedBy], references: [user.id] }),
  votes: many(songVote),
}));
