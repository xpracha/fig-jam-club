// @vitest-environment node
// Node, not jsdom: the database client needs Node's build of @libsql/client.
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { changeSessionState } from "@/modules/sessions/server";
import { getCurrentUser } from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import { setlistItem, song, songSuggestion } from "@/server/db/schema";
import { resetTestDb, TEST_NOW } from "@/server/db/test-db";
import { sendEmails } from "@/server/email";

import { removeSuggestionAction, suggestSongAction } from "./actions";
import { fakeCatalog } from "./catalog/fake";
import { CatalogUnavailableError } from "./catalog/types";
import { getSuggestion } from "./server";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/modules/users/server", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/server/email", () => ({ sendEmails: vi.fn() }));
vi.mock("@/server/db", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});

const MEMBER: CurrentUser = { id: "user-lucie", name: "Lucie", role: "member" };
const GUEST: CurrentUser = { id: "user-guest", name: "Guest", role: "guest" };
const MANAGER: CurrentUser = { id: "user-hana", name: "Hana", role: "manager" };
const ADMIN: CurrentUser = { id: "user-admin", name: "Admin", role: "admin" };

const loggedInAs = (user: CurrentUser | undefined) =>
  vi.mocked(getCurrentUser).mockResolvedValue(user);

beforeEach(async () => {
  loggedInAs(MEMBER);
  await resetTestDb(db);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

// catalogDown — the music catalog fails once, as when Deezer is down; the
// error log it causes is silenced
const catalogDown = (method: "search" | "getTrack") => {
  vi.spyOn(console, "error").mockImplementation(() => {
    // silenced
  });
  vi.spyOn(fakeCatalog, method).mockRejectedValueOnce(
    new CatalogUnavailableError("Deezer can't be reached")
  );
};

const songsTitled = (title: string) =>
  db.select().from(song).where(eq(song.title, title));

const manual = {
  source: "manual",
  title: "Our Own Jam",
  artist: "FI-g House Band",
  link: "",
  genre: "",
};

describe("suggestSongAction", () => {
  it("adds the suggestion and refreshes the agenda", async () => {
    expect(await suggestSongAction(manual)).toEqual({ ok: true });
    expect(await songsTitled("Our Own Jam")).toHaveLength(1);
    expect(revalidatePath).toHaveBeenCalledWith("/songs");
  });

  it("refuses invalid input", async () => {
    expect(await suggestSongAction({ ...manual, title: "" })).toEqual({
      ok: false,
      error: "Invalid input",
    });
    expect(await suggestSongAction("not an object")).toMatchObject({
      ok: false,
    });
  });

  it("lets only members suggest, checked on the server (NFR-4)", async () => {
    const before = await db.$count(song);
    loggedInAs(GUEST);
    expect(await suggestSongAction(manual)).toEqual({
      ok: false,
      error: "Only approved members can suggest songs",
    });

    loggedInAs(undefined);
    expect(await suggestSongAction(manual)).toMatchObject({ ok: false });

    expect(await db.$count(song)).toBe(before);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("refuses a catalog track that isn't there", async () => {
    expect(
      await suggestSongAction({ source: "catalog", externalId: "1" })
    ).toEqual({
      ok: false,
      error: "This song wasn't found on Deezer",
    });
  });

  it("asks to try again or add the song manually when the catalog is down", async () => {
    catalogDown("getTrack");
    expect(
      await suggestSongAction({ source: "catalog", externalId: "92734438" })
    ).toEqual({
      ok: false,
      error:
        "Deezer isn't answering. Try again later, or add the song manually.",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("links to the existing song on the right tab (SONG-3)", async () => {
    expect(
      await suggestSongAction({
        ...manual,
        title: "Hey Jude",
        artist: "The Beatles",
      })
    ).toEqual({
      ok: false,
      error: "“Hey Jude” is already in the song agenda",
      existingHref: "/songs?tab=played&q=Hey+Jude",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

// putOnSetlist — adds the song to the end of the session's setlist
const putOnSetlist = (songId: string, sessionId: string) =>
  db.insert(setlistItem).values({ songId, sessionId, position: 99 });

// isSuggested — the song still has its suggestion (the song row always stays)
const isSuggested = async (songId: string) =>
  (await db.$count(songSuggestion, eq(songSuggestion.songId, songId))) === 1;

describe("removeSuggestionAction", () => {
  it("refuses a member's own song on an upcoming setlist, checked on the server (NFR-4)", async () => {
    // "Take On Me" is Lucie's, and only she could vote for it.
    await putOnSetlist("song-take-on-me", "britpop-night");

    expect(await getSuggestion("song-take-on-me", MEMBER)).toMatchObject({
      removable: false,
      removeBlock: "onSetlist",
    });
    expect(await removeSuggestionAction({ songId: "song-take-on-me" })).toEqual(
      { ok: false, error: "You can't remove this suggestion" }
    );
    expect(await isSuggested("song-take-on-me")).toBe(true);
  });

  it("lets a member delete their song once its session is cancelled", async () => {
    await putOnSetlist("song-take-on-me", "britpop-night");
    await changeSessionState("britpop-night", "cancel", TEST_NOW);

    expect(await removeSuggestionAction({ songId: "song-take-on-me" })).toEqual(
      { ok: true }
    );
    expect(await isSuggested("song-take-on-me")).toBe(false);
  });

  it("deletes a song still on an old cancelled session's setlist, without a foreign key error", async () => {
    // Sessions cancelled before cancelling cleared the setlist may keep one.
    await putOnSetlist("song-take-on-me", "halloween-covers");

    expect(await removeSuggestionAction({ songId: "song-take-on-me" })).toEqual(
      { ok: true }
    );
    expect(
      await db.$count(setlistItem, eq(setlistItem.songId, "song-take-on-me"))
    ).toBe(0);
  });

  it("lets a manager delete only songs off a setlist (SONG-9)", async () => {
    loggedInAs(MANAGER);
    expect(
      await removeSuggestionAction({ songId: "song-superstition" })
    ).toMatchObject({ ok: false });
    expect(await isSuggested("song-superstition")).toBe(true);
  });

  it("lets an admin delete a song on an upcoming setlist, telling the impact first (JAM-8)", async () => {
    loggedInAs(ADMIN);
    const suggestion = await getSuggestion("song-superstition", ADMIN);
    expect(suggestion).toMatchObject({
      removable: true,
      removalImpact: { sessions: 1, people: expect.any(Number) },
    });
    const people = suggestion?.removalImpact?.people ?? 0;
    expect(people).toBeGreaterThan(0);

    expect(
      await removeSuggestionAction({ songId: "song-superstition" })
    ).toEqual({ ok: true });
    expect(await isSuggested("song-superstition")).toBe(false);
    // One email per performer of the session, sent after the commit.
    const emails = vi.mocked(sendEmails).mock.calls.flatMap(([batch]) => batch);
    expect(emails).toHaveLength(people);
  });

  it("refuses even an admin a song played at a finished session", async () => {
    loggedInAs(ADMIN);
    // "Valerie" was played twice and is on an upcoming setlist again.
    expect(await getSuggestion("song-valerie", ADMIN)).toMatchObject({
      removable: false,
      removeBlock: "played",
    });
    expect(await removeSuggestionAction({ songId: "song-valerie" })).toEqual({
      ok: false,
      error: "You can't remove this suggestion",
    });
    expect(await isSuggested("song-valerie")).toBe(true);
  });

  it("returns an error instead of crashing when the database fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(db, "transaction").mockRejectedValueOnce(new Error("disk full"));

    expect(await removeSuggestionAction({ songId: "song-take-on-me" })).toEqual(
      {
        ok: false,
        error: "The song couldn't be deleted. Try again.",
      }
    );
    expect(console.error).toHaveBeenCalled();
  });
});
