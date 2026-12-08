// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { deezerCatalog } from "./deezer";
import { CatalogUnavailableError } from "./types";

vi.mock("server-only", () => ({}));
// "use cache" does nothing outside Next.js, and cacheLife needs it.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

// Trimmed from real Deezer answers.
const GET_LUCKY = {
  id: 66_609_426,
  readable: true,
  title: "Get Lucky (Radio Edit - feat. Pharrell Williams and Nile Rodgers)",
  title_short: "Get Lucky",
  title_version: "(Radio Edit - feat. Pharrell Williams and Nile Rodgers)",
  artist: { id: 27, name: "Daft Punk" },
  album: {
    id: 6_516_139,
    title: "Get Lucky",
    cover_medium:
      "https://cdn-images.dzcdn.net/images/cover/bc49adb87758e0c8c4e508a9c5cce85d/250x250-000000-80-0-0.jpg",
  },
};
const GET_LUCKY_ALBUM = {
  id: 6_516_139,
  genres: {
    data: [
      { id: 113, name: "Dance" },
      { id: 132, name: "Pop" },
    ],
  },
};
const NO_DATA = {
  error: { type: "DataException", message: "no data", code: 800 },
};
const QUOTA = {
  error: { type: "Exception", message: "Quota limit exceeded", code: 4 },
};

// answer — fetch answers each Deezer path (e.g. "/track/1") with its JSON body
const answer = (bodies: Record<string, unknown>) => {
  const fetch = vi.fn((input: RequestInfo | URL, _init?: RequestInit) => {
    const { pathname } = new URL(String(input));
    return Promise.resolve(Response.json(bodies[pathname] ?? NO_DATA));
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("deezerCatalog.search", () => {
  it("maps the results, with the short title and no genre", async () => {
    answer({ "/search": { data: [GET_LUCKY], total: 1 } });

    expect(await deezerCatalog.search("get lucky")).toEqual([
      {
        externalId: "66609426",
        title: "Get Lucky",
        artist: "Daft Punk",
        album: "Get Lucky",
        coverUrl: GET_LUCKY.album.cover_medium,
        genre: null,
      },
    ]);
  });

  it("lists a track Deezer sends twice only once", async () => {
    const OTHER = { ...GET_LUCKY, id: 1, title_short: "Instant Crush" };
    answer({ "/search": { data: [GET_LUCKY, OTHER, GET_LUCKY] } });

    const results = await deezerCatalog.search("daft punk");
    expect(results.map((track) => track.externalId)).toEqual(["66609426", "1"]);
  });

  it("asks in English for a limited number of results", async () => {
    const fetch = answer({ "/search": { data: [] } });
    await deezerCatalog.search(" daft punk ");

    const [url, init] = fetch.mock.calls[0] ?? [];
    const params = new URL(String(url)).searchParams;
    expect(params.get("q")).toBe("daft punk");
    expect(params.get("limit")).toBe("15");
    expect(init).toMatchObject({ headers: { "Accept-Language": "en" } });
  });

  it("doesn't call Deezer for an empty query", async () => {
    const fetch = answer({});
    expect(await deezerCatalog.search("  ")).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("deezerCatalog.getTrack", () => {
  it("adds the album's first genre", async () => {
    answer({
      "/track/66609426": GET_LUCKY,
      "/album/6516139": GET_LUCKY_ALBUM,
    });

    expect(await deezerCatalog.getTrack("66609426")).toMatchObject({
      externalId: "66609426",
      title: "Get Lucky",
      genre: "Dance",
    });
  });

  it("leaves the genre out when the album has none", async () => {
    answer({
      "/track/66609426": GET_LUCKY,
      "/album/6516139": { genres: { data: [] } },
    });

    expect(await deezerCatalog.getTrack("66609426")).toMatchObject({
      genre: null,
    });
  });

  it("returns null for a track Deezer doesn't have", async () => {
    answer({});
    expect(await deezerCatalog.getTrack("1")).toBeNull();
  });

  it("returns null for an id that isn't a number, without calling Deezer", async () => {
    const fetch = answer({});
    expect(await deezerCatalog.getTrack("../search")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("when Deezer can't answer", () => {
  it("rejects on a Deezer error other than no data, e.g. the request limit", async () => {
    answer({ "/search": QUOTA });
    await expect(deezerCatalog.search("lucky")).rejects.toThrow(
      CatalogUnavailableError
    );
  });

  it("rejects when Deezer is down or unreachable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 503 })))
    );
    await expect(deezerCatalog.search("lucky")).rejects.toThrow(
      CatalogUnavailableError
    );

    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("fetch failed")))
    );
    await expect(deezerCatalog.getTrack("66609426")).rejects.toThrow(
      CatalogUnavailableError
    );
  });

  it("rejects an answer of an unexpected shape", async () => {
    answer({ "/search": { data: [{ id: "not a number" }] } });
    await expect(deezerCatalog.search("lucky")).rejects.toThrow(
      CatalogUnavailableError
    );
  });
});
