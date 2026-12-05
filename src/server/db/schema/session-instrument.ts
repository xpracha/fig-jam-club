import { relations } from "drizzle-orm";
import { primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { instrument } from "./instrument";
// oxlint-disable-next-line import/no-cycle -- relations point both ways by design
import { jamSession } from "./jam-session";

// SESSION_INSTRUMENT in docs/erd: the session's default instruments.
// Each song added to the setlist gets one SLOT per row here (JAM-3).
export const sessionInstrument = sqliteTable(
  "session_instrument",
  {
    sessionId: text("session_id")
      .notNull()
      .references(() => jamSession.id, { onDelete: "cascade" }),
    // No cascade: instruments are only hidden, never deleted (INST-2).
    instrumentId: text("instrument_id")
      .notNull()
      .references(() => instrument.id),
  },
  (table) => [primaryKey({ columns: [table.sessionId, table.instrumentId] })]
);

export const sessionInstrumentRelations = relations(
  sessionInstrument,
  ({ one }) => ({
    session: one(jamSession, {
      fields: [sessionInstrument.sessionId],
      references: [jamSession.id],
    }),
  })
);
