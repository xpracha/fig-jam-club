import { revalidatePath } from "next/cache";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getCurrentUser } from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";

import { suggestSongAction } from "./actions";
import { MOCK_SONGS } from "./mock";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/modules/users/server", () => ({ getCurrentUser: vi.fn() }));

const MEMBER: CurrentUser = { id: "user-lucie", name: "Lucie", role: "member" };
const GUEST: CurrentUser = { id: "user-guest", name: "Guest", role: "guest" };

const loggedInAs = (user: CurrentUser | undefined) =>
  vi.mocked(getCurrentUser).mockResolvedValue(user);

const originalSongs = [...MOCK_SONGS];
beforeEach(() => {
  loggedInAs(MEMBER);
});
afterEach(() => {
  MOCK_SONGS.splice(0, MOCK_SONGS.length, ...originalSongs);
  vi.clearAllMocks();
});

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
    expect(MOCK_SONGS.at(-1)).toMatchObject({ title: "Our Own Jam" });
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
    loggedInAs(GUEST);
    expect(await suggestSongAction(manual)).toEqual({
      ok: false,
      error: "Only approved members can suggest songs",
    });

    loggedInAs(undefined);
    expect(await suggestSongAction(manual)).toMatchObject({ ok: false });

    expect(MOCK_SONGS).toHaveLength(originalSongs.length);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("refuses a Deezer track that isn't there", async () => {
    expect(await suggestSongAction({ source: "deezer", deezerId: 1 })).toEqual({
      ok: false,
      error: "This song wasn't found on Deezer",
    });
  });

  it("links to the existing song on the right tab (SONG-3)", async () => {
    expect(
      await suggestSongAction({
        ...manual,
        title: "Valerie",
        artist: "Amy Winehouse",
      })
    ).toEqual({
      ok: false,
      error: "“Valerie” is already in the song agenda",
      existingHref: "/songs?tab=played&q=Valerie",
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
