import { relations } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { instrument } from "./instrument";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { performerSignup } from "./performer-signup";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { setlistItem } from "./setlist-item";

// SLOT in docs/erd: one instrument on one setlist song, with its capacity (JAM-3).
export const slot = sqliteTable("slot", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  setlistItemId: text("setlist_item_id")
    .notNull()
    .references(() => setlistItem.id, { onDelete: "cascade" }),
  // No cascade: instruments are only hidden, never deleted (INST-2).
  instrumentId: text("instrument_id")
    .notNull()
    .references(() => instrument.id),
  capacity: integer("capacity").notNull().default(1),
});

export const slotRelations = relations(slot, ({ one, many }) => ({
  setlistItem: one(setlistItem, {
    fields: [slot.setlistItemId],
    references: [setlistItem.id],
  }),
  instrument: one(instrument, {
    fields: [slot.instrumentId],
    references: [instrument.id],
  }),
  signups: many(performerSignup),
}));
