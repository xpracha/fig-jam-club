import { sql } from "drizzle-orm";
import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

// INSTRUMENT in docs/erd: the club's inventory (INST-1, INST-2).
export const instrument = sqliteTable(
  "instrument",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: text("name").notNull(),
    quantityAvailable: integer("quantity_available").notNull(),
    // false = removed: hidden for new sessions and profiles, kept in past ones (INST-2).
    active: integer("active", { mode: "boolean" }).notNull().default(true),
  },
  // Names are unique ignoring case. SQLite's lower() only folds ASCII, so the
  // app also compares names itself (see isInstrumentNameTaken).
  (table) => [
    uniqueIndex("instrument_name_unique").on(sql`lower(${table.name})`),
  ]
);
