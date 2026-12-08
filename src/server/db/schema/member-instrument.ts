import { primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { user } from "./auth";
import { instrumentCategory } from "./instrument-category";

// MEMBER_INSTRUMENT in docs/erd: the instruments a member plays (PROF-2).
// The USER table itself is Better Auth's (./auth.ts), extended in src/server/auth/config.ts.
export const memberInstrument = sqliteTable(
  "member_instrument",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Categories are never deleted, only deactivated (INST-2).
    categoryId: text("category_id")
      .notNull()
      .references(() => instrumentCategory.id),
  },
  (table) => [primaryKey({ columns: [table.userId, table.categoryId] })]
);
