// @vitest-environment node
// Node, not jsdom: the database client needs Node's build of @libsql/client.
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getCurrentUser } from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";
import { db } from "@/server/db";
import { setlistItem, song, songSuggestion } from "@/server/db/schema";
import { resetTestDb } from "@/server/db/test-db";

import {
  editSuggestionAction,
  removeSuggestionAction,
  suggestSongAction,
} from "./actions";
import { fakeCatalog } from "./catalog/fake";
import { CatalogUnavailableError } from "./catalog/types";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/modules/users/server", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/server/email", () => ({ sendEmails: vi.fn() }));
vi.mock("@/server/db", async () => {
  const { createTestDb } = await import("@/server/db/test-db");
  return { db: await createTestDb() };
});

const MEMBER: CurrentUser = { id: "user-lucie", name: "Lucie", role: "member" };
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
    // Signed out, or pending: getCurrentUser gives neither a role (AUTH-3).
    loggedInAs(undefined);
    expect(await suggestSongAction(manual)).toEqual({
      ok: false,
      error: "Only approved members can suggest songs",
    });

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

  it("links to the existing suggestion (SONG-3)", async () => {
    expect(
      await suggestSongAction({
        ...manual,
        title: "Dreams",
        artist: "Fleetwood Mac",
      })
    ).toEqual({
      ok: false,
      error: "“Dreams” is already in the song agenda",
      existingHref: "/songs?q=Dreams",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("refuses a song on an upcoming setlist, linking to the On setlist tab", async () => {
    expect(
      await suggestSongAction({
        ...manual,
        title: "Superstition",
        artist: "Stevie Wonder",
      })
    ).toEqual({
      ok: false,
      error: "“Superstition” is already on an upcoming setlist",
      existingHref: "/songs?tab=on-setlist&q=Superstition",
    });
  });

  it("suggests a played song again", async () => {
    expect(
      await suggestSongAction({
        ...manual,
        title: "Hey Jude",
        artist: "The Beatles",
      })
    ).toEqual({ ok: true });
    expect(await isSuggested("song-hey-jude")).toBe(true);
  });
});

// putOnSetlist — adds the song to the end of the session's setlist
const putOnSetlist = (songId: string, sessionId: string) =>
  db.insert(setlistItem).values({ songId, sessionId, position: 99 });

// isSuggested — the song still has its suggestion (the song row always stays)
const isSuggested = async (songId: string) =>
  (await db.$count(songSuggestion, eq(songSuggestion.songId, songId))) === 1;

describe("removeSuggestionAction", () => {
  it("lets a member delete their own suggestion with only their vote (SONG-1)", async () => {
    // "Take On Me" is Lucie's, and only she voted for it.
    expect(await removeSuggestionAction({ songId: "song-take-on-me" })).toEqual(
      { ok: true }
    );
    expect(await isSuggested("song-take-on-me")).toBe(false);
    // The song stays as the club's copy (NFR-2).
    expect(await db.$count(song, eq(song.id, "song-take-on-me"))).toBe(1);
  });

  it("refuses a member's suggestion once others voted, checked on the server (NFR-4)", async () => {
    // "Creep" is Lucie's; others upvoted it.
    expect(await removeSuggestionAction({ songId: "song-creep" })).toEqual({
      ok: false,
      error: "You can't remove this suggestion",
    });
    expect(await isSuggested("song-creep")).toBe(true);
  });

  it("lets a manager remove any suggestion, even with votes (SONG-9)", async () => {
    loggedInAs(MANAGER);
    expect(await removeSuggestionAction({ songId: "song-dreams" })).toEqual({
      ok: true,
    });
    expect(await isSuggested("song-dreams")).toBe(false);
  });

  it("keeps the song on a draft's setlist when its suggestion is deleted", async () => {
    await putOnSetlist("song-take-on-me", "movie-soundtracks");

    expect(await removeSuggestionAction({ songId: "song-take-on-me" })).toEqual(
      { ok: true }
    );
    expect(await isSuggested("song-take-on-me")).toBe(false);
    expect(
      await db.$count(setlistItem, eq(setlistItem.songId, "song-take-on-me"))
    ).toBe(1);
  });

  it("refuses a song without a suggestion", async () => {
    loggedInAs(ADMIN);
    // A manager put "Get Lucky" straight on a setlist.
    expect(await removeSuggestionAction({ songId: "song-get-lucky" })).toEqual({
      ok: false,
      error: "You can't remove this suggestion",
    });
  });

  it("returns an error instead of crashing when the database fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(db, "delete").mockImplementationOnce(() => {
      throw new Error("disk full");
    });

    expect(await removeSuggestionAction({ songId: "song-take-on-me" })).toEqual(
      {
        ok: false,
        error: "The song couldn't be deleted. Try again.",
      }
    );
    expect(console.error).toHaveBeenCalled();
  });
});

