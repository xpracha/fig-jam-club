import { relations } from "drizzle-orm";
import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

import { user } from "./auth";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { slot } from "./slot";

// PERFORMER_SIGNUP in docs/erd: a musician playing in a slot or waiting in its
// substitute queue (SIGN-1, SIGN-2). Only read so far; sign-up actions come later
// and must run in a transaction (NFR-3).
export const performerSignup = sqliteTable(
  "performer_signup",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    slotId: text("slot_id")
      .notNull()
      .references(() => slot.id, { onDelete: "cascade" }),
    // Cascade: deleting an account releases its sign-ups (AUTH-5).
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["PLAYING", "SUBSTITUTE"] }).notNull(),
    // Order within the slot; substitutes are promoted in this order (SIGN-3).
    position: integer("position").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  // Once per slot; "one slot per song" is checked when signing up, not here.
  (table) => [
    uniqueIndex("performer_signup_slot_user_unique").on(
      table.slotId,
      table.userId
    ),
  ]
);

export const performerSignupRelations = relations(
  performerSignup,
  ({ one }) => ({
    slot: one(slot, {
      fields: [performerSignup.slotId],
      references: [slot.id],
    }),
    user: one(user, {
      fields: [performerSignup.userId],
      references: [user.id],
    }),
  })
);
