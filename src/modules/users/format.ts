import { CLUB_TIME_ZONE } from "@/modules/sessions/format";

const monthYearFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: CLUB_TIME_ZONE,
});

/** "Sep 2026" */
export const formatMonthYear = (date: Date) => monthYearFormat.format(date);

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: CLUB_TIME_ZONE,
});

/** "Oct 14, 2026" */
export const formatDate = (date: Date) => dateFormat.format(date);

/** "Lucie Pokorná" */
export const formatFullName = ({
  name,
  surname,
}: {
  name: string;
  surname: string;
}) => [name, surname].filter(Boolean).join(" ");