// songRow — the club's copy of a song, as stored
const songRow = async (songId: string) => {
  const [row] = await db.select().from(song).where(eq(song.id, songId));
  return row;
};

// "Kolíbka" is a song added by hand; "Dreams" comes from the music catalog.
const kolibkaEdit = {
  songId: "song-kolibka",
  title: "Kolíbka (live)",
  artist: "Tomáš Klus",
  genre: "Pop",
  link: "https://example.com/kolibka",
};

describe("editSuggestionAction", () => {
  it("refuses a member, checked on the server (SONG-9, NFR-4)", async () => {
    // Lucie may delete her own suggestions, but not edit any.
    expect(await editSuggestionAction(kolibkaEdit)).toEqual({
      ok: false,
      error: "Only session managers can edit suggestions",
    });
    expect(await songRow("song-kolibka")).toMatchObject({ title: "Kolíbka" });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("refuses a signed-out or pending user", async () => {
    loggedInAs(undefined);
    expect(await editSuggestionAction(kolibkaEdit)).toMatchObject({
      ok: false,
    });
  });

  it("lets a manager edit a song added by hand (SONG-9)", async () => {
    loggedInAs(MANAGER);
    expect(await editSuggestionAction(kolibkaEdit)).toEqual({ ok: true });
    expect(await songRow("song-kolibka")).toMatchObject({
      title: "Kolíbka (live)",
      artist: "Tomáš Klus",
      genre: "Pop",
      link: "https://example.com/kolibka",
    });
    // Still a suggestion, with its votes.
    expect(await isSuggested("song-kolibka")).toBe(true);
    expect(revalidatePath).toHaveBeenCalledWith("/songs");
  });

  it("clears an emptied genre and link", async () => {
    loggedInAs(ADMIN);
    expect(
      await editSuggestionAction({ ...kolibkaEdit, genre: "", link: "" })
    ).toEqual({ ok: true });
    expect(await songRow("song-kolibka")).toMatchObject({
      genre: null,
      link: null,
    });
  });

  it("changes only the genre of a music catalog song", async () => {
    loggedInAs(MANAGER);
    expect(
      await editSuggestionAction({
        songId: "song-dreams",
        title: "Nightmares",
        artist: "Someone Else",
        genre: "Pop",
        link: "https://example.com/dreams",
      })
    ).toEqual({ ok: true });
    expect(await songRow("song-dreams")).toMatchObject({
      title: "Dreams",
      artist: "Fleetwood Mac",
      genre: "Pop",
      link: null,
      externalId: "63480987",
    });
  });

  it("refuses the title and artist of another club song (SONG-3)", async () => {
    loggedInAs(MANAGER);
    // Case is ignored, as when suggesting.
    expect(
      await editSuggestionAction({
        ...kolibkaEdit,
        title: "hey jude",
        artist: "The Beatles",
      })
    ).toEqual({
      ok: false,
      error: "The club already has “Hey Jude” by The Beatles",
    });
    expect(await songRow("song-kolibka")).toMatchObject({ title: "Kolíbka" });
  });

  it("keeps the song's own title when only other details change", async () => {
    loggedInAs(MANAGER);
    expect(
      await editSuggestionAction({ ...kolibkaEdit, title: "Kolíbka" })
    ).toEqual({ ok: true });
  });

  it("refuses invalid input", async () => {
    loggedInAs(MANAGER);
    expect(await editSuggestionAction({ ...kolibkaEdit, title: " " })).toEqual({
      ok: false,
      error: "Invalid input",
    });
    expect(
      await editSuggestionAction({
        ...kolibkaEdit,
        link: "ftp://example.com/kolibka",
      })
    ).toEqual({ ok: false, error: "Invalid input" });
    expect(await editSuggestionAction("not an object")).toEqual({
      ok: false,
      error: "Invalid input",
    });
  });

  it("refuses an unknown song or one without a suggestion", async () => {
    loggedInAs(MANAGER);
    const notSuggestion = {
      ok: false,
      error: "This song is no longer a suggestion",
    };
    expect(
      await editSuggestionAction({ ...kolibkaEdit, songId: "song-nope" })
    ).toEqual(notSuggestion);
    // A manager put "Get Lucky" straight on a setlist.
    expect(
      await editSuggestionAction({ ...kolibkaEdit, songId: "song-get-lucky" })
    ).toEqual(notSuggestion);
    expect(await songRow("song-get-lucky")).toMatchObject({
      title: "Get Lucky",
    });
  });
});
