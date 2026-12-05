// @vitest-environment node
// Node, not jsdom: the database client needs Node's build of @libsql/client.
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getCurrentUser } from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import { song } from "@/server/db/schema";
import { resetTestDb } from "@/server/db/test-db";

import { suggestSongAction } from "./actions";
import { fakeCatalog } from "./catalog/fake";
import { CatalogUnavailableError } from "./catalog/types";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/modules/users/server", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/server/db", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});

const MEMBER: CurrentUser = { id: "user-lucie", name: "Lucie", role: "member" };
const GUEST: CurrentUser = { id: "user-guest", name: "Guest", role: "guest" };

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
