// The Deezer adapter of the music catalog port (NFR-2): the public Deezer API,
// which needs no key. Server-only: the browser can't call Deezer (no CORS),
// and every search goes through the club's server and its cache.
import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";

import { CatalogUnavailableError } from "./types";
import type { CatalogTrack, MusicCatalog } from "./types";

const DEEZER_API = "https://api.deezer.com";
const TIMEOUT_MS = 5000;
const SEARCH_LIMIT = 15;
/** Deezer's error code for "no data", e.g. an unknown track id. */
const NO_DATA = 800;

// Deezer answers errors with HTTP 200 and this body, so response.ok isn't enough.
const deezerErrorSchema = z.object({
  error: z.object({ type: z.string(), message: z.string(), code: z.number() }),
});

// Only the fields the club copies; Deezer sends many more.
const deezerTrackSchema = z.object({
  id: z.number(),
  title: z.string(),
  // "Get Lucky" for "Get Lucky (Radio Edit - feat. …)": the club plays songs,
  // not versions, and the same title finds duplicates (SONG-3).
  title_short: z.string(),
  artist: z.object({ name: z.string() }),
  album: z.object({
    id: z.number(),
    title: z.string(),
    cover_medium: z.string().nullish(),
  }),
});

const deezerSearchSchema = z.object({ data: z.array(deezerTrackSchema) });

// Deezer keeps genres on the album, not on the track.
const deezerAlbumSchema = z.object({
  genres: z.object({ data: z.array(z.object({ name: z.string() })) }),
});

type DeezerTrack = z.infer<typeof deezerTrackSchema>;

const toCatalogTrack = (
  track: DeezerTrack,
  genre: string | null
): CatalogTrack => ({
  externalId: String(track.id),
  title: track.title_short || track.title,
  artist: track.artist.name,
  album: track.album.title,
  coverUrl: track.album.cover_medium ?? null,
  genre,
});

const request = async (path: string): Promise<unknown> => {
  try {
    const response = await fetch(`${DEEZER_API}${path}`, {
      // Genre names follow the caller's language ("Taneční hudba"); the club's are English.
      headers: { "Accept-Language": "en" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    throw new CatalogUnavailableError("Deezer can't be reached", {
      cause: error,
    });
  }
};

// fetchDeezer — the answer to GET `path` in the shape of `schema`, or null
// when Deezer has no such data; throws CatalogUnavailableError otherwise
const fetchDeezer = async <T>(
  path: string,
  schema: z.ZodType<T>
): Promise<T | null> => {
  const body = await request(path);

  const failure = deezerErrorSchema.safeParse(body);
  if (failure.success) {
    const { code, message } = failure.data.error;
    if (code === NO_DATA) {
      return null;
    }
    // e.g. code 4: too many requests (about 50 per 5 seconds)
    throw new CatalogUnavailableError(`Deezer error ${code}: ${message}`);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new CatalogUnavailableError("Deezer sent an unexpected answer", {
      cause: parsed.error,
    });
  }
  return parsed.data;
};

// searchDeezer — tracks matching `query`, cached for hours: a search rarely
// changes, and the cache keeps the club under Deezer's request limit
const searchDeezer = async (query: string): Promise<CatalogTrack[]> => {
  "use cache";
  cacheLife("hours");

  const q = query.trim();
  if (!q) {
    return [];
  }
  const params = new URLSearchParams({ q, limit: String(SEARCH_LIMIT) });
  const result = await fetchDeezer(`/search?${params}`, deezerSearchSchema);
  // Deezer sometimes sends the same track twice, and the pickers key rows by
  // id: a Map keeps each id once, in the place it first came.
  const tracks = new Map(
    (result?.data ?? []).map((track) => [track.id, track] as const)
  );
  // Search results carry no genre: looking it up would cost a request per track.
  return [...tracks.values()].map((track) => toCatalogTrack(track, null));
};

// getDeezerTrack — one track with its album's first genre, or null when
// Deezer has no track with this id
const getDeezerTrack = async (
  externalId: string
): Promise<CatalogTrack | null> => {
  "use cache";
  cacheLife("hours");

  // Only digits go into the URL path.
  if (!/^\d+$/u.test(externalId)) {
    return null;
  }
  const track = await fetchDeezer(`/track/${externalId}`, deezerTrackSchema);
  if (!track) {
    return null;
  }
  const album = await fetchDeezer(
    `/album/${track.album.id}`,
    deezerAlbumSchema
  );
  return toCatalogTrack(track, album?.genres.data[0]?.name ?? null);
};

export const deezerCatalog: MusicCatalog = {
  search: searchDeezer,
  getTrack: getDeezerTrack,
};
