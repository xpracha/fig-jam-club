// Fixed locale + time zone so server and client render the same text.
const dateFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "Europe/Prague",
});

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Prague",
});

/** "Wed, Oct 28" */
export const formatSessionDate = (iso: string) =>
  dateFormat.format(new Date(iso));

/** "Wed, Oct 28 · 19:00" */
export const formatSessionDateTime = (iso: string) =>
  `${formatSessionDate(iso)} · ${timeFormat.format(new Date(iso))}`;
