import { relations } from "drizzle-orm";
import {
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

import { user } from "./auth";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { songSuggestion } from "./song-suggestion";

// SONG_VOTE in docs/erd: one upvote per member per suggestion (SONG-4).
// Vote counts are counted from these rows, never stored on the suggestion.
// Votes belong to the suggestion, not the song: suggesting a played song
// again starts from zero.
export const songVote = sqliteTable(
  "song_vote",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    suggestionId: text("suggestion_id")
      .notNull()
      .references(() => songSuggestion.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [primaryKey({ columns: [table.userId, table.suggestionId] })]
);

export const songVoteRelations = relations(songVote, ({ one }) => ({
  suggestion: one(songSuggestion, {
    fields: [songVote.suggestionId],
    references: [songSuggestion.id],
  }),
}));
