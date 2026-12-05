import { relations } from "drizzle-orm";
import {
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

import { user } from "./auth";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { jamSession } from "./jam-session";

// LISTENER_REGISTRATION in docs/erd: a member coming to listen, or waiting for
// a place when the room is full (LIST-1 … LIST-3). Only read so far; RSVP actions
// come later and must run in a transaction (NFR-3).
export const listenerRegistration = sqliteTable(
  "listener_registration",
  {
    sessionId: text("session_id")
      .notNull()
      .references(() => jamSession.id, { onDelete: "cascade" }),
    // Cascade: deleting an account releases its place (AUTH-5).
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["ATTENDING", "WAITLISTED"] }).notNull(),
    // Order on the waitlist; the first one gets the next free place (LIST-3).
    position: integer("position").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  // Once per session.
  (table) => [primaryKey({ columns: [table.sessionId, table.userId] })]
);

export const listenerRegistrationRelations = relations(
  listenerRegistration,
  ({ one }) => ({
    session: one(jamSession, {
      fields: [listenerRegistration.sessionId],
      references: [jamSession.id],
    }),
    user: one(user, {
      fields: [listenerRegistration.userId],
      references: [user.id],
    }),
  })
);
