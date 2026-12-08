import { relations } from "drizzle-orm";
import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { jamSession } from "./jam-session";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { slot } from "./slot";
import { song } from "./song";

// SETLIST_ITEM in docs/erd: a song at a position in a session's setlist (JAM-2, JAM-4, JAM-5).
export const setlistItem = sqliteTable(
  "setlist_item",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    sessionId: text("session_id")
      .notNull()
      .references(() => jamSession.id, { onDelete: "cascade" }),
    // No cascade: a song that was played must stay on the old setlist.
    songId: text("song_id")
      .notNull()
      .references(() => song.id),
    position: integer("position").notNull(),
    // e.g. "Am"; null until the manager sets it.
    songKey: text("song_key"),
    // BPM; null until the manager sets it.
    tempo: integer("tempo"),
    note: text("note"),
  },
  // A song once per setlist, one song per position. Reordering must move the
  // positions out of the way first, or swapping two songs hits the index.
  (table) => [
    uniqueIndex("setlist_item_session_song_unique").on(
      table.sessionId,
      table.songId
    ),
    uniqueIndex("setlist_item_session_position_unique").on(
      table.sessionId,
      table.position
    ),
  ]
);

export const setlistItemRelations = relations(setlistItem, ({ one, many }) => ({
  session: one(jamSession, {
    fields: [setlistItem.sessionId],
    references: [jamSession.id],
  }),
  song: one(song, { fields: [setlistItem.songId], references: [song.id] }),
  slots: many(slot),
}));
