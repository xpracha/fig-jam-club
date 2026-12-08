import { relations } from "drizzle-orm";
import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

import { user } from "./auth";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { song } from "./song";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { songVote } from "./song-vote";

// SONG_SUGGESTION in docs/erd: a song on the song agenda (SONG-1 … SONG-9),
// at most one per song. Suggested or played is derived from the setlists, not
// stored. Suggesting a played song again overwrites suggested_by and
// suggested_at and deletes the votes; no history is kept. A song a manager put
// straight on a setlist has no suggestion.
export const songSuggestion = sqliteTable(
  "song_suggestion",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    // Cascade: the suggestion only exists for its song.
    songId: text("song_id")
      .notNull()
      .references(() => song.id, { onDelete: "cascade" }),
    // Null when the author deleted their account.
    suggestedBy: text("suggested_by").references(() => user.id, {
      onDelete: "set null",
    }),
    suggestedAt: integer("suggested_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  // One suggestion per song; also stops two people suggesting it at once (SONG-3).
  (table) => [uniqueIndex("song_suggestion_song_unique").on(table.songId)]
);

// For db.query.songSuggestion.findMany({ with: { song: true, author: true, votes: true } }).
export const songSuggestionRelations = relations(
  songSuggestion,
  ({ one, many }) => ({
    song: one(song, { fields: [songSuggestion.songId], references: [song.id] }),
    author: one(user, {
      fields: [songSuggestion.suggestedBy],
      references: [user.id],
    }),
    votes: many(songVote),
  })
);
