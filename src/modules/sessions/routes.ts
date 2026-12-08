import type { Route } from "next";

import { formatYearMonth } from "@/lib/calendar";
import type { YearMonth } from "@/lib/calendar";

type SessionRoute = `/sessions/${string}`;
type SessionsMonthRoute = `/sessions?month=${string}`;

/** Link to a session detail. */
export const sessionHref = (id: string): Route<SessionRoute> =>
  `/sessions/${id}`;

/** Link to the sessions calendar showing a month. */
export const sessionsMonthHref = (
  month: YearMonth
): Route<SessionsMonthRoute> => `/sessions?month=${formatYearMonth(month)}`;

type SessionEditRoute = `/sessions/${string}/edit`;

/** Link to the session editor. */
export const sessionEditHref = (id: string): Route<SessionEditRoute> =>
  `/sessions/${id}/edit`;

/** The page that creates a session (JAM-1). */
export const NEW_SESSION_HREF: Route<"/sessions/new"> = "/sessions/new";

/** The sessions management page of the admin section, admins only (#55). */
export const MANAGE_SESSIONS_HREF: Route<"/admin/sessions"> = "/admin/sessions";

/** The sessions a manager manages, or every one for an admin (JAM-11). */
export const MY_SESSIONS_HREF: Route<"/my-sessions"> = "/my-sessions";
