import type { Route } from "next";

type SessionRoute = `/sessions/${string}`;

/** Link to a session detail. */
export const sessionHref = (id: string): Route<SessionRoute> =>
  `/sessions/${id}`;
