import type { Route } from "next";

/**
 * Link to a session detail. Points to the calendar for now: typed routes
 * reject `/sessions/${id}` until the detail page exists.
 * TODO(#5): return `/sessions/${id}` once /sessions/[id] is built.
 */
export const sessionHref = (_id: string): Route => "/sessions";
