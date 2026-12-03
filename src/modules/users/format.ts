import { CLUB_TIME_ZONE } from "@/modules/sessions/format";

const monthYearFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: CLUB_TIME_ZONE,
});

/** "Sep 2026" */
export const formatMonthYear = (date: Date) => monthYearFormat.format(date);
