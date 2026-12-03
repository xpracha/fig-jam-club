import { Skeleton } from "@/components/ui/skeleton";

import { formatSessionDate } from "../format";
import { isPast } from "../lib/list";
import type { SessionSummary } from "../types";
import { CalendarSessionChip } from "./calendar-session-chip";

interface SessionAgendaProps {
  sessions: SessionSummary[];
  now: Date;
}

// SessionAgenda — the month's sessions as a list, used instead of the grid on phones
export const SessionAgenda = ({ sessions, now }: SessionAgendaProps) =>
  sessions.length > 0 ? (
    <ul className="flex flex-col gap-3">
      {sessions.map((session) => (
        <li key={session.id} className="flex items-start gap-4">
          <time
            dateTime={session.startsAt}
            className="type-body-sm w-24 shrink-0 pt-1.5 font-semibold"
          >
            {formatSessionDate(session.startsAt)}
          </time>
          <div className="flex min-w-0 flex-1 flex-col">
            <CalendarSessionChip
              session={session}
              past={isPast(session, now)}
            />
          </div>
        </li>
      ))}
    </ul>
  ) : (
    <p className="type-body text-muted-foreground">No sessions this month.</p>
  );

const AGENDA_PLACEHOLDERS = 2;

// SessionAgendaSkeleton — placeholder rows while the month's sessions load
export const SessionAgendaSkeleton = () => (
  <div className="flex flex-col gap-3">
    {Array.from({ length: AGENDA_PLACEHOLDERS }, (_row, row) => (
      <Skeleton key={row} className="h-11" />
    ))}
  </div>
);
