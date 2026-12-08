import type { Route } from "next";

import type { AgendaParams, AgendaTab } from "./types";

export type SongsRoute = Route<"/songs" | `/songs?${string}`>;

const NO_FILTERS = { q: "", genre: null, artist: null };

/** Each tab with its default sort and no filters. */
const TAB_DEFAULTS: { [T in AgendaTab]: Extract<AgendaParams, { tab: T }> } = {
  suggestions: { ...NO_FILTERS, tab: "suggestions", sort: "votes" },
  "on-setlist": { ...NO_FILTERS, tab: "on-setlist", sort: "date" },
  played: { ...NO_FILTERS, tab: "played", sort: "recent" },
};

/** Link to the song agenda in the given state; defaults are left out of the URL. */
export const songsHref = (params: AgendaParams): SongsRoute => {
  const search = new URLSearchParams();
  if (params.tab !== "suggestions") {
    search.set("tab", params.tab);
  }
  if (params.q !== "") {
    search.set("q", params.q);
  }
  if (params.sort !== TAB_DEFAULTS[params.tab].sort) {
    search.set("sort", params.sort);
  }
  if (params.genre !== null) {
    search.set("genre", params.genre);
  }
  if (params.artist !== null) {
    search.set("artist", params.artist);
  }
  const query = search.toString();
  return query === "" ? "/songs" : `/songs?${query}`;
};

/** Link to one tab of the agenda with its default sort and no filters. */
export const songsTabHref = (tab: AgendaTab): SongsRoute =>
  songsHref(TAB_DEFAULTS[tab]);
