import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { addMonths, formatMonthLabel } from "@/lib/calendar";
import type { YearMonth } from "@/lib/calendar";

import { sessionsMonthHref } from "../routes";
import { MonthNavLink } from "./month-nav-link";

// MonthNav — previous / next links around the shown month
export const MonthNav = ({ month }: { month: YearMonth }) => {
  const previous = addMonths(month, -1);
  const next = addMonths(month, 1);
  const previousHref = sessionsMonthHref(previous);
  const nextHref = sessionsMonthHref(next);

  return (
    <nav aria-label="Month" className="flex items-center justify-center gap-4">
      <MonthNavLink
        key={previousHref}
        href={previousHref}
        label={`Previous month, ${formatMonthLabel(previous)}`}
        icon={<ChevronLeftIcon aria-hidden />}
      />
      <h2 className="type-heading-lg min-w-44 text-center" aria-live="polite">
        {formatMonthLabel(month)}
      </h2>
      <MonthNavLink
        key={nextHref}
        href={nextHref}
        label={`Next month, ${formatMonthLabel(next)}`}
        icon={<ChevronRightIcon aria-hidden />}
      />
    </nav>
  );
};
