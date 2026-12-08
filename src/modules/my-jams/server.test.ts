// @vitest-environment node
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "@/server/db";
import {
  jamSession,
  listenerRegistration,
  performerSignup,
  slot,
} from "@/server/db/schema";
import { SEED_VIEWER_ID } from "@/server/db/seed";
import { resetTestDb, TEST_NOW } from "@/server/db/test-db";

import { listMyJams } from "./server";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});

const myJams = () => listMyJams(SEED_VIEWER_ID, TEST_NOW);

// moveViewer — puts the viewer's Get Lucky guitar sign-up at position 1
const moveViewer = (createdAt: Date) =>
  db
    .update(performerSignup)
    .set({ position: 1, createdAt })
    .where(eq(performerSignup.id, "funk-soul-jam-3-guitar-mock"));

const funkSoulJam = async () => {
  const jams = await myJams();
  return jams.find((jam) => jam.id === "funk-soul-jam");
};

const viewerSignup = async () => {
  const funk = await funkSoulJam();
  return funk?.signups[1];
};

beforeEach(async () => {
  await resetTestDb(db as Parameters<typeof resetTestDb>[0]);
});

describe("listMyJams", () => {
  it("lists upcoming sessions with the user's slots and queue places, soonest first", async () => {
    const jams = await myJams();

    // Finished sessions the viewer played in are in the past, so not here.
    expect(jams.map((jam) => [jam.id, jam.status])).toEqual([
      ["acoustic-warm-up", "SIGNUPS_OPEN"],
      ["funk-soul-jam", "SIGNUPS_OPEN"],
      ["late-night-blues", "SIGNUPS_CLOSED"],
    ]);
    expect(jams[1]?.listener).toBeUndefined();
    expect(jams[1]?.signups).toEqual([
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

    const funk = await funkSoulJam();
    expect(funk?.signups[1]).toMatchObject({
      status: "substitute",
      queuePosition: 1,
    });
  });

  it("breaks a tie in position by who signed up first", async () => {
    // Get Lucky guitar: Adam plays, Maximilián (1) and the viewer (2) wait.

    await moveViewer(new Date(0));
    expect(await viewerSignup()).toMatchObject({
      status: "substitute",
      queuePosition: 1,
    });

    await moveViewer(new Date(TEST_NOW));
    expect(await viewerSignup()).toMatchObject({
      status: "substitute",
      queuePosition: 2,
    });
  });

  it("lets a substitute play when the slot's capacity goes up", async () => {
    await db
      .update(slot)
      .set({ capacity: 3 })
      .where(eq(slot.id, "funk-soul-jam-3-guitar"));

    const funk = await funkSoulJam();
    expect(funk?.signups[1]).toMatchObject({ status: "playing" });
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
    await db
      .update(jamSession)
      .set({ status: "CANCELLED" })
      .where(eq(jamSession.id, "acoustic-warm-up"));

    expect(await myJams()).toEqual([]);
  });

  it("lists sessions the user comes to listen to, with their waitlist place", async () => {
    // Acoustic Warm-up: three listeners attend, the viewer waits first.
    const [acoustic] = await myJams();

    expect(acoustic).toMatchObject({
      id: "acoustic-warm-up",
      title: "Acoustic Warm-up",
      signups: [],
      listener: { status: "waitlisted", position: 1 },
    });
  });

  it("lets a waiting listener attend when someone ahead gives up their place", async () => {
    await db
      .delete(listenerRegistration)
      .where(eq(listenerRegistration.userId, "user-jakub"));

    const [acoustic] = await myJams();
    expect(acoustic?.listener).toEqual({ status: "attending" });
  });

  it("is empty for a user with no sign-ups", async () => {
    expect(await listMyJams("nobody", TEST_NOW)).toEqual([]);
  });
});
