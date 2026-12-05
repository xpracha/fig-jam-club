import { relations } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { user } from "./auth";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { listenerRegistration } from "./listener-registration";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { sessionInstrument } from "./session-instrument";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { setlistItem } from "./setlist-item";

// JAM_SESSION in docs/erd (JAM-1). Not called "session": Better Auth owns that table.
export const jamSession = sqliteTable("jam_session", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  title: text("title").notNull(),
  theme: text("theme"),
  description: text("description"),
  // Stored in UTC, shown in Europe/Prague time (NFR-7).
  startsAt: integer("starts_at", { mode: "timestamp_ms" }).notNull(),
  venue: text("venue").notNull(),
  // Compact venue for tight spaces, e.g. "A217".
  venueShort: text("venue_short").notNull(),
  listenerCapacity: integer("listener_capacity").notNull(),
  // Lifecycle from section 4 of the requirements; SessionState in modules/sessions/types.ts.
  status: text("status", {
    enum: ["DRAFT", "SIGNUPS_OPEN", "SIGNUPS_CLOSED", "FINISHED", "CANCELLED"],
  })
    .notNull()
    .default("DRAFT"),
  // Null when the manager deleted their account.
  managerId: text("manager_id").references(() => user.id, {
    onDelete: "set null",
  }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date()),
});

export const jamSessionRelations = relations(jamSession, ({ many }) => ({
  instruments: many(sessionInstrument),
  listeners: many(listenerRegistration),
  setlist: many(setlistItem),
}));
