// Searching the music catalog from the browser: GET /api/songs/search, cached
// by TanStack Query. The catalog itself is called only from the server (NFR-2).
import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import { z } from "zod";

import { catalogTrackSchema } from "./types";

const searchResultsSchema = z.array(catalogTrackSchema);

const fetchCatalogSearch = async (query: string, signal: AbortSignal) => {
  const response = await fetch(
    `/api/songs/search?${new URLSearchParams({ q: query })}`,
    { signal }
  );
  if (!response.ok) {
    throw new Error(`Song search failed (${response.status})`);
  }
  return searchResultsSchema.parse(await response.json());
};

// catalogSearchQuery — the tracks matching `query`; nothing is fetched for an empty one
export const catalogSearchQuery = (query: string) =>
  queryOptions({
    queryKey: ["songs", "catalog-search", query],
    queryFn: ({ signal }) => fetchCatalogSearch(query, signal),
    enabled: query !== "",
    // Keep the old results on screen while the next ones load.
    placeholderData: keepPreviousData,
    // Results of a search hardly change; don't ask the catalog again for a while.
    staleTime: 5 * 60 * 1000,
    // A failed search shows "add it manually" at once (NFR-2); retrying a
    // 502 or a catalog timeout would keep "Searching…" up for seconds.
    retry: false,
  });
