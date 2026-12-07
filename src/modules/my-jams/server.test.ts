// @vitest-environment node
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/server/db";
import { jamSession, performerSignup } from "@/server/db/schema";
import { SEED_VIEWER_ID } from "@/server/db/seed";
import { resetTestDb, TEST_NOW } from "@/server/db/test-db";

import { listMyJams } from "./server";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});

const myJams = () => listMyJams(SEED_VIEWER_ID, TEST_NOW);

beforeEach(async () => {
  await resetTestDb(db as Parameters<typeof resetTestDb>[0]);
});

describe("listMyJams", () => {
  it("lists upcoming sessions with the user's slots and queue places, soonest first", async () => {
    const jams = await myJams();

    // Finished sessions the viewer played in are in the past, so not here.
    expect(jams.map((jam) => [jam.id, jam.status])).toEqual([
      ["funk-soul-jam", "SIGNUPS_OPEN"],
      ["late-night-blues", "SIGNUPS_CLOSED"],
    ]);
    expect(jams[0]?.signups).toEqual([
      {
        id: "funk-soul-jam-2-bass-mock",
        itemId: "funk-soul-jam-2",
        songTitle: "September",
        artist: "Earth, Wind & Fire",
        instrument: "Bass",
        status: "playing",
      },
      {
        id: "funk-soul-jam-3-guitar-mock",
        itemId: "funk-soul-jam-3",
        songTitle: "Get Lucky",
        artist: "Daft Punk",
        instrument: "Guitar",
        status: "substitute",
        queuePosition: 2,
      },
    ]);
  });

  it("moves the user up the queue when someone ahead leaves it", async () => {
    await db
      .delete(performerSignup)
      .where(eq(performerSignup.id, "funk-soul-jam-3-guitar-user-maximilian"));

    const [funk] = await myJams();
    expect(funk?.signups[1]).toMatchObject({
      status: "substitute",
      queuePosition: 1,
    });
  });

  it("leaves out drafts and cancelled sessions", async () => {
    await db
      .update(jamSession)
      .set({ status: "DRAFT" })
      .where(eq(jamSession.id, "funk-soul-jam"));
    await db
      .update(jamSession)
      .set({ status: "CANCELLED" })
      .where(eq(jamSession.id, "late-night-blues"));

    expect(await myJams()).toEqual([]);
  });

  it("is empty for a user with no sign-ups", async () => {
    expect(await listMyJams("nobody", TEST_NOW)).toEqual([]);
  });
});
