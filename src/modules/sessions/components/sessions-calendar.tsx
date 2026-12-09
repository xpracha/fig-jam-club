import { MonthCalendar } from "@/components/calendar/month-calendar";
import { toZonedIsoDate } from "@/lib/calendar";
import type { YearMonth } from "@/lib/calendar";
import { CLUB_TIME_ZONE } from "@/lib/constants";

import { isPast } from "../lib/list";
import type { SessionSummary } from "../types";
import { CalendarSessionChip } from "./calendar-session-chip";
import { SessionAgenda, SessionAgendaSkeleton } from "./session-agenda";

interface SessionsCalendarProps {
  month: YearMonth;
  /** Omit while the sessions load: the grid is drawn without chips. */
  sessions?: SessionSummary[];
  now: Date;
}

// SessionsCalendar — month grid with session chips, an agenda list on phones
export const SessionsCalendar = ({
  month,
  sessions,
  now,
}: SessionsCalendarProps) => {
  const byDay = Map.groupBy(sessions ?? [], (session) =>
    toZonedIsoDate(session.startsAt, CLUB_TIME_ZONE)
  );

  return (
    <div aria-busy={sessions === undefined}>
      <MonthCalendar
        month={month}
        today={toZonedIsoDate(now, CLUB_TIME_ZONE)}
        className="hidden sm:block"
        renderDay={(day) =>
          byDay
            .get(day.date)
            ?.map((session) => (
              <CalendarSessionChip
                key={session.id}
                session={session}
                past={isPast(session, now)}
              />
            ))
        }
      />
      <div className="sm:hidden">
        {sessions ? (
          <SessionAgenda sessions={sessions} now={now} />
        ) : (
          <SessionAgendaSkeleton />
        )}
      </div>
    </div>
  );
};
