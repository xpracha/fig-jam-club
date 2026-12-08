import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import { catalogSearchQuery } from "./search-query";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("catalogSearchQuery", () => {
  it("fails at once when the search fails, without retrying (NFR-2)", async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(new Response(null, { status: 502 }))
    );
    vi.stubGlobal("fetch", fetchMock);
    const observer = new QueryObserver(
      new QueryClient(),
      catalogSearchQuery("wonderwall")
    );

    const unsubscribe = observer.subscribe(vi.fn());

    // With TanStack's default retries the error would come only after ~7 s.
    await vi.waitFor(() =>
      expect(observer.getCurrentResult().error).toEqual(
        new Error("Song search failed (502)")
      )
    );
    unsubscribe();
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});
