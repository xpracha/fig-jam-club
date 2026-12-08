import { relations, sql } from "drizzle-orm";
import {
  check,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

import { instrumentCategory } from "./instrument-category";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { performerSignup } from "./performer-signup";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { setlistItem } from "./setlist-item";

// SLOT in docs/erd: one instrument category on one setlist song, with its
// capacity (JAM-3). The manager adds slots to each song separately; a new song
// starts with none.
export const slot = sqliteTable(
  "slot",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    setlistItemId: text("setlist_item_id")
      .notNull()
      .references(() => setlistItem.id, { onDelete: "cascade" }),
    // No cascade: categories are only hidden, never deleted (INST-2).
    categoryId: text("category_id")
      .notNull()
      .references(() => instrumentCategory.id),
    capacity: integer("capacity").notNull().default(1),
  },
  // One slot per category on a song: two guitars = one Guitar slot with
  // capacity 2. A slot holds at least one player.
  (table) => [
    uniqueIndex("slot_setlist_item_category_unique").on(
      table.setlistItemId,
      table.categoryId
    ),
    check("slot_capacity_min", sql`${table.capacity} >= 1`),
  ]
);

export const slotRelations = relations(slot, ({ one, many }) => ({
  setlistItem: one(setlistItem, {
    fields: [slot.setlistItemId],
    references: [setlistItem.id],
  }),
  category: one(instrumentCategory, {
    fields: [slot.categoryId],
    references: [instrumentCategory.id],
  }),
  signups: many(performerSignup),
}));
