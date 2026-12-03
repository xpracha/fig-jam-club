import { toZonedIsoDate } from "@/lib/calendar";
import { CLUB_TIME_ZONE } from "@/modules/sessions/format";

import type { SongPerson } from "./types";

// Fixed locale + time zone so server and client render the same text.
const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: CLUB_TIME_ZONE,
});

const longDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: CLUB_TIME_ZONE,
});

/** "Oct 20", or "today" for a date on the same club day as `now`. */
export const formatSuggestedAt = (iso: string, now: Date) =>
  toZonedIsoDate(iso, CLUB_TIME_ZONE) === toZonedIsoDate(now, CLUB_TIME_ZONE)
    ? "today"
    : shortDate.format(new Date(iso));

/** "Oct 14, 2026" */
export const formatPlayedDate = (iso: string) => longDate.format(new Date(iso));

/** "Lucie P." */
export const formatPersonName = ({ name, surname }: SongPerson) =>
  surname ? `${name} ${surname.at(0)}.` : name;
