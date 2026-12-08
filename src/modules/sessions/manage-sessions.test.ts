// @vitest-environment node
import { describe, expect, it, beforeEach, vi } from "vitest";

import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import { resetTestDb, TEST_NOW } from "@/server/db/test-db";

import { parseManagedSessionsFilters } from "./schemas";
import { listMySessions, listSessionsForManagement } from "./server";

vi.mock("server-only", () => ({}));
vi.mock("@/server/db", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});

const VIEWER: CurrentUser = { id: "mock", name: "Demo", role: "admin" };

const list = (params: Record<string, string> = {}) =>
  listSessionsForManagement(
    parseManagedSessionsFilters(params),
    VIEWER,
    TEST_NOW
  );

const ids = (page: Awaited<ReturnType<typeof list>>) =>
  page.sessions.map((session) => session.id);

beforeEach(async () => {
  await resetTestDb(db as Parameters<typeof resetTestDb>[0]);
});

describe("parseManagedSessionsFilters", () => {
  it("falls back to the defaults for invalid values", () => {
    expect(
      parseManagedSessionsFilters({
        status: "NOPE",
        time: ["past", "all"],
        page: "-2",
      })
    ).toEqual({
      status: "all",
      time: "past",
      manager: "all",
      q: "",
      sort: null,
      dir: "asc",
      page: 1,
    });
  });
});

describe("listSessionsForManagement", () => {
  it("refuses members and managers: it lists every session (JAM-11)", async () => {
    await Promise.all(
      (["member", "manager"] as const).map((role) =>
        expect(
          listSessionsForManagement(
            parseManagedSessionsFilters({}),
            { ...VIEWER, role },
            TEST_NOW
          )
        ).rejects.toThrow("Only admins")
      )
    );
  });

  it("lists every session, upcoming soonest first, then past latest first", async () => {
    const page = await list();

    expect(page.total).toBe(13);
    // Same-day sessions in order of their start time.
    expect(ids(page)).toEqual([
      "acoustic-warm-up",
      "funk-soul-jam",
      "punk-night",
      "late-night-blues",
      "britpop-night",
      "movie-soundtracks",
      "winter-break-jam",
      "grunge-revival",
      "beginners-jam",
      "motown-night",
      "halloween-covers",
      "indie-classics",
      "welcome-jam",
    ]);
  });

  it("counts songs, filled places and listeners", async () => {
    const page = await list({ q: "Welcome" });

    expect(page.sessions).toEqual([
      expect.objectContaining({
        id: "welcome-jam",
        manager: expect.stringContaining("Hana"),
        songCount: 3,
        filledPlaces: 12,
        listenerCount: 1,
        listenerCapacity: 40,
      }),
    ]);
  });

  it("filters by status, time and title", async () => {
    expect(ids(await list({ status: "DRAFT" }))).toEqual([
      "movie-soundtracks",
      "winter-break-jam",
    ]);
    const past = await list({ time: "past" });
    expect(
      past.sessions.every((s) => s.startsAt < TEST_NOW.toISOString())
    ).toBe(true);
    expect(ids(await list({ status: "CANCELLED", time: "upcoming" }))).toEqual([
      "punk-night",
    ]);
    expect(ids(await list({ q: "night" }))).toEqual(
      expect.arrayContaining([
        "late-night-blues",
        "punk-night",
        "britpop-night",
        "motown-night",
      ])
    );
    // LIKE wildcards are searched for literally.
    const wildcards = await list({ q: "100%_" });
    expect(wildcards.total).toBe(0);
  });

  it("sorts by a column, ties by date", async () => {
    const byTitle = ids(await list({ sort: "title" }));
    expect(byTitle.slice(0, 3)).toEqual([
      "acoustic-warm-up",
      "beginners-jam",
      "britpop-night",
    ]);
    const bySongs = await list({ sort: "songs", dir: "desc" });
    const songCounts = bySongs.sessions.map((s) => s.songCount);
    expect(songCounts).toEqual(songCounts.toSorted((a, b) => b - a));
    const byStatus = await list({ sort: "status" });
    expect(byStatus.sessions[0]?.status).toBe("DRAFT");
    expect(byStatus.sessions.at(-1)?.status).toBe("CANCELLED");
  });

  it("shows only the viewer's sessions with Mine", async () => {
    const page = await list({ manager: "mine" });
    expect(page.total).toBe(0);
  });
});

describe("listMySessions", () => {
  it("shows a manager only the upcoming sessions they manage", async () => {
    const sessions = await listMySessions(
      { id: "user-hana", name: "Hana", role: "manager" },
      TEST_NOW
    );

    // Hana's Welcome Jam is already over.
    expect(sessions.map((session) => session.id)).toEqual(["acoustic-warm-up"]);
  });

  it("shows an admin every upcoming session, soonest first, without cancelled ones", async () => {
    const [sessions, upcoming] = await Promise.all([
      listMySessions(VIEWER, TEST_NOW),
      list({ time: "upcoming" }),
    ]);

    expect(sessions.map((session) => session.id)).toEqual(
      upcoming.sessions
        .filter((session) => session.status !== "CANCELLED")
        .map((session) => session.id)
    );
    expect(sessions.length).toBeGreaterThan(1);
  });

  it("refuses members", async () => {
    await expect(
      listMySessions({ ...VIEWER, role: "member" }, TEST_NOW)
    ).rejects.toThrow("Only managers and admins");
  });
});
