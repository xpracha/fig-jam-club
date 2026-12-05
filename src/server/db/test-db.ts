// A throwaway in-memory database for tests that run real queries.
// Use in a test file that runs in the node environment:
//   // @vitest-environment node
//   vi.mock("@/server/db", async () => ({ db: await (await import("@/server/db/test-db")).createTestDb() }));
// then call resetTestDb(db) in beforeEach so every test starts from the seed data.
import { drizzle } from "drizzle-orm/libsql";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";

import * as schema from "./schema";
import { seed } from "./seed";

/**
 * "Today" for tests: Friday 4 December 2026, noon in Prague. The seed dates
 * everything from it, so the next session is on Wednesday 9 December and the
 * last one was on Wednesday 2 December. Pass it as `now` to queries.
 */
export const TEST_NOW = new Date("2026-12-04T12:00:00+01:00");

export const createTestDb = async () => {
  const db = drizzle({ connection: { url: ":memory:" }, schema });
  await migrate(db, { migrationsFolder: "drizzle" });
  return db;
};

/** Replaces everything with the seed data, dated from TEST_NOW. */
export const resetTestDb = async (db: LibSQLDatabase<typeof schema>) => {
  await seed(db, TEST_NOW);
};
