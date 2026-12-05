import { relations } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { user } from "./auth";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { songVote } from "./song-vote";

// SONG in docs/erd: the club's song catalogue (SONG-1 … SONG-9). Whether a song
// is on an upcoming setlist or already played is derived from the setlists, not stored.
export const song = sqliteTable("song", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  title: text("title").notNull(),
  artist: text("artist").notNull(),
  album: text("album"),
  genre: text("genre"),
  coverUrl: text("cover_url"),
  // 30 s Deezer preview (SONG-8); not filled in yet.
  previewUrl: text("preview_url"),
  // Null for songs added by hand (SONG-2); unique, so a Deezer track is in the catalogue once (SONG-3).
  deezerId: integer("deezer_id").unique(),
  // Optional link for a song added by hand (SONG-2).
  link: text("link"),
  // Null when a manager put the song straight on a setlist, or the author deleted their account.
  suggestedBy: text("suggested_by").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// For db.query.song.findMany({ with: { author: true, votes: true } }).
export const songRelations = relations(song, ({ one, many }) => ({
  author: one(user, { fields: [song.suggestedBy], references: [user.id] }),
  votes: many(songVote),
}));
