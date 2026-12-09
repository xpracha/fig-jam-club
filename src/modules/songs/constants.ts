// Constants of the songs module.

/** The longest search query the agenda accepts. */
export const MAX_QUERY_LENGTH = 100;

/** How long the "why can't I delete" message stays open on its own. */
export const BLOCK_MESSAGE_MS = 4000;

export const DEEZER_API = "https://api.deezer.com";

/** How long a Deezer request may take before the catalog counts as down. */
export const DEEZER_TIMEOUT_MS = 5000;

/** How many tracks one Deezer search returns. */
export const DEEZER_SEARCH_LIMIT = 15;

/** Deezer's error code for "no data", e.g. an unknown track id. */
export const DEEZER_NO_DATA = 800;
