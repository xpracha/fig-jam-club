import { relations, sql } from "drizzle-orm";
import {
  check,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

import { instrumentCategory } from "./instrument-category";

// CLUB_INSTRUMENT in docs/erd: the club's own inventory (INST-3), how many
// pieces of a category the club owns. Informational for now; nothing else
// references it, so removing a row changes no profile or session.
export const clubInstrument = sqliteTable(
  "club_instrument",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    // No cascade: categories are only hidden, never deleted (INST-2).
    categoryId: text("category_id")
      .notNull()
      .references(() => instrumentCategory.id),
    quantity: integer("quantity").notNull(),
  },
  // A category is in the inventory at most once, with at least one piece.
  (table) => [
    uniqueIndex("club_instrument_category_unique").on(table.categoryId),
    check("club_instrument_quantity_min", sql`${table.quantity} >= 1`),
  ]
);

export const clubInstrumentRelations = relations(clubInstrument, ({ one }) => ({
  category: one(instrumentCategory, {
    fields: [clubInstrument.categoryId],
    references: [instrumentCategory.id],
  }),
}));
