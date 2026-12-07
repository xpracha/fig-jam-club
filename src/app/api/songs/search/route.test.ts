// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { fakeCatalog } from "@/modules/songs/catalog/fake";
import { CatalogUnavailableError } from "@/modules/songs/catalog/types";
import { getCurrentUser } from "@/modules/users/server";
import type { CurrentUser } from "@/modules/users/types";

import { GET } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/modules/users/server", () => ({ getCurrentUser: vi.fn() }));

const MEMBER: CurrentUser = { id: "user-lucie", name: "Lucie", role: "member" };
const GUEST: CurrentUser = { id: "user-guest", name: "Guest", role: "guest" };

const loggedInAs = (user: CurrentUser | undefined) =>
  vi.mocked(getCurrentUser).mockResolvedValue(user);

const search = (query: string) =>
  GET(new NextRequest(`http://localhost/api/songs/search${query}`));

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

describe("GET /api/songs/search", () => {
  it("returns the matching catalog tracks", async () => {
    loggedInAs(MEMBER);
    const response = await search("?q=get%20lucky");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([
      expect.objectContaining({
        externalId: "67238735",
        title: "Get Lucky",
        artist: "Daft Punk",
      }),
    ]);
  });

  it("returns nothing for an empty or missing query", async () => {
    loggedInAs(MEMBER);
    const blank = await search("?q=%20%20");
    const missing = await search("");
    expect(await blank.json()).toEqual([]);
    expect(await missing.json()).toEqual([]);
  });

  it("refuses a query that is too long", async () => {
    loggedInAs(MEMBER);
    const response = await search(`?q=${"x".repeat(101)}`);
    expect(response.status).toBe(400);
  });

  it("answers 502 when the music catalog can't be searched", async () => {
    loggedInAs(MEMBER);
    catalogDown("search");
    const response = await search("?q=lucky");
    expect(response.status).toBe(502);
  });

  it("lets only members search, checked on the server (NFR-4)", async () => {
    loggedInAs(undefined);
    const anonymous = await search("?q=lucky");
    expect(anonymous.status).toBe(401);

    loggedInAs(GUEST);
    const guest = await search("?q=lucky");
    expect(guest.status).toBe(403);
  });
});
