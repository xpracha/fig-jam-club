import { sql } from "drizzle-orm";
import {
  sqliteTable,
  text,
  integer,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

// INSTRUMENT_CATEGORY in docs/erd: the instruments the app knows (INST-1).
// Members pick them in their profile and setlist slots are for them. Which of
// them the club owns is CLUB_INSTRUMENT, kept separately (INST-3).
export const instrumentCategory = sqliteTable(
  "instrument_category",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    // false = removed: hidden for new sessions and profiles, kept on past
    // sessions' slots (INST-2).
    active: integer("active", { mode: "boolean" }).notNull().default(true),
  },
  // Names are unique ignoring case. SQLite's lower() only folds ASCII, so the
  // app also compares names itself (see isInstrumentNameTaken).
  (table) => [
    uniqueIndex("instrument_category_name_unique").on(
      sql`lower(${table.name})`
    ),
  ]
);
