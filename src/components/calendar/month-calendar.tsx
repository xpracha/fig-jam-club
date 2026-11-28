import { cn } from "cn";
import type { ReactNode } from "react";

import { formatMonthLabel, getMonthGrid, WEEKDAY_LABELS } from "@/lib/calendar";
import type { CalendarDay, YearMonth } from "@/lib/calendar";

const WEEKDAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

interface MonthCalendarProps {
  month: YearMonth;
  /** "YYYY-MM-DD" of today, highlighted when it is in the grid. */
  today?: string;
  /** Content of a day cell under its number, e.g. event chips. */
  renderDay?: (day: CalendarDay) => ReactNode;
  className?: string;
}

// MonthCalendar — Monday-first month grid with custom day content
export const MonthCalendar = ({
  month,
  today,
  renderDay,
  className,
}: MonthCalendarProps) => (
  <div
    className={cn(
      "rounded-card edge border-border bg-card shadow-elevation-md overflow-hidden",
      className
    )}
  >
    <table className="w-full table-fixed border-collapse">
      <caption className="sr-only">{formatMonthLabel(month)}</caption>
      <thead className="bg-muted">
        <tr>
          {WEEKDAY_LABELS.map((label, index) => (
            <th
              key={label}
              scope="col"
              className="type-body-sm text-muted-foreground px-3.5 py-2.5 text-left"
            >
              <span aria-hidden>{label}</span>
              <span className="sr-only">{WEEKDAY_NAMES[index]}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {getMonthGrid(month).map((week) => (
          <tr key={week[0].date}>
            {week.map((day) => {
              const isToday = day.date === today;
              return (
                <td
                  key={day.date}
                  aria-current={isToday ? "date" : undefined}
                  className="border-border/15 h-28 border-t-(length:--border-w) border-l-(length:--border-w) p-2 align-top first:border-l-0"
                >
                  <div className="flex h-full flex-col gap-1.5">
                    <time
                      dateTime={day.date}
                      className={cn(
                        "type-body-sm flex h-7 min-w-7 items-center self-start rounded-full px-1.5 font-semibold tabular-nums",
                        !day.inMonth && "text-muted-foreground/60 font-normal",
                        isToday &&
                          "bg-foreground text-background justify-center"
                      )}
                    >
                      {day.day}
                    </time>
                    {renderDay?.(day)}
                  </div>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
