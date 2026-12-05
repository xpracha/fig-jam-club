// Test helpers for components that search the music catalog. Tests only.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { vi } from "vitest";

import { fakeCatalog } from "./fake";

// createQueryWrapper — a render() wrapper with a fresh query client, so no
// test sees another one's cached results; failed queries aren't retried
export const createQueryWrapper = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const QueryWrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return QueryWrapper;
};

// stubCatalogSearch — fetch answers GET /api/songs/search from the fake
// catalog, as the route handler would; undo with vi.unstubAllGlobals()
export const stubCatalogSearch = () => {
  const fetch = vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input), "http://localhost");
    return Response.json(
      await fakeCatalog.search(url.searchParams.get("q") ?? "")
    );
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
