import type { Route } from "next";

import type { AgendaParams } from "./types";

export type SongsRoute = Route<"/songs" | `/songs?${string}`>;

const DEFAULT_SORT = { suggestions: "votes", played: "recent" } as const;

/** Link to the song agenda in the given state; defaults are left out of the URL. */
export const songsHref = (params: AgendaParams): SongsRoute => {
  const search = new URLSearchParams();
  if (params.tab !== "suggestions") {
    search.set("tab", params.tab);
  }
  if (params.q !== "") {
    search.set("q", params.q);
  }
  if (params.sort !== DEFAULT_SORT[params.tab]) {
    search.set("sort", params.sort);
  }
  if (params.genre !== null) {
    search.set("genre", params.genre);
  }
  if (params.artist !== null) {
    search.set("artist", params.artist);
  }
  if (params.tab === "suggestions" && params.hideOnSetlist) {
    search.set("hide", "1");
  }
  const query = search.toString();
  return query === "" ? "/songs" : `/songs?${query}`;
};

/** Link to one tab of the agenda with its default sort and no filters. */
export const songsTabHref = (tab: AgendaParams["tab"]): SongsRoute =>
  songsHref(
    tab === "played"
      ? { tab, sort: "recent", q: "", genre: null, artist: null }
      : {
          tab,
          sort: "votes",
          q: "",
          genre: null,
          artist: null,
          hideOnSetlist: false,
        }
  );
