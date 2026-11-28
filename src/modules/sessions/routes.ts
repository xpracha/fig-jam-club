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
