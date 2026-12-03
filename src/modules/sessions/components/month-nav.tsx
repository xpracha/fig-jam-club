import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { ButtonLink } from "@/components/ui/button-link";
import { addMonths, formatMonthLabel } from "@/lib/calendar";
import type { YearMonth } from "@/lib/calendar";

import { sessionsMonthHref } from "../routes";

// MonthNav — previous / next links around the shown month
export const MonthNav = ({ month }: { month: YearMonth }) => {
  const previous = addMonths(month, -1);
  const next = addMonths(month, 1);

  return (
    <nav aria-label="Month" className="flex items-center justify-center gap-4">
      <ButtonLink
        href={sessionsMonthHref(previous)}
        variant="outline"
        size="icon"
        aria-label={`Previous month, ${formatMonthLabel(previous)}`}
      >
        <ChevronLeftIcon aria-hidden />
      </ButtonLink>
      <h2 className="type-heading-lg min-w-44 text-center" aria-live="polite">
        {formatMonthLabel(month)}
      </h2>
      <ButtonLink
        href={sessionsMonthHref(next)}
        variant="outline"
        size="icon"
        aria-label={`Next month, ${formatMonthLabel(next)}`}
      >
        <ChevronRightIcon aria-hidden />
      </ButtonLink>
    </nav>
  );
};
